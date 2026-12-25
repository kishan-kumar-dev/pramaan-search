"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type SearchResult = {
  documentId: string;
  documentName: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  characterCount: number;
  matchedTerms: string[];
  score: number;
};

type SearchResponse = {
  success: boolean;
  query?: string;
  searchType?: string;
  totalChunksSearched?: number;
  resultCount?: number;
  results?: SearchResult[];
  message?: string;
  error?: string;
};

const suggestions = [
  "React.js and Next.js",
  "Node.js projects",
  "Technical skills",
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [totalChunks, setTotalChunks] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setError("Please enter something to search.");
      return;
    }

    setIsLoading(true);
    setError("");
    setMessage("");
    setHasSearched(false);
    setResults([]);

    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(trimmedQuery)}`,
        { cache: "no-store" },
      );

      const data: SearchResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Search failed.");
      }

      setResults(data.results || []);
      setSearchedQuery(data.query || trimmedQuery);
      setTotalChunks(data.totalChunksSearched || 0);
      setMessage(data.message || "");
      setHasSearched(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while searching.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function clearSearch() {
    setQuery("");
    setResults([]);
    setSearchedQuery("");
    setTotalChunks(0);
    setMessage("");
    setError("");
    setHasSearched(false);
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080b14] text-white">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-48 left-1/2 h-[480px] w-[700px] -translate-x-1/2 rounded-full bg-violet-700/15 blur-[130px]" />
        <div className="absolute right-0 top-[550px] h-80 w-80 rounded-full bg-indigo-600/10 blur-[120px]" />
      </div>

      <div className="relative z-10">
        {/* Navigation */}
        <header className="border-b border-white/[0.07] bg-[#080b14]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-lg font-bold shadow-lg shadow-violet-900/30">
                P
              </div>

              <div>
                <div className="text-lg font-bold tracking-tight">
                  Pramaan<span className="text-violet-400">Search</span>
                </div>
                <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-gray-500">
                  Document Intelligence
                </div>
              </div>
            </Link>

            <nav className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/dashboard"
                className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-white sm:text-sm"
              >
                Dashboard
                <span className="ml-2 text-violet-400">↗</span>
              </Link>
            </nav>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 pb-12 pt-12 sm:px-8 sm:pt-20">
          {/* Hero */}
          <section className="mx-auto max-w-4xl text-center">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.08] px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-200 sm:text-xs">
                AI-powered document intelligence
              </span>
            </div>

            <h1 className="text-4xl font-bold leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
              Your documents.
              <br />
              <span className="bg-gradient-to-r from-violet-400 via-indigo-400 to-blue-400 bg-clip-text text-transparent">
                Every answer.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-gray-400 sm:text-base sm:leading-8">
              Search across your documents, uncover relevant evidence, and trace
              every discovery back to its original source.
            </p>

            {/* Search */}
            <form onSubmit={handleSearch} className="mx-auto mt-10 max-w-3xl">
              <div className="group rounded-2xl border border-white/10 bg-[#111827]/90 p-2 shadow-2xl shadow-black/30 transition focus-within:border-violet-400/50 focus-within:shadow-violet-950/30 sm:flex sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5 shrink-0 text-violet-400"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m16 16 4 4" />
                  </svg>

                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search anything in your documents..."
                    maxLength={300}
                    aria-label="Search documents"
                    className="h-12 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-gray-500 sm:text-base"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-7 text-sm font-semibold shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:mt-0 sm:w-auto"
                >
                  {isLoading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Searching
                    </>
                  ) : (
                    <>
                      Search evidence
                      <span>→</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Suggestions */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="mr-1 text-xs text-gray-500">Try searching</span>

              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuery(item)}
                  className="rounded-full border border-white/[0.09] bg-white/[0.025] px-3 py-2 text-xs text-gray-400 transition hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-violet-200"
                >
                  {item}
                </button>
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="mx-auto mt-6 max-w-3xl rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-left text-sm text-red-300"
              >
                <span className="font-semibold">Search error:</span> {error}
              </div>
            )}
          </section>

          {/* Loading state */}
          {isLoading && (
            <div className="mx-auto mt-16 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.025] p-10 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-violet-400/20 border-t-violet-400" />
              <p className="mt-5 text-sm font-medium text-white">
                Searching your document library
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Finding relevant passages and evidence...
              </p>
            </div>
          )}

          {/* Results */}
          {hasSearched && !isLoading && (
            <section className="mt-16">
              <div className="mb-7 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end">
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-400">
                    Search results
                  </div>

                  <h2 className="mt-3 break-words text-xl font-bold sm:text-2xl">
                    Evidence discovered
                  </h2>

                  <p className="mt-2 break-words text-sm text-gray-400">
                    Results for{" "}
                    <span className="text-gray-200">
                      &quot;{searchedQuery}&quot;
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={clearSearch}
                  className="self-start rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-gray-400 transition hover:border-white/20 hover:text-white sm:self-auto"
                >
                  ✕ Clear search
                </button>
              </div>

              {/* Search statistics */}
              <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <div className="text-2xl font-bold text-white">
                    {totalChunks.toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    Chunks searched
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
                  <div className="text-2xl font-bold text-violet-300">
                    {results.length}
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    Matching passages
                  </div>
                </div>

                <div className="col-span-2 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 sm:col-span-1">
                  <div className="text-2xl font-bold text-emerald-300">✓</div>
                  <div className="mt-1 text-xs text-gray-500">
                    Source references available
                  </div>
                </div>
              </div>

              {results.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#111827] px-6 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-3xl text-violet-300">
                    ⌕
                  </div>

                  <h3 className="mt-5 text-lg font-semibold">
                    No matching evidence found
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-400">
                    {message ||
                      "Try different keywords or upload another document to your library."}
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {results.map((result, index) => (
                    <article
                      key={`${result.documentId}-${result.pageNumber}-${result.chunkIndex}`}
                      className="group rounded-2xl border border-white/[0.09] bg-[#111827]/85 p-5 transition duration-300 hover:border-violet-400/30 hover:bg-[#141b2e] sm:p-7"
                    >
                      {/* Result heading */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-300">
                            #{String(index + 1).padStart(2, "0")}
                          </span>

                          <span className="rounded-lg border border-white/10 bg-white/[0.025] px-3 py-1.5 text-xs text-gray-400">
                            Page {result.pageNumber}
                          </span>

                          <span className="rounded-lg border border-white/10 bg-white/[0.025] px-3 py-1.5 text-xs text-gray-400">
                            Chunk {result.chunkIndex}
                          </span>
                        </div>

                        <div className="rounded-lg border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1.5 text-xs font-medium text-emerald-300">
                          Score: {result.score}
                        </div>
                      </div>

                      {/* Document name */}
                      <div className="mt-6 flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-400/10 bg-red-400/[0.08] text-lg">
                          PDF
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-sm font-semibold text-gray-100 sm:text-base">
                            {result.documentName}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            Source document · Page {result.pageNumber}
                          </p>
                        </div>
                      </div>

                      {/* Evidence */}
                      <div className="mt-6 rounded-xl border border-white/[0.06] bg-[#090e1a] p-4 sm:p-5">
                        <div className="mb-3 flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">
                            Retrieved evidence
                          </span>
                        </div>

                        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300">
                          {result.text}
                        </p>
                      </div>

                      {/* Matched terms */}
                      {result.matchedTerms?.length > 0 && (
                        <div className="mt-5 flex flex-wrap items-center gap-2">
                          <span className="mr-1 text-xs text-gray-500">
                            Matched terms
                          </span>

                          {result.matchedTerms.map((term, termIndex) => (
                            <span
                              key={`${term}-${termIndex}`}
                              className="rounded-full border border-emerald-400/10 bg-emerald-400/[0.07] px-3 py-1 text-[11px] font-medium text-emerald-300"
                            >
                              {term}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Feature cards */}
          {!hasSearched && !isLoading && (
            <section className="mt-20">
              <div className="mb-7 text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">
                  Built for reliable discovery
                </p>
                <h2 className="mt-3 text-xl font-bold sm:text-2xl">
                  More than a document search
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  Discover information while keeping its source within reach.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    number: "01",
                    icon: "⌕",
                    title: "Search across documents",
                    description:
                      "Find relevant passages across your uploaded PDF library.",
                  },
                  {
                    number: "02",
                    icon: "◎",
                    title: "Discover evidence",
                    description:
                      "Explore retrieved passages with document and page references.",
                  },
                  {
                    number: "03",
                    icon: "✓",
                    title: "Verify every source",
                    description:
                      "Inspect extracted text before relying on the information.",
                  },
                ].map((feature) => (
                  <div
                    key={feature.number}
                    className="group rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 transition duration-300 hover:-translate-y-1 hover:border-violet-400/30 hover:bg-violet-500/[0.04]"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-2xl text-violet-300">
                        {feature.icon}
                      </div>
                      <span className="text-xs font-semibold tracking-widest text-gray-600">
                        {feature.number}
                      </span>
                    </div>

                    <h3 className="mt-6 text-sm font-semibold text-white">
                      {feature.title}
                    </h3>

                    <p className="mt-3 text-sm leading-6 text-gray-500">
                      {feature.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Footer */}
          <footer className="mt-24 border-t border-white/[0.07] py-8">
            <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
              <p className="text-sm font-semibold text-gray-400">
                Pramaan<span className="text-violet-400">Search</span>
              </p>

              <p className="text-xs text-gray-600">
                Search Smarter. Discover Truth.
              </p>

              <Link
                href="/dashboard"
                className="text-xs text-gray-500 transition hover:text-violet-300"
              >
                Manage documents →
              </Link>
            </div>
          </footer>
        </div>
      </div>
    </main>
  );
}
