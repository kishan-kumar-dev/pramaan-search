"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import CurrentYear from "../CurrentYear";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type DocumentItem = {
  id: string;
  name: string;
  size: number;
  createdAt: string;
  pageCount: number;
  characterCount: number;
  chunkCount: number;
  status: string;
  hasOriginalPdf: boolean;
  storageType: string;
};

type AskSource = {
  sourceNumber: number;
  documentId: string;
  documentName: string;
  pageNumber: number;
  chunkIndex: number;
  score: number;
  text: string;
};

type AskResult = {
  success: boolean;
  question: string;
  answer: string;
  sources: AskSource[];
  retrievalStatus: string;
  model?: string;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function normalizeAnswerMarkdown(value: string): string {
  return value.replace(/\\([\*\_#\[\]\()>-])/g, "$1");
}

/**
 * Converts citations such as [1], [1, 6], and [1, 6, 26]
 * into links to matching Evidence Explorer cards.
 */
function linkifySourceCitations(answer: string, sources: AskSource[]): string {
  const availableSources = new Set(
    sources.map((source) => source.sourceNumber),
  );

  return answer.replace(
    /\[(\d+(?:\s*,\s*\d+)*)\]/g,
    (match, numbers: string) => {
      const citationNumbers = numbers
        .split(",")
        .map((number) => Number(number.trim()));

      if (citationNumbers.some((number) => !availableSources.has(number))) {
        return match;
      }

      return citationNumbers
        .map((number) => `[${number}](#evidence-source-${number})`)
        .join(", ");
    },
  );
}

// --------------------------------------------------
// ICONS
// --------------------------------------------------

function FileIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 16V4m-5 5 5-5 5 5" />
      <path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" />
      <path d="m19 14 1.1 2.1L22 17l-1.9.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z" />
    </svg>
  );
}

// --------------------------------------------------
// FORMATTED AI ANSWER
// --------------------------------------------------

function FormattedAnswer({
  answer,
  sources,
  onOpenSourcePdf,
}: {
  answer: string;
  sources: AskSource[];
  onOpenSourcePdf: (sourceNumber: number) => void;
}) {
  const formattedAnswer = linkifySourceCitations(
    normalizeAnswerMarkdown(answer),
    sources,
  );

  return (
    <div className="answer-markdown break-words text-sm leading-7 text-slate-300">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ ...props }) => (
            <h1
              className="mb-4 mt-6 text-xl font-bold text-white first:mt-0"
              {...props}
            />
          ),

          h2: ({ ...props }) => (
            <h2
              className="mb-3 mt-6 text-lg font-bold text-white first:mt-0"
              {...props}
            />
          ),

          h3: ({ children, ...props }) => {
            const headingText = (
              Array.isArray(children) ? children : [children]
            )
              .filter((child) => typeof child === "string")
              .join("")
              .trim()
              .toLowerCase();

            const headingStyle = headingText.includes("evidence-supported")
              ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
              : headingText.includes("ai interpretation")
                ? "border-violet-400/25 bg-violet-400/10 text-violet-300"
                : headingText.includes("not found")
                  ? "border-amber-400/25 bg-amber-400/10 text-amber-300"
                  : "border-indigo-400/20 bg-indigo-400/10 text-indigo-200";

            return (
              <h3
                className={`mb-3 mt-6 inline-flex rounded-lg border px-3 py-1.5 text-sm font-semibold ${headingStyle}`}
                {...props}
              >
                {children}
              </h3>
            );
          },

          p: ({ ...props }) => <p className="mb-4 last:mb-0" {...props} />,

          strong: ({ ...props }) => (
            <strong className="font-semibold text-white" {...props} />
          ),

          em: ({ ...props }) => (
            <em className="italic text-slate-200" {...props} />
          ),

          ul: ({ ...props }) => (
            <ul className="mb-4 ml-5 list-disc space-y-2" {...props} />
          ),

          ol: ({ ...props }) => (
            <ol className="mb-4 ml-5 list-decimal space-y-2" {...props} />
          ),

          li: ({ ...props }) => <li className="pl-1" {...props} />,

          blockquote: ({ ...props }) => (
            <blockquote
              className="my-4 border-l-2 border-indigo-400 pl-4 text-slate-400"
              {...props}
            />
          ),

          code: ({ ...props }) => (
            <code
              className="rounded bg-white/10 px-1.5 py-0.5 text-indigo-200"
              {...props}
            />
          ),

          pre: ({ ...props }) => (
            <pre
              className="my-4 overflow-x-auto rounded-xl border border-white/10 bg-[#080B16] p-4 text-xs leading-6"
              {...props}
            />
          ),

          a: ({ href, children, ...props }) => {
            const isEvidenceLink =
              href?.startsWith("#evidence-source-") ?? false;

            return (
              <a
                {...props}
                href={href}
                onClick={(event) => {
                  if (isEvidenceLink) {
                    event.preventDefault();
                    const sourceNumber = Number(
                      href?.slice("#evidence-source-".length),
                    );
                    if (Number.isInteger(sourceNumber) && sourceNumber > 0) {
                      onOpenSourcePdf(sourceNumber);
                    }
                  }
                }}
                target={isEvidenceLink ? undefined : "_blank"}
                rel={isEvidenceLink ? undefined : "noopener noreferrer"}
                className={
                  isEvidenceLink
                    ? "font-semibold text-emerald-300 underline underline-offset-4 hover:text-emerald-200"
                    : "text-indigo-300 underline underline-offset-4 hover:text-indigo-200"
                }
              >
                {children}
              </a>
            );
          },

          hr: () => <hr className="my-6 border-white/10" />,

          table: ({ ...props }) => (
            <div className="my-5 overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs" {...props} />
            </div>
          ),

          th: ({ ...props }) => (
            <th
              className="border-b border-white/10 bg-white/[0.04] px-3 py-3 font-semibold text-white"
              {...props}
            />
          ),

          td: ({ ...props }) => (
            <td
              className="border-b border-white/[0.06] px-3 py-3 text-slate-300"
              {...props}
            />
          ),
        }}
      >
        {formattedAnswer}
      </ReactMarkdown>
    </div>
  );
}

// --------------------------------------------------
// DASHBOARD
// --------------------------------------------------

export default function DashboardPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const askRequestIdRef = useRef(0);

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [notice, setNotice] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [selectedPdf, setSelectedPdf] = useState<{
    id: string;
    name: string;
    pageNumber: number;
  } | null>(null);

  const [question, setQuestion] = useState("");
  const [askResult, setAskResult] = useState<AskResult | null>(null);
  const [askError, setAskError] = useState("");
  const [isAsking, setIsAsking] = useState(false);

  // ----------------------------------------------
  // LOAD DOCUMENTS
  // ----------------------------------------------

  const loadDocuments = useCallback(async (): Promise<boolean> => {
    try {
      const response = await fetch("/api/documents", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error ?? "Could not load documents.");
      }

      const loadedDocuments: DocumentItem[] = (result.documents ?? []).map(
        (document: Partial<DocumentItem>) => ({
          id: document.id ?? "",
          name: document.name ?? "Unknown document",
          size: Number(document.size) || 0,
          createdAt: document.createdAt ?? "",
          pageCount: Number(document.pageCount) || 0,
          characterCount: Number(document.characterCount) || 0,
          chunkCount: Number(document.chunkCount) || 0,
          status: document.status ?? "unknown",
          hasOriginalPdf: document.hasOriginalPdf === true,
          storageType: document.storageType ?? "text-only",
        }),
      );

      setDocuments(loadedDocuments);

      return true;
    } catch (error) {
      console.error("Load documents error:", error);

      setNotice(
        error instanceof Error
          ? error.message
          : "Could not load saved documents.",
      );

      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  // ----------------------------------------------
  // FILTER DOCUMENTS
  // ----------------------------------------------

  const filteredDocuments = useMemo(() => {
    return documents.filter((document) =>
      document.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [documents, searchQuery]);

  // ----------------------------------------------
  // UPLOAD PDF DOCUMENTS
  // ----------------------------------------------

  async function handleFileSelection(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const selectedFiles = Array.from(event.target.files ?? []);

    if (selectedFiles.length === 0) {
      return;
    }

    const errors: string[] = [];
    const existingNames = new Set(documents.map((document) => document.name));

    setIsProcessing(true);
    setNotice("");

    try {
      for (const file of selectedFiles) {
        const isPdf =
          file.type === "application/pdf" ||
          file.name.toLowerCase().endsWith(".pdf");

        if (!isPdf) {
          errors.push(`${file.name}: Only PDF files are supported.`);
          continue;
        }

        if (file.size === 0 || file.size > MAX_FILE_SIZE) {
          errors.push(`${file.name}: PDF must be between 1 byte and 20 MB.`);
          continue;
        }

        if (existingNames.has(file.name)) {
          errors.push(
            `${file.name}: This filename is already in your document library.`,
          );
          continue;
        }

        try {
          const formData = new FormData();
          formData.append("file", file);

          let savedSuccessfully = false;
          let fallbackReason = "Patram is unavailable.";

          // ----------------------------------------
          // 1. ATTEMPT PATRAM
          // ----------------------------------------

          setNotice(`Checking Patram availability for ${file.name}...`);

          try {
            const patramResponse = await fetch("/api/patram/extract", {
              method: "POST",
              body: formData,
            });

            const patramResult = await patramResponse.json();

            // HTTP success alone is insufficient.
            // The document must also be saved in MongoDB.
            if (
              patramResponse.ok &&
              patramResult.success === true &&
              patramResult.databaseSaved === true
            ) {
              savedSuccessfully = true;
            } else {
              fallbackReason =
                patramResult.message ??
                patramResult.result?.detail ??
                patramResult.result?.message ??
                `Patram returned HTTP ${patramResponse.status}.`;
            }
          } catch (error) {
            fallbackReason =
              error instanceof Error
                ? error.message
                : "Could not connect to Patram.";
          }

          // ----------------------------------------
          // 2. FALL BACK TO EXISTING EXTRACTION
          // ----------------------------------------

          if (!savedSuccessfully) {
            console.warn(`Patram fallback for ${file.name}:`, fallbackReason);

            setNotice(
              `Patram unavailable. Using unpdf + Gemini for ${file.name}...`,
            );

            const fallbackForm = new FormData();
            fallbackForm.append("file", file);

            const fallbackResponse = await fetch("/api/documents/extract", {
              method: "POST",
              body: fallbackForm,
            });

            const fallbackResult = await fallbackResponse.json();

            if (
              !fallbackResponse.ok ||
              !fallbackResult.success ||
              !fallbackResult.databaseSaved
            ) {
              throw new Error(
                fallbackResult.error ??
                  "PDF extraction or database saving failed.",
              );
            }

            savedSuccessfully = true;

            setNotice(
              `${file.name}: Successfully processed using unpdf + Gemini.`,
            );
          } else {
            setNotice(`${file.name}: Successfully processed using Patram.`);
          }

          if (savedSuccessfully) {
            existingNames.add(file.name);
            await loadDocuments();
          }
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Unknown extraction error.";

          errors.push(`${file.name}: ${message}`);
        }
      }

      if (errors.length > 0) {
        setNotice(errors.join(" "));
      } else {
        setNotice(
          "PDF processing completed. Your document library is up to date.",
        );
      }
    } finally {
      setIsProcessing(false);
      event.target.value = "";
    }
  }

  // ----------------------------------------------
  // DELETE DOCUMENT
  // ----------------------------------------------

  async function removeDocument(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this document and its extracted chunks?",
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(id);

    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error ?? "Could not delete document.");
      }

      askRequestIdRef.current += 1;

      setAskResult(null);
      setAskError("");
      setIsAsking(false);

      setDocuments((previous) =>
        previous.filter((document) => document.id !== id),
      );

      const refreshed = await loadDocuments();

      if (refreshed) {
        setNotice(
          "Document and its extracted chunks were deleted successfully. Previous AI answer and evidence have been cleared.",
        );
      } else {
        setNotice(
          "Document was deleted successfully, but the document list could not be refreshed. Please reload the dashboard.",
        );
      }
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not delete document.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  // ----------------------------------------------
  // OPEN PDF VIEWER
  // ----------------------------------------------

  function openPdf(document: DocumentItem, pageNumber = 1) {
    setSelectedPdf({
      id: document.id,
      name: document.name,
      pageNumber: Math.max(1, Math.floor(pageNumber) || 1),
    });
  }

  function openSourcePdf(sourceNumber: number) {
    const source = askResult?.sources.find(
      (item) => item.sourceNumber === sourceNumber,
    );

    if (!source) return;

    const evidenceCard = document.getElementById(
      `evidence-source-${source.sourceNumber}`,
    );
    evidenceCard?.scrollIntoView({ behavior: "smooth", block: "center" });

    const sourceDocument = documents.find(
      (item) => item.id === source.documentId,
    );

    if (!sourceDocument?.hasOriginalPdf) {
      setNotice(
        `The original PDF for ${source.documentName} is not available in GridFS. The extracted evidence is shown below.`,
      );
      return;
    }

    openPdf(sourceDocument, source.pageNumber);
  }

  // ----------------------------------------------
  // OPEN FILE PICKER
  // ----------------------------------------------

  function openFilePicker() {
    if (isProcessing) return;

    fileInputRef.current?.click();
  }

  // ----------------------------------------------
  // ASK AI QUESTION
  // ----------------------------------------------

  async function handleAskQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion) {
      setAskError("Please enter a question.");
      return;
    }

    if (trimmedQuestion.length > 1000) {
      setAskError("Your question cannot exceed 1000 characters.");
      return;
    }

    if (documents.length === 0) {
      setAskError("Please upload at least one PDF before asking a question.");
      return;
    }

    const requestId = ++askRequestIdRef.current;

    setIsAsking(true);
    setAskError("");
    setAskResult(null);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: trimmedQuestion,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error ??
            result.message ??
            "Unable to generate an answer. Please try again.",
        );
      }

      if (requestId !== askRequestIdRef.current) {
        return;
      }

      const normalizedSources: AskSource[] = Array.isArray(result.sources)
        ? result.sources.map((source: Partial<AskSource>, index: number) => {
            const parsedSourceNumber = Number(source.sourceNumber);

            const parsedPageNumber = Number(source.pageNumber);

            const parsedChunkIndex = Number(source.chunkIndex);

            const parsedScore = Number(source.score);

            return {
              sourceNumber:
                Number.isInteger(parsedSourceNumber) && parsedSourceNumber > 0
                  ? parsedSourceNumber
                  : index + 1,

              documentId:
                typeof source.documentId === "string" ? source.documentId : "",

              documentName:
                typeof source.documentName === "string" &&
                source.documentName.trim()
                  ? source.documentName
                  : "Unknown document",

              pageNumber:
                Number.isFinite(parsedPageNumber) && parsedPageNumber >= 0
                  ? parsedPageNumber
                  : 0,

              chunkIndex:
                Number.isFinite(parsedChunkIndex) && parsedChunkIndex >= 0
                  ? parsedChunkIndex
                  : 0,

              score: Number.isFinite(parsedScore) ? parsedScore : 0,

              text: typeof source.text === "string" ? source.text : "",
            };
          })
        : [];

      setAskResult({
        success: true,

        question:
          typeof result.question === "string"
            ? result.question
            : trimmedQuestion,

        answer: typeof result.answer === "string" ? result.answer : "",

        sources: normalizedSources,

        retrievalStatus:
          typeof result.retrievalStatus === "string"
            ? result.retrievalStatus
            : normalizedSources.length > 0
              ? "matches_found"
              : "no_matches",

        model: result.model,
      });
    } catch (error) {
      console.error("AI Assistant error:", error);

      if (requestId === askRequestIdRef.current) {
        setAskError(
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
        );
      }
    } finally {
      if (requestId === askRequestIdRef.current) {
        setIsAsking(false);
      }
    }
  }

  // ----------------------------------------------
  // SUGGESTED QUESTIONS
  // ----------------------------------------------

  function useSuggestedQuestion(value: string) {
    askRequestIdRef.current += 1;

    setIsAsking(false);
    setQuestion(value);
    setAskError("");
    setAskResult(null);

    document.getElementById("assistant-question")?.focus();
  }

  // ----------------------------------------------
  // CLEAR ANSWER
  // ----------------------------------------------

  function clearAnswer() {
    askRequestIdRef.current += 1;

    setAskResult(null);
    setQuestion("");
    setAskError("");
    setIsAsking(false);
  }

  // ----------------------------------------------
  // DASHBOARD STATISTICS
  // ----------------------------------------------

  const totalStorage = documents.reduce((total, item) => total + item.size, 0);

  const totalPages = documents.reduce(
    (total, item) => total + item.pageCount,
    0,
  );

  const totalChunks = documents.reduce(
    (total, item) => total + item.chunkCount,
    0,
  );

  const availablePdfCount = documents.filter(
    (document) => document.hasOriginalPdf,
  ).length;

  // ----------------------------------------------
  // DASHBOARD UI
  // ----------------------------------------------

  return (
    <main className="min-h-screen bg-[#080B16] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-indigo-600/[0.07] blur-[130px]" />

        <div className="absolute -right-40 top-80 h-96 w-96 rounded-full bg-violet-600/[0.07] blur-[130px]" />
      </div>

      <div className="relative z-10 flex min-h-screen">
        {/* SIDEBAR */}

        <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.07] bg-[#0B1020] px-5 py-7 lg:flex">
          <a href="/" className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
              <SparkleIcon />
            </div>

            <div>
              <p className="text-lg font-bold">
                Pramaan<span className="text-indigo-400">Search</span>
              </p>

              <p className="text-[9px] tracking-[0.2em] text-slate-500">
                DOCUMENT INTELLIGENCE
              </p>
            </div>
          </a>

          <div className="mt-12">
            <p className="mb-4 px-3 text-[10px] font-semibold tracking-[0.2em] text-slate-600">
              WORKSPACE
            </p>

            <nav className="space-y-2">
              <a
                href="#overview"
                className="flex items-center gap-3 rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-4 py-3 text-sm font-medium text-indigo-300"
              >
                <span>▦</span>
                Dashboard
              </a>

              <a
                href="#documents"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
              >
                <FileIcon />
                My Documents
              </a>

              <a
                href="#assistant"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
              >
                <span>✧</span>
                AI Assistant
              </a>

              <a
                href="#evidence"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white"
              >
                <span>◇</span>
                Evidence Explorer
              </a>
            </nav>
          </div>

          <div className="mt-auto rounded-2xl border border-indigo-400/15 bg-gradient-to-br from-indigo-500/10 to-violet-500/[0.04] p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
              <SparkleIcon />
            </div>

            <p className="text-sm font-semibold text-slate-200">
              Intelligent document search
            </p>

            <p className="mt-2 text-xs leading-6 text-slate-500">
              Read documents, discover information, and verify answers with
              supporting evidence.
            </p>

            <a
              href="/"
              className="mt-4 inline-flex text-xs font-semibold text-indigo-300 hover:text-indigo-200"
            >
              Visit homepage →
            </a>
          </div>
        </aside>

        {/* MAIN CONTENT */}

        <div className="min-w-0 flex-1">
          {/* HEADER */}

          <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#080B16]/90 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-10">
              <div>
                <a href="/" className="text-sm font-bold lg:hidden">
                  Pramaan<span className="text-indigo-400">Search</span>
                </a>

                <p className="hidden text-xs text-slate-500 lg:block">
                  Workspace / Dashboard
                </p>

                <p className="mt-1 text-xs text-slate-500 lg:hidden">
                  Your document workspace
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden text-xs text-slate-500 sm:block">
                  Personal workspace
                </span>

                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-500/15 text-sm font-bold text-indigo-300">
                  P
                </div>
              </div>
            </div>

            <nav className="flex gap-2 overflow-x-auto border-t border-white/[0.05] px-5 py-3 lg:hidden">
              <a
                href="#overview"
                className="shrink-0 rounded-lg bg-indigo-500/15 px-3 py-2 text-xs text-indigo-300"
              >
                Dashboard
              </a>

              <a
                href="#documents"
                className="shrink-0 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/[0.05]"
              >
                Documents
              </a>

              <a
                href="#assistant"
                className="shrink-0 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/[0.05]"
              >
                AI Assistant
              </a>

              <a
                href="#evidence"
                className="shrink-0 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/[0.05]"
              >
                Evidence
              </a>
            </nav>
          </header>

          <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
            {/* OVERVIEW */}

            <section id="overview">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-indigo-400">
                    YOUR WORKSPACE
                  </p>

                  <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                    Dashboard
                  </h1>

                  <p className="mt-3 text-sm text-slate-400">
                    Manage your documents and discover knowledge with AI.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openFilePicker}
                  disabled={isProcessing}
                  className="inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-3.5 text-sm font-semibold shadow-lg shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:shadow-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <UploadIcon />
                  {isProcessing ? "Processing PDFs..." : "Upload documents"}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={handleFileSelection}
                className="hidden"
                aria-label="Select PDF documents"
              />

              {notice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-6 flex items-start justify-between gap-4 rounded-xl border border-indigo-400/20 bg-indigo-500/[0.08] px-4 py-3 text-xs leading-6 text-indigo-200"
                >
                  <span>{notice}</span>

                  <button
                    type="button"
                    onClick={() => setNotice("")}
                    className="shrink-0 text-indigo-300 hover:text-white"
                    aria-label="Dismiss message"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* STATISTICS */}

              <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-white/[0.08] bg-[#101525] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Total documents
                    </span>
                    <FileIcon />
                  </div>

                  <p className="mt-5 text-3xl font-bold">
                    {isLoading ? "..." : documents.length}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Saved in MongoDB
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-[#101525] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Total storage
                    </span>
                    <span className="text-xl text-violet-300">▤</span>
                  </div>

                  <p className="mt-5 text-3xl font-bold">
                    {formatFileSize(totalStorage)}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Uploaded PDF sizes
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-[#101525] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Extracted pages
                    </span>
                    <span className="text-xl text-sky-300">文</span>
                  </div>

                  <p className="mt-5 text-3xl font-bold">{totalPages}</p>

                  <p className="mt-2 text-xs text-slate-500">Pages processed</p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-[#101525] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Document chunks
                    </span>
                    <SparkleIcon />
                  </div>

                  <p className="mt-5 text-3xl font-bold">{totalChunks}</p>

                  <p className="mt-2 text-xs text-slate-500">
                    Stored for retrieval
                  </p>
                </div>
              </div>

              {/* PDF STORAGE STATUS */}

              {!isLoading && documents.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#101525] px-4 py-3">
                  <span className="text-xs text-slate-400">
                    Original PDFs available in GridFS
                  </span>

                  <span className="text-xs font-semibold text-indigo-300">
                    {availablePdfCount} of {documents.length} documents
                  </span>
                </div>
              )}
            </section>

            {/* UPLOAD SECTION */}

            <section className="mt-10">
              <div className="mb-5">
                <h2 className="text-lg font-semibold">Add your documents</h2>

                <p className="mt-1 text-xs text-slate-500">
                  Upload PDFs to extract their text and page information.
                </p>
              </div>

              <button
                type="button"
                onClick={openFilePicker}
                disabled={isProcessing}
                className="group flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-indigo-400/30 bg-indigo-500/[0.035] px-5 py-12 text-center transition hover:border-indigo-400/60 hover:bg-indigo-500/[0.07] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300 transition group-hover:scale-105">
                  <UploadIcon />
                </div>

                <p className="mt-5 text-sm font-semibold text-slate-200">
                  {isProcessing
                    ? "Processing your PDF documents..."
                    : "Click to select PDF documents"}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  PDF files only · Maximum 20 MB per file
                </p>

                <span className="mt-5 rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-4 py-2 text-xs font-semibold text-indigo-300">
                  {isProcessing ? "Please wait..." : "Browse files"}
                </span>
              </button>
            </section>

            {/* DOCUMENT LIBRARY */}

            <section id="documents" className="mt-12 scroll-mt-28">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-indigo-400">
                    DOCUMENT LIBRARY
                  </p>

                  <h2 className="mt-2 text-xl font-bold">My Documents</h2>

                  <p className="mt-2 text-xs text-slate-500">
                    Browse your saved PDFs and processing information.
                  </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                    <SearchIcon />
                  </span>

                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search documents..."
                    className="w-full rounded-xl border border-white/10 bg-[#101525] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-400/50"
                  />
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101525]">
                {isLoading ? (
                  <div className="px-5 py-14 text-center">
                    <p className="text-sm text-slate-300">
                      Loading your documents...
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      Retrieving saved records from MongoDB.
                    </p>
                  </div>
                ) : filteredDocuments.length > 0 ? (
                  <>
                    <div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_auto] gap-4 border-b border-white/[0.07] px-6 py-4 text-[10px] font-semibold tracking-wider text-slate-500 sm:grid">
                      <span>DOCUMENT</span>
                      <span>FILE SIZE</span>
                      <span>ADDED</span>
                      <span>ACTION</span>
                    </div>

                    <div className="divide-y divide-white/[0.06]">
                      {filteredDocuments.map((document) => (
                        <div
                          key={document.id}
                          className="grid gap-4 px-5 py-5 transition hover:bg-white/[0.02] sm:grid-cols-[minmax(0,2fr)_1fr_1fr_auto] sm:items-center sm:px-6"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
                              <FileIcon />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-200">
                                {document.name}
                              </p>

                              <p className="mt-1 text-[10px] text-slate-500">
                                PDF · {document.pageCount} pages ·{" "}
                                {document.characterCount.toLocaleString(
                                  "en-IN",
                                )}{" "}
                                characters · {document.chunkCount} chunks
                              </p>

                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {document.status === "processed" ||
                                document.status === "completed" ? (
                                  <span className="inline-flex rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2 py-1 text-[9px] text-emerald-300">
                                    Text extracted
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-1 text-[9px] text-amber-300">
                                    Visual processing needed
                                  </span>
                                )}

                                <span className="text-[10px] text-slate-500">
                                  Stored in database
                                </span>

                                {document.hasOriginalPdf && (
                                  <span className="text-[10px] text-emerald-300">
                                    Original PDF stored
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400 sm:hidden">
                              File size
                            </p>

                            <p className="mt-1 text-xs text-slate-300 sm:mt-0">
                              {formatFileSize(document.size)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400 sm:hidden">
                              Added
                            </p>

                            <p className="mt-1 text-xs text-slate-300 sm:mt-0">
                              {formatDate(document.createdAt)}
                            </p>
                          </div>

                          {/* PDF OPEN AND DELETE ACTIONS */}

                          <div className="flex flex-wrap items-center gap-2">
                            {document.hasOriginalPdf ? (
                              <button
                                type="button"
                                onClick={() => openPdf(document)}
                                className="w-fit rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20"
                                title="Preview original PDF"
                              >
                                View PDF
                              </button>
                            ) : (
                              <span
                                className="w-fit rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-500"
                                title="Original PDF was not stored in GridFS"
                              >
                                PDF unavailable
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => void removeDocument(document.id)}
                              disabled={deletingId === document.id}
                              className="w-fit rounded-lg border border-rose-400/15 px-3 py-2 text-xs text-rose-300 transition hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === document.id
                                ? "Deleting..."
                                : "Remove"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="px-5 py-14 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-slate-500">
                      <FileIcon />
                    </div>

                    <h3 className="mt-5 text-sm font-semibold text-slate-200">
                      {searchQuery
                        ? "No matching documents"
                        : "No documents yet"}
                    </h3>

                    <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-500">
                      {searchQuery
                        ? "Try another search term."
                        : "Select your first PDF document to extract its text and build your document library."}
                    </p>

                    {!searchQuery && (
                      <button
                        type="button"
                        onClick={openFilePicker}
                        disabled={isProcessing}
                        className="mt-5 rounded-lg bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-50"
                      >
                        Upload your first PDF
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* AI ASSISTANT */}

            <section
              id="assistant"
              className="mt-12 scroll-mt-28 rounded-2xl border border-indigo-400/15 bg-gradient-to-br from-indigo-500/[0.09] to-violet-500/[0.035] p-6 sm:p-8"
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300">
                    <SparkleIcon />
                  </div>

                  <div>
                    <p className="text-xs font-semibold tracking-[0.18em] text-indigo-300">
                      MULTILINGUAL AI
                    </p>

                    <h2 className="mt-2 text-lg font-bold">
                      AI Research Assistant
                    </h2>

                    <p className="mt-2 max-w-xl text-xs leading-6 text-slate-400">
                      Ask questions across your documents in Gujarati, Hindi, or
                      English. Get answers supported by source pages and
                      relevant passages.
                    </p>
                  </div>
                </div>

                <span className="w-fit rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1.5 text-[10px] font-medium text-emerald-300">
                  Gemini API configured
                </span>
              </div>

              <form onSubmit={handleAskQuestion} className="mt-8">
                <label
                  htmlFor="assistant-question"
                  className="mb-3 block text-sm font-medium text-slate-200"
                >
                  Ask a question about your documents
                </label>

                <textarea
                  id="assistant-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Example: What React.js experience is mentioned in the uploaded resume?"
                  rows={3}
                  maxLength={1000}
                  disabled={isAsking}
                  className="w-full resize-y rounded-xl border border-white/10 bg-[#0B1020] px-4 py-4 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-indigo-400/50 disabled:opacity-60"
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[10px] text-slate-500">
                    {question.length}/1000 characters
                  </p>

                  <button
                    type="submit"
                    disabled={
                      isAsking || !question.trim() || documents.length === 0
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-3 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  >
                    {isAsking ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Searching documents...
                      </>
                    ) : (
                      <>
                        <SparkleIcon />
                        Ask PramaanSearch
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* SUGGESTED QUESTIONS */}

              <div className="mt-6">
                <p className="mb-3 text-[10px] font-semibold tracking-wider text-slate-500">
                  TRY A QUESTION
                </p>

                <div className="flex flex-wrap gap-2">
                  {[
                    "What React.js experience is mentioned in the uploaded resume?",
                    "What are the main project requirements?",
                    "Which technologies are mentioned in the documents?",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => useSuggestedQuestion(suggestion)}
                      disabled={isAsking}
                      className="rounded-lg border border-white/[0.09] bg-white/[0.025] px-3 py-2 text-left text-[10px] leading-5 text-slate-400 transition hover:border-indigo-400/30 hover:bg-indigo-500/[0.08] hover:text-indigo-200 disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {/* AI ERROR */}

              {askError && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-xs leading-6 text-rose-300"
                >
                  {askError}
                </div>
              )}

              {/* LOADING */}

              {isAsking && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-7 rounded-xl border border-indigo-400/15 bg-[#0B1020]/80 p-5"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-400/30 border-t-indigo-300" />

                    <div>
                      <p className="text-sm font-medium text-slate-200">
                        Searching your documents
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Retrieving evidence and generating an answer with
                        Gemini.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* AI ANSWER */}

              {askResult && (
                <div className="mt-8 space-y-5">
                  <div className="rounded-2xl border border-indigo-400/20 bg-[#0B1020]/90 p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <SparkleIcon />

                        <h3 className="text-sm font-semibold text-slate-100">
                          PramaanSearch Answer
                        </h3>
                      </div>

                      <span
                        className={`rounded-full border px-3 py-1 text-[9px] ${
                          askResult.sources.length > 0
                            ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                            : "border-amber-400/20 bg-amber-400/10 text-amber-300"
                        }`}
                      >
                        {askResult.sources.length > 0
                          ? `Evidence retrieved · ${askResult.sources.length} sources`
                          : "No matching evidence"}
                      </span>
                    </div>

                    <div className="mt-5 border-l-2 border-indigo-400/50 pl-4">
                      <p className="text-xs leading-6 text-slate-500">
                        Your question
                      </p>

                      <p className="mt-1 text-sm font-medium leading-6 text-slate-200">
                        {askResult.question}
                      </p>
                    </div>

                    <div className="mt-6">
                      <FormattedAnswer
                        answer={askResult.answer}
                        sources={askResult.sources}
                        onOpenSourcePdf={openSourcePdf}
                      />
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                      <span className="text-[10px] text-slate-500">
                        Generated using {askResult.model ?? "Gemini"}
                      </span>

                      <button
                        type="button"
                        onClick={clearAnswer}
                        className="text-[10px] font-medium text-indigo-300 transition hover:text-white"
                      >
                        Clear answer
                      </button>
                    </div>
                  </div>

                  {/* EVIDENCE EXPLORER */}

                  <div
                    id="evidence"
                    className="scroll-mt-28 rounded-2xl border border-emerald-400/15 bg-[#101525] p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold tracking-[0.18em] text-emerald-300">
                          EVIDENCE EXPLORER
                        </p>

                        <h3 className="mt-2 text-base font-bold text-slate-100">
                          Supporting sources
                        </h3>
                      </div>

                      <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1 text-[10px] text-emerald-300">
                        {askResult.sources.length} sources
                      </span>
                    </div>

                    {askResult.sources.length > 0 ? (
                      <div className="mt-5 space-y-3">
                        {askResult.sources.map((source, index) => (
                          <div
                            key={`${source.documentId}-${source.pageNumber}-${source.chunkIndex}-${source.sourceNumber}-${index}`}
                            id={`evidence-source-${source.sourceNumber}`}
                            className="scroll-mt-32 rounded-xl border border-white/[0.07] bg-[#0B1020] p-4 transition-colors target:border-emerald-400/70 target:ring-2 target:ring-emerald-400/20"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                                  <FileIcon />
                                </div>

                                <div className="min-w-0">
                                  <p className="break-words text-xs font-semibold text-slate-200">
                                    [{source.sourceNumber}]{" "}
                                    {source.documentName}
                                  </p>

                                  <p className="mt-2 text-[10px] text-slate-500">
                                    Page {source.pageNumber} · Chunk{" "}
                                    {source.chunkIndex}
                                  </p>
                                </div>
                              </div>

                              <span className="shrink-0 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.05] px-2 py-1 text-[9px] text-emerald-300">
                                Source [{source.sourceNumber}]
                              </span>
                            </div>

                            {source.text && (
                              <div className="mt-4 rounded-lg border border-white/[0.06] bg-white/[0.025] p-4">
                                <p className="mb-2 text-[9px] font-semibold tracking-[0.15em] text-emerald-300">
                                  EXTRACTED EVIDENCE
                                </p>

                                <p className="whitespace-pre-wrap break-words text-xs leading-6 text-slate-300">
                                  {source.text}
                                </p>
                              </div>
                            )}

                            {!source.text && (
                              <p className="mt-4 rounded-lg bg-amber-400/[0.05] p-3 text-xs text-amber-200">
                                Passage text was not included in the API
                                response. Please check the Ask API response.
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-5 rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-4">
                        <p className="text-xs leading-6 text-amber-200">
                          No matching passages were found in the uploaded
                          documents. PramaanSearch could not verify an answer
                          from the available evidence.
                        </p>
                      </div>
                    )}

                    <p className="mt-5 text-[10px] leading-5 text-slate-500">
                      Each source displays the extracted passage used during
                      retrieval, together with its original document, page and
                      chunk reference. Click a numeric citation in the answer to
                      jump to its matching evidence card. Original PDFs stored
                      in GridFS can be previewed directly at the cited page.
                      Source highlighting and advanced evidence inspection are
                      planned improvements.
                    </p>
                  </div>
                </div>
              )}

              {!askResult && !isAsking && documents.length === 0 && (
                <p className="mt-5 text-xs text-amber-300">
                  Upload a PDF document before asking the AI Assistant a
                  question.
                </p>
              )}
            </section>

            {/* TRUST AND TRANSPARENCY */}

            <section className="mt-6 scroll-mt-28 rounded-2xl border border-white/[0.08] bg-[#101525] p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                  <span className="text-2xl">◇</span>
                </div>

                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-emerald-300">
                    TRUST AND TRANSPARENCY
                  </p>

                  <h2 className="mt-2 text-lg font-bold">Evidence Explorer</h2>

                  <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-400">
                    Inspect supporting passages, verify page-level citations,
                    explore tables and charts, and identify when an answer
                    cannot be found in the available documents.
                  </p>

                  <p className="mt-4 text-xs text-slate-500">
                    Extracted passages are displayed alongside source
                    references. Original PDFs stored in GridFS can be previewed
                    at cited pages. Source highlighting and advanced evidence
                    inspection are planned improvements.
                  </p>
                </div>
              </div>
            </section>

            {/* FOOTER */}

            <footer className="mt-12 border-t border-white/[0.07] py-7 text-center sm:text-left">
              <p className="text-xs text-slate-600">
                © <CurrentYear /> PramaanSearch · Search Smarter. Discover
                Truth.
              </p>
            </footer>
          </div>
        </div>
      </div>
      {selectedPdf && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setSelectedPdf(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`PDF viewer: ${selectedPdf.name}`}
        >
          <div
            className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101525] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-300">
                  <FileIcon />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-white">
                    {selectedPdf.name}
                  </h2>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Original PDF · Page {selectedPdf.pageNumber} · PramaanSearch
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={`/api/documents/${encodeURIComponent(selectedPdf.id)}/file#page=${selectedPdf.pageNumber}&toolbar=1&navpanes=0&view=FitH`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10"
                >
                  Open in new tab ↗
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedPdf(null)}
                  className="rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300 transition hover:bg-rose-500/10"
                  aria-label="Close PDF viewer"
                >
                  Close ✕
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 bg-[#252525]">
              <iframe
                key={`${selectedPdf.id}-${selectedPdf.pageNumber}`}
                src={`/api/documents/${encodeURIComponent(selectedPdf.id)}/file#page=${selectedPdf.pageNumber}&toolbar=1&navpanes=0&view=FitH`}
                title={`PDF preview: ${selectedPdf.name}`}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
