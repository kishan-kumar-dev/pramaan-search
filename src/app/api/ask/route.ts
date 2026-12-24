import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { ObjectId } from "mongodb";

import clientPromise from "../../../lib/mongodb";
import { generateQueryEmbedding } from "../../../lib/embeddings";

// --------------------------------------------------
// MODEL CONFIGURATION
// --------------------------------------------------

const MODEL_ID = "gemini-3.5-flash-lite";
const MODEL_DISPLAY_NAME = "Gemini 3.5 Flash-Lite";

const FALLBACK_MODEL_ID = "gemini-4-hydrogen";
const FALLBACK_MODEL_DISPLAY_NAME = "Gemini 4 Hydrogen";

const MAX_GEMINI_RETRIES = 2;
const MAX_QUESTION_CHUNKS = 8;
const MAX_OVERVIEW_CHUNKS = 24;
const MAX_DOCUMENT_COVERAGE_CHUNKS_PER_DOCUMENT = 6;
const MAX_DATABASE_CHUNKS = 5000;

const MAX_HYBRID_CANDIDATES = 40;
const RRF_K = 60;
const MIN_SEMANTIC_SIMILARITY = 0.25;
const EMBEDDING_DIMENSIONS = 768;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
});

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type StoredChunk = {
  _id?: ObjectId;
  documentId: unknown;
  documentName: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  characterCount?: number;
  createdAt?: Date;
  embedding?: number[];
  embeddingModel?: string;
  embeddingDimensions?: number;
};

type ScoredChunk = {
  chunk: StoredChunk;
  score: number;
};

type RetrievedSource = {
  id: string;
  documentId: string;
  documentName: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  score: number;
};

type ModelConfig = {
  id: string;
  displayName: string;
};

// --------------------------------------------------
// TEXT NORMALIZATION
// --------------------------------------------------

function normalizeText(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

// --------------------------------------------------
// LANGUAGE DETECTION
// --------------------------------------------------

function isGujaratiQuestion(question: string): boolean {
  return /[\u0A80-\u0AFF]/.test(question);
}

function isHindiQuestion(question: string): boolean {
  return /[\u0900-\u097F]/.test(question);
}

function getAnswerLanguage(question: string): string {
  if (isGujaratiQuestion(question)) return "Gujarati";
  if (isHindiQuestion(question)) return "Hindi";
  return "English";
}

// --------------------------------------------------
// MULTILINGUAL INTENT DETECTION
// --------------------------------------------------

function isResumeQuestion(question: string): boolean {
  const normalized = normalizeText(question);

  return (
    /resume|curriculum vitae|cv/.test(normalized) ||
    /રિઝ્યૂમે|રિઝ્યુમે|રિઝ્યુમ|બાયોડેટા|સીવી/.test(normalized) ||
    /रिज्यूमे|रिज्यूम|बायोडाटा|सीवी|जीवनवृत्त/.test(normalized)
  );
}

function isSkillsQuestion(question: string): boolean {
  const normalized = normalizeText(question);

  return (
    /technical|technology|technologies|skill|skills|tech stack|programming/.test(
      normalized,
    ) ||
    /કૌશલ્ય|કૌશલ્યો|ટેકનિકલ|સ્કિલ|સ્કિલ્સ|ટેકનોલોજી/.test(normalized) ||
    /कौशल|कौशलों|तकनीकी|स्किल|स्किल्स|प्रौद्योगिकी|टेक्नोलॉजी/.test(normalized)
  );
}

// --------------------------------------------------
// COMPARISON INTENT
// --------------------------------------------------

function isComparisonQuestion(question: string): boolean {
  const normalized = normalizeText(question);

  return (
    /\b(compare|comparison|difference|differences|contrast|versus|vs|overlap|overlapping)\b/.test(
      normalized,
    ) ||
    /तुलना|अंतर|फर्क/.test(normalized) ||
    /સરખામણી|તફાવત|ફરક/.test(normalized)
  );
}

// --------------------------------------------------
// RESUME-SPECIFIC SKILLS INTENT
// --------------------------------------------------

function isResumeSkillsQuestion(question: string): boolean {
  // A comparison must search across documents.
  // Do not restrict it to resume chunks.
  if (isComparisonQuestion(question)) {
    return false;
  }

  return isResumeQuestion(question) && isSkillsQuestion(question);
}

// --------------------------------------------------
// DOCUMENT COVERAGE INTENT
// --------------------------------------------------

function isDocumentCoverageQuestion(question: string): boolean {
  const normalized = normalizeText(question);

  const patterns = [
    /each document/,
    /every document/,
    /all documents/,
    /each uploaded document/,
    /every uploaded document/,
    /all uploaded documents/,
    /each pdf/,
    /every pdf/,
    /all pdfs/,
    /each uploaded pdf/,
    /every uploaded pdf/,
    /all uploaded pdfs/,
    /document by document/,
    /separately for each/,
    /for every document/,
    /for each file/,
    /all my documents/,
    /each of the documents/,
    /each of my documents/,
    /हर दस्तावेज/,
    /प्रत्येक दस्तावेज/,
    /सभी दस्तावेज/,
    /हर पीडीएफ/,
    /દરેક દસ્તાવેજ/,
    /બધા દસ્તાવેજો/,
    /દરેક પીડીએફ/,
  ];

  return patterns.some((pattern) => pattern.test(normalized));
}

// --------------------------------------------------
// GENERAL OVERVIEW INTENT
// --------------------------------------------------

function isOverviewQuestion(question: string): boolean {
  const normalized = normalizeText(question);

  const patterns = [
    "summarize all documents",
    "summary of all documents",
    "overview of all documents",
    "summarize my documents",
    "overview of my documents",
    "what are my documents about",
    "what do my documents contain",
    "tell me about all documents",
    "give me an overview",
    "document overview",
    "summarize everything",
    "सभी दस्तावेजों का सारांश",
    "सभी दस्तावेजों के बारे में बताओ",
    "मेरे सभी दस्तावेज",
    "सभी डॉक्यूमेंट का सारांश",
    "सभी फाइलों का सारांश",
    "બધા દસ્તાવેજોનો સારાંશ",
    "બધા દસ્તાવેજો વિશે જણાવો",
    "મારા બધા દસ્તાવેજો",
    "બધી ફાઇલોનો સારાંશ",
    "તમામ દસ્તાવેજોનો સારાંશ",
  ];

  return patterns.some((term) => normalized.includes(normalizeText(term)));
}

// --------------------------------------------------
// SEARCH TERM EXPANSION
// --------------------------------------------------

function getExpandedSearchTerms(question: string): string[] {
  const normalized = normalizeText(question);
  const terms = new Set<string>(tokenize(question));

  const addTerms = (values: string[]) => {
    values.forEach((value) => {
      tokenize(value).forEach((term) => terms.add(term));
    });
  };

  if (isResumeSkillsQuestion(question)) {
    addTerms([
      "resume",
      "curriculum",
      "vitae",
      "cv",
      "skills",
      "technical",
      "technical skills",
      "technology",
      "technologies",
      "tech stack",
      "programming",
      "programming languages",
      "frontend",
      "backend",
      "full stack",
      "frameworks",
      "libraries",
      "database",
      "tools",
      "software",
      "development",
      "developer",
      "react",
      "reactjs",
      "nextjs",
      "next.js",
      "javascript",
      "typescript",
      "node",
      "nodejs",
      "html",
      "css",
      "mongodb",
      "express",
      "api",
      "git",
      "github",
      "sql",
      "python",
      "java",
      "tailwind",
      "bootstrap",
      "redux",
      "firebase",
      "aws",
      "docker",
    ]);
  } else if (isResumeQuestion(question) && !isComparisonQuestion(question)) {
    addTerms([
      "resume",
      "curriculum",
      "vitae",
      "cv",
      "profile",
      "skills",
      "experience",
      "education",
      "projects",
      "employment",
      "technical",
      "frontend",
      "backend",
      "qualification",
    ]);
  }

  const expansions: Array<{
    patterns: RegExp[];
    terms: string[];
  }> = [
    {
      patterns: [
        /technical skills|ટેકનિકલ|સ્કિલ|કૌશલ્ય|तकनीकी|कौशल|प्रौद्योगिकी|टेक्नोलॉजी/,
      ],
      terms: [
        "technical",
        "skills",
        "technology",
        "technologies",
        "programming",
        "frontend",
        "backend",
        "database",
        "framework",
        "tools",
        "languages",
      ],
    },
    {
      patterns: [/experience|અનુભવ|अनुभव/],
      terms: [
        "experience",
        "work",
        "employment",
        "professional",
        "company",
        "role",
        "responsibilities",
        "projects",
        "years",
      ],
    },
    {
      patterns: [/education|qualification|શિક્ષણ|લાયકાત|शिक्षा|योग्यता/],
      terms: [
        "education",
        "qualification",
        "degree",
        "university",
        "college",
        "school",
        "academic",
        "graduation",
      ],
    },
    {
      patterns: [/project|પ્રોજેક્ટ|परियोजना|प्रोजेक्ट/],
      terms: [
        "project",
        "application",
        "system",
        "platform",
        "implementation",
        "features",
        "requirements",
      ],
    },
    {
      patterns: [/requirement|જરૂરિયાત|आवश्यकता/],
      terms: [
        "requirements",
        "features",
        "specifications",
        "functional",
        "technical",
        "deliverables",
        "scope",
      ],
    },
    {
      patterns: [/price|pricing|cost|amount|કિંમત|કુલ રકમ|कीमत|मूल्य|राशि/],
      terms: [
        "price",
        "pricing",
        "cost",
        "amount",
        "total",
        "subtotal",
        "tax",
        "payment",
        "currency",
      ],
    },
    {
      patterns: [/invoice|બિલ|ઇન્વોઇસ|चालान|बिल/],
      terms: [
        "invoice",
        "bill",
        "billing",
        "amount",
        "total",
        "tax",
        "date",
        "vendor",
        "customer",
        "payment",
      ],
    },
    {
      patterns: [/conclusion|findings|result|પરિણામ|નિષ્કર્ષ|निष्कर्ष|परिणाम/],
      terms: [
        "conclusion",
        "findings",
        "results",
        "summary",
        "outcome",
        "analysis",
      ],
    },
    {
      patterns: [/date|તારીખ|दिनांक|तारीख/],
      terms: [
        "date",
        "day",
        "month",
        "year",
        "period",
        "deadline",
        "created",
        "updated",
      ],
    },
    {
      patterns: [/author|લેખક|लेखक/],
      terms: [
        "author",
        "writer",
        "researcher",
        "prepared",
        "created",
        "published",
      ],
    },
  ];

  for (const expansion of expansions) {
    if (expansion.patterns.some((pattern) => pattern.test(normalized))) {
      addTerms(expansion.terms);
    }
  }

  if (
    /tentify|configurator|canopy|ટેન્ટિફાઇ|ટેન્ટિફાઈ|टेंटिफाई/.test(normalized)
  ) {
    addTerms([
      "tentify",
      "configurator",
      "canopy",
      "customization",
      "product",
      "editor",
      "preview",
      "shopify",
      "pricing",
      "requirements",
      "react",
      "typescript",
    ]);
  }

  return Array.from(terms);
}

// --------------------------------------------------
// STOP WORDS
// --------------------------------------------------

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "am",
  "be",
  "been",
  "being",
  "do",
  "does",
  "did",
  "has",
  "have",
  "had",
  "can",
  "could",
  "would",
  "should",
  "will",
  "shall",
  "may",
  "might",
  "must",
  "of",
  "for",
  "to",
  "in",
  "on",
  "at",
  "by",
  "with",
  "from",
  "and",
  "or",
  "but",
  "if",
  "then",
  "than",
  "that",
  "this",
  "these",
  "those",
  "it",
  "its",
  "i",
  "me",
  "my",
  "mine",
  "we",
  "our",
  "you",
  "your",
  "he",
  "she",
  "they",
  "them",
  "their",
  "what",
  "which",
  "who",
  "when",
  "where",
  "why",
  "how",
  "please",
  "tell",
  "show",
  "give",
  "explain",
  "describe",
  "about",
  "document",
  "documents",
  "file",
  "files",
  "uploaded",
]);

// --------------------------------------------------
// DEDUPLICATION
// --------------------------------------------------

function deduplicateChunks(chunks: StoredChunk[]): StoredChunk[] {
  const unique = new Map<string, StoredChunk>();

  for (const chunk of chunks) {
    const key = [
      String(chunk.documentId),
      chunk.pageNumber,
      chunk.chunkIndex,
    ].join("-");

    if (!unique.has(key)) {
      unique.set(key, chunk);
    }
  }

  return Array.from(unique.values());
}

// --------------------------------------------------
// DOCUMENT-INDEPENDENT SELECTION
// --------------------------------------------------

function selectRelevantDocuments(
  question: string,
  chunks: StoredChunk[],
): StoredChunk[] {
  console.log("Document-independent retrieval enabled.");
  console.log("Question:", question);
  console.log("Available chunks:", chunks.length);

  return chunks;
}

// --------------------------------------------------
// TECHNICAL SKILL SIGNALS
// --------------------------------------------------

const TECHNICAL_SKILL_TERMS = [
  "react",
  "reactjs",
  "next",
  "nextjs",
  "javascript",
  "typescript",
  "node",
  "nodejs",
  "express",
  "mongodb",
  "mysql",
  "postgresql",
  "sql",
  "html",
  "css",
  "tailwind",
  "bootstrap",
  "redux",
  "zustand",
  "python",
  "java",
  "c++",
  "git",
  "github",
  "api",
  "rest",
  "graphql",
  "firebase",
  "aws",
  "docker",
  "figma",
  "vite",
  "three",
  "threejs",
  "frontend",
  "backend",
  "full stack",
  "fullstack",
  "web development",
  "programming",
  "framework",
  "database",
  "developer",
];

// --------------------------------------------------
// CHUNK SCORING
// --------------------------------------------------

function scoreChunk(
  chunk: StoredChunk,
  searchTerms: string[],
  originalQuestion: string,
): number {
  const content = normalizeText(chunk.text);
  const filename = normalizeText(chunk.documentName);

  if (!content) return 0;

  const contentWords = new Set(tokenize(content));

  const primaryTerms = tokenize(originalQuestion).filter(
    (term) => !STOP_WORDS.has(term) && term.length > 1,
  );

  const expandedTerms = searchTerms.filter(
    (term) =>
      !STOP_WORDS.has(term) && term.length > 1 && !primaryTerms.includes(term),
  );

  let score = 0;
  let primaryMatches = 0;
  let expandedMatches = 0;

  for (const term of primaryTerms) {
    if (contentWords.has(term)) {
      score += 5;
      primaryMatches += 1;
    } else if (content.includes(term)) {
      score += 2;
      primaryMatches += 1;
    }

    if (filename.includes(term)) {
      score += 2;
    }
  }

  for (const term of expandedTerms) {
    if (contentWords.has(term)) {
      score += 1.5;
      expandedMatches += 1;
    } else if (content.includes(term)) {
      score += 0.5;
      expandedMatches += 1;
    }
  }

  if (primaryMatches >= 2) score += 3;
  if (primaryMatches >= 4) score += 3;

  const normalizedQuestion = normalizeText(originalQuestion);

  if (normalizedQuestion.length > 5 && content.includes(normalizedQuestion)) {
    score += 8;
  }

  // Resume preference applies only to resume-specific questions.
  // Do not bias cross-document comparison results toward the resume.
  if (
    isResumeQuestion(originalQuestion) &&
    !isComparisonQuestion(originalQuestion)
  ) {
    if (/resume|curriculum vitae|cv/.test(filename)) {
      score += 12;
    }
  }

  if (isResumeSkillsQuestion(originalQuestion)) {
    if (/resume|curriculum vitae|cv/.test(filename)) {
      score += 10;

      let skillMatches = 0;

      for (const skill of TECHNICAL_SKILL_TERMS) {
        if (content.includes(skill)) {
          skillMatches += 1;
        }
      }

      score += Math.min(skillMatches * 3, 30);
    }
  }

  if (expandedMatches >= 4) score += 2;

  return Number(score.toFixed(2));
}

// --------------------------------------------------
// NORMAL KEYWORD QUESTION RETRIEVAL
// --------------------------------------------------

function retrieveQuestionChunks(
  question: string,
  chunks: StoredChunk[],
): ScoredChunk[] {
  const selectedChunks = selectRelevantDocuments(question, chunks);
  const searchTerms = getExpandedSearchTerms(question);

  const scored = selectedChunks
    .map((chunk) => ({
      chunk,
      score: scoreChunk(chunk, searchTerms, question),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return [];

  if (isResumeSkillsQuestion(question)) {
    const resumeResults = scored.filter((item) =>
      /resume|curriculum vitae|cv/.test(normalizeText(item.chunk.documentName)),
    );

    console.log("Resume-specific matching chunks:", resumeResults.length);

    if (resumeResults.length > 0) {
      return resumeResults.slice(0, MAX_QUESTION_CHUNKS);
    }
  }

  const highestScore = scored[0].score;
  const minimumScore = Math.max(5, highestScore * 0.35);

  return scored
    .filter((item) => item.score >= minimumScore)
    .slice(0, MAX_QUESTION_CHUNKS);
}

// --------------------------------------------------
// HYBRID SEARCH — COSINE SIMILARITY
// --------------------------------------------------

function cosineSimilarity(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length === 0 || vectorA.length !== vectorB.length) {
    return 0;
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let index = 0; index < vectorA.length; index++) {
    const a = vectorA[index];
    const b = vectorB[index];

    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      return 0;
    }

    dotProduct += a * b;
    magnitudeA += a * a;
    magnitudeB += b * b;
  }

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
}

// --------------------------------------------------
// HYBRID SEARCH — RECIPROCAL RANK FUSION
// --------------------------------------------------

function retrieveHybridQuestionChunks(
  question: string,
  chunks: StoredChunk[],
  queryEmbedding: number[],
): ScoredChunk[] {
  console.log("Hybrid retrieval enabled.");

  let candidateChunks = selectRelevantDocuments(question, chunks);

  // Resume-only filtering applies exclusively to resume skills questions.
  // Comparisons search across all available documents.
  if (isResumeSkillsQuestion(question)) {
    const resumeChunks = candidateChunks.filter((chunk) =>
      /resume|curriculum vitae|cv/.test(normalizeText(chunk.documentName)),
    );

    if (resumeChunks.length > 0) {
      candidateChunks = resumeChunks;
    }
  }

  console.log(
    "Candidate document names:",
    Array.from(new Set(candidateChunks.map((chunk) => chunk.documentName))),
  );

  const searchTerms = getExpandedSearchTerms(question);

  // 1. Keyword ranking
  const keywordResults = candidateChunks
    .map((chunk) => ({
      chunk,
      score: scoreChunk(chunk, searchTerms, question),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_HYBRID_CANDIDATES);

  // 2. Semantic ranking
  const semanticResults = candidateChunks
    .filter(
      (chunk) =>
        Array.isArray(chunk.embedding) &&
        chunk.embedding.length === EMBEDDING_DIMENSIONS,
    )
    .map((chunk) => ({
      chunk,
      similarity: cosineSimilarity(queryEmbedding, chunk.embedding!),
    }))
    .filter(
      (item) =>
        Number.isFinite(item.similarity) &&
        item.similarity >= MIN_SEMANTIC_SIMILARITY,
    )
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, MAX_HYBRID_CANDIDATES);

  console.log("Keyword candidates:", keywordResults.length);
  console.log("Semantic candidates:", semanticResults.length);

  // 3. Reciprocal Rank Fusion
  const fusedResults = new Map<
    string,
    {
      chunk: StoredChunk;
      fusedScore: number;
      keywordScore: number;
      semanticSimilarity: number;
    }
  >();

  function getChunkKey(chunk: StoredChunk): string {
    return [String(chunk.documentId), chunk.pageNumber, chunk.chunkIndex].join(
      "-",
    );
  }

  keywordResults.forEach((item, index) => {
    const key = getChunkKey(item.chunk);

    fusedResults.set(key, {
      chunk: item.chunk,
      fusedScore: 1 / (RRF_K + index + 1),
      keywordScore: item.score,
      semanticSimilarity: 0,
    });
  });

  semanticResults.forEach((item, index) => {
    const key = getChunkKey(item.chunk);
    const semanticRankScore = 1 / (RRF_K + index + 1);

    const existing = fusedResults.get(key);

    if (existing) {
      existing.fusedScore += semanticRankScore;
      existing.semanticSimilarity = item.similarity;
    } else {
      fusedResults.set(key, {
        chunk: item.chunk,
        fusedScore: semanticRankScore,
        keywordScore: 0,
        semanticSimilarity: item.similarity,
      });
    }
  });

  // 4. Final ranking
  const ranked = Array.from(fusedResults.values())
    .sort((a, b) => b.fusedScore - a.fusedScore)
    .slice(0, MAX_QUESTION_CHUNKS)
    .map((item) => ({
      chunk: item.chunk,
      score: Number((item.fusedScore * 10000).toFixed(2)),
    }));

  console.log("Final hybrid results:", ranked.length);

  // Comparison diagnostics: inspect how many final sources
  // come from each document.
  if (isComparisonQuestion(question)) {
    const documentDistribution = new Map<string, number>();

    for (const item of ranked) {
      const name = item.chunk.documentName;

      documentDistribution.set(name, (documentDistribution.get(name) ?? 0) + 1);
    }

    console.log(
      "Comparison retrieval document distribution:",
      Object.fromEntries(documentDistribution),
    );
  }

  if (ranked.length > 0) {
    console.log(
      "Top hybrid result:",
      ranked[0].chunk.documentName,
      "Page:",
      ranked[0].chunk.pageNumber,
      "Rank score:",
      ranked[0].score,
    );
  }

  return ranked;
}

// --------------------------------------------------
// DOCUMENT-BY-DOCUMENT RETRIEVAL
// --------------------------------------------------

function retrieveDocumentCoverageChunks(
  question: string,
  chunks: StoredChunk[],
): StoredChunk[] {
  const groups = new Map<string, StoredChunk[]>();

  for (const chunk of chunks) {
    const key = String(chunk.documentId);

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key)!.push(chunk);
  }

  const searchTerms = getExpandedSearchTerms(question);
  const selected: StoredChunk[] = [];

  console.log("Document coverage retrieval enabled.");
  console.log("Documents to cover:", groups.size);

  for (const [documentId, documentChunks] of groups.entries()) {
    const chronological = [...documentChunks].sort((a, b) => {
      if (a.pageNumber !== b.pageNumber) {
        return a.pageNumber - b.pageNumber;
      }

      return a.chunkIndex - b.chunkIndex;
    });

    const scored = chronological
      .map((chunk) => ({
        chunk,
        score: scoreChunk(chunk, searchTerms, question),
      }))
      .sort((a, b) => b.score - a.score);

    const chosen = scored
      .slice(0, MAX_DOCUMENT_COVERAGE_CHUNKS_PER_DOCUMENT)
      .map((item) => item.chunk);

    if (chosen.length === 0 && chronological.length > 0) {
      chosen.push(chronological[0]);
    }

    const minimumPerDocument = Math.min(3, chronological.length);

    for (const chunk of chronological) {
      if (chosen.length >= minimumPerDocument) break;

      const alreadyIncluded = chosen.some(
        (item) =>
          String(item.documentId) === String(chunk.documentId) &&
          item.pageNumber === chunk.pageNumber &&
          item.chunkIndex === chunk.chunkIndex,
      );

      if (!alreadyIncluded) {
        chosen.push(chunk);
      }
    }

    chosen.sort((a, b) => {
      if (a.pageNumber !== b.pageNumber) {
        return a.pageNumber - b.pageNumber;
      }

      return a.chunkIndex - b.chunkIndex;
    });

    selected.push(...chosen);

    console.log(
      `Coverage: ${documentChunks[0]?.documentName ?? documentId} - ${chosen.length} chunks selected from ${documentChunks.length}`,
    );
  }

  console.log("Total document coverage chunks:", selected.length);

  return selected;
}

// --------------------------------------------------
// GENERAL OVERVIEW RETRIEVAL
// --------------------------------------------------

function retrieveOverviewChunks(chunks: StoredChunk[]): StoredChunk[] {
  const byDocument = new Map<string, StoredChunk[]>();

  for (const chunk of chunks) {
    const key = String(chunk.documentId);

    if (!byDocument.has(key)) {
      byDocument.set(key, []);
    }

    byDocument.get(key)!.push(chunk);
  }

  for (const list of byDocument.values()) {
    list.sort((a, b) => {
      if (a.pageNumber !== b.pageNumber) {
        return a.pageNumber - b.pageNumber;
      }

      return a.chunkIndex - b.chunkIndex;
    });
  }

  const documentLists = Array.from(byDocument.values());
  const selected: StoredChunk[] = [];

  let index = 0;

  while (selected.length < MAX_OVERVIEW_CHUNKS) {
    let added = false;

    for (const list of documentLists) {
      if (list[index]) {
        selected.push(list[index]);
        added = true;

        if (selected.length >= MAX_OVERVIEW_CHUNKS) break;
      }
    }

    if (!added) break;

    index += 1;
  }

  return selected;
}

// --------------------------------------------------
// SENSITIVE INFORMATION MASKING
// --------------------------------------------------

function maskSensitiveInformation(value: string): string {
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[EMAIL REDACTED]")
    .replace(/(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)/g, "[PHONE REDACTED]")
    .replace(
      /(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g,
      "[IDENTIFICATION NUMBER REDACTED]",
    )
    .replace(/(?<!\d)\d{13,19}(?!\d)/g, "[LONG NUMBER REDACTED]");
}

// --------------------------------------------------
// SOURCE FORMATTING
// --------------------------------------------------

function createSources(chunks: ScoredChunk[]): RetrievedSource[] {
  return chunks.map((item, index) => ({
    id: `source-${index + 1}`,
    documentId: String(item.chunk.documentId),
    documentName: item.chunk.documentName,
    pageNumber: item.chunk.pageNumber,
    chunkIndex: item.chunk.chunkIndex,
    text: maskSensitiveInformation(item.chunk.text),
    score: Number(item.score.toFixed(2)),
  }));
}

function createOverviewSources(chunks: StoredChunk[]): RetrievedSource[] {
  return chunks.map((chunk, index) => ({
    id: `source-${index + 1}`,
    documentId: String(chunk.documentId),
    documentName: chunk.documentName,
    pageNumber: chunk.pageNumber,
    chunkIndex: chunk.chunkIndex,
    text: maskSensitiveInformation(chunk.text),
    score: 0,
  }));
}

// --------------------------------------------------
// EVIDENCE FORMATTING
// --------------------------------------------------

function formatEvidence(sources: RetrievedSource[]): string {
  return sources
    .map(
      (source, index) => `
[${index + 1}]
Document: ${source.documentName}
Page: ${source.pageNumber}
Evidence:
${source.text}
`,
    )
    .join("\n");
}

// --------------------------------------------------
// RELIABILITY INDICATOR INSTRUCTIONS
// --------------------------------------------------

function buildReliabilityInstructions(language: string): string {
  return `
RELIABILITY INDICATORS — MANDATORY:

Organize the answer using these Markdown headings.
Keep the heading names EXACTLY as written in English so the application
can visually identify and style them, even when the answer itself is
in Gujarati or Hindi.

### Evidence-supported

- Put facts directly stated in the supplied document passages here.
- Every factual statement must have an immediate numeric citation.
- Use only the supplied source numbers, such as [1], [2], [3].
- Do not describe an unsupported statement as evidence-supported.

### AI interpretation

- Include this section ONLY when a useful interpretation or conclusion
  can reasonably be drawn from the supplied evidence.
- Clearly identify the content as an interpretation, not a directly
  stated fact.
- Explain briefly which evidence supports the interpretation.
- Include citations for the evidence used.
- Never present an assumption, guess, or outside knowledge as a fact.
- If no meaningful interpretation is needed, omit this section.

### Not found

- Include this section when the user asks for information that the
  supplied evidence does not establish.
- Clearly identify the specific missing information.
- Do not guess, estimate, or fill gaps using outside knowledge.
- If the question is fully answered by the evidence, omit this section.

LANGUAGE:
Write all explanatory text in ${language}.
Keep only the three reliability heading labels above in English.
Do not add confidence percentages, accuracy scores, or invented
reliability measurements.

CITATION RULES:
- Use exactly the numeric citation format [1], [2], [3].
- Put citations immediately after the statement they support.
- Only cite source numbers included in the supplied evidence.
- Never invent a citation number.
- Never cite a source that does not support the statement.
`;
}

// --------------------------------------------------
// NORMAL QUESTION PROMPT
// --------------------------------------------------

function buildQuestionPrompt(
  question: string,
  sources: RetrievedSource[],
): string {
  const language = getAnswerLanguage(question);
  const evidence = formatEvidence(sources);
  const comparison = isComparisonQuestion(question);

  const comparisonInstructions = comparison
    ? `
SPECIAL CROSS-DOCUMENT COMPARISON INSTRUCTIONS:

The user is comparing information across documents.
Analyze the assignment and resume separately.

You MUST distinguish these categories:

1. Direct overlap:
   Technologies explicitly mentioned in the assignment AND explicitly
   listed in the resume.

2. Assignment requirements:
   Technologies or tools that the assignment explicitly requires.
   Do not classify an optional technology as mandatory.

3. Assignment-permitted choices:
   Technologies or frameworks the assignment allows candidates to choose.
   If the resume lists one of these, classify it as a permitted-choice
   overlap, not a mandatory requirement.

4. Resume technologies not explicitly required:
   Technologies explicitly listed in the resume that the supplied
   assignment evidence does not explicitly require.
   Do not imply that these technologies are forbidden or incompatible.

IMPORTANT DISTINCTIONS:

- "Required" means explicitly required by the assignment.
- "Permitted" means the assignment allows it as an option.
- "Mentioned" does not automatically mean "required".
- Do not treat JavaScript and TypeScript as identical technologies.
- If the assignment mentions JavaScript but not TypeScript, do not
  classify TypeScript as a direct overlap.
- If React or Next.js is presented as an option, describe it as
  permitted, not mandatory.
- Do not infer that the candidate has used Playwright unless the
  resume explicitly establishes that experience.
- Do not infer that resume technologies were used in the assignment
  implementation.
- Do not confuse submission instructions, optional features, or
  implementation choices with mandatory technology requirements.
- Do not claim a technology is absent from the complete resume or
  assignment when only selected passages were retrieved.
- If evidence is insufficient, say "Not found in the supplied evidence".
- Every comparison claim must have appropriate numeric citations.
- Cite both documents when claiming an overlap.

PREFERRED OUTPUT FORMAT:

### Technology comparison

| Category | Technology | Assignment evidence | Resume evidence |
|---|---|---|---|

Use these classifications:
- Direct overlap
- Assignment requirement
- Assignment-permitted choice
- Resume technology not explicitly required
- Not found in supplied evidence

After the table, briefly explain the most important differences.
Do not force a technology into an overlap category without evidence.
`
    : "";

  return `
You are PramaanSearch, an evidence-based multilingual document intelligence assistant.

Answer the user's question using ONLY the supplied document evidence.

USER QUESTION:
${question}

RESPONSE LANGUAGE:
Answer in ${language}.
If the user asks in Gujarati, answer in natural Gujarati.
If the user asks in Hindi, answer in natural Hindi.
If the user asks in English, answer in English.

IMPORTANT MULTILINGUAL INSTRUCTION:
The question may be written in Gujarati or Hindi while the source documents
are written in English. Understand the meaning across languages.

DOCUMENT EVIDENCE:
${evidence}

STRICT RULES:

1. Use only facts supported by the supplied document evidence.
2. Never invent names, numbers, dates, qualifications, prices, or facts.
3. Do not use outside knowledge to fill missing information.
4. Use citations in the exact numeric format [1], [2], [3].
5. Never use citation formats such as [SOURCE 1].
6. Place each citation immediately after the factual statement it supports.
7. Only cite source numbers provided in the evidence.
8. If multiple sources support a statement, cite all relevant sources.
9. If the evidence is incomplete, explain what is and is not available.
10. If the answer is not present, identify it under Not found.
11. Never claim to have read a page not represented in the evidence.
12. Do not mention internal retrieval scores or implementation details.
13. Do not expose redacted information or attempt to reconstruct it.
14. Do not include unrelated information just because it appears in another source.
15. Keep the answer organized and useful.
16. When asked for technical skills, list only technologies explicitly present in the evidence.
17. Do not infer a technology from a job title or project description alone.
18. For resume skills questions, focus on the resume evidence supplied.
19. Do not add technologies merely because they are common in web development.
20. Do not label an inference as a directly supported fact.
21. Do not create an AI interpretation when the evidence does not justify one.
22. Do not claim information is absent from an entire document when only
    selected passages from that document were supplied. Say it was not found
    in the supplied evidence instead.

${comparisonInstructions}

${buildReliabilityInstructions(language)}

For lists, group related items under short headings.
For comparisons, use a table when evidence supports it.
For numerical questions, preserve exact values and units.

Return the answer directly. Do not repeat the question.
`;
}

// --------------------------------------------------
// DOCUMENT-BY-DOCUMENT PROMPT
// --------------------------------------------------

function buildDocumentCoveragePrompt(
  question: string,
  sources: RetrievedSource[],
): string {
  const language = getAnswerLanguage(question);

  const documentNames = Array.from(
    new Set(sources.map((source) => source.documentName)),
  );

  const documentChecklist = documentNames
    .map((name, index) => `${index + 1}. ${name}`)
    .join("\n");

  const evidence = formatEvidence(sources);

  return `
You are PramaanSearch, an evidence-based multilingual document intelligence assistant.

The user explicitly wants a separate answer for EVERY uploaded document.

USER QUESTION:
${question}

RESPONSE LANGUAGE:
${language}

DOCUMENT COVERAGE CHECKLIST:
You MUST create a separate section for every document in this list.
Do not skip any document.

${documentChecklist}

DOCUMENT EVIDENCE:
${evidence}

MANDATORY INSTRUCTIONS:

1. Create one clearly labeled section for EVERY document in the coverage checklist.
2. Use the exact document filename in each document heading.
3. Do not combine two documents into one section.
4. Do not silently omit a document, even if its evidence does not contain a direct answer.
5. Use only the evidence supplied for that document.
6. Do not use evidence from one document to make claims about another document.
7. For each document, explain its main subject and important information supported by its evidence.
8. If the user asks for requirements but a document is not a requirements document,
   explain what that document actually contains instead.
9. A resume should be described as a resume containing experience, skills,
   education, or projects only when those details appear in its evidence.
10. If a document's supplied evidence does not contain the requested information,
    identify that information under Not found.
11. Do not claim that information is absent from the complete document when only
    selected excerpts are supplied. Say it was not found in the supplied evidence.
12. If only excerpts are available, clearly state that the section is based on
    retrieved excerpts, not a complete review of every page.
13. Cite every factual claim using the exact numeric source format [1], [2], [3].
14. Only cite source numbers shown in the supplied evidence.
15. Put citations immediately after the supported statement.
16. Do not invent names, dates, figures, requirements, technologies, or conclusions.
17. Do not use outside knowledge.
18. Do not use filenames alone as evidence of document contents.
19. Do not present an interpretation as a directly supported fact.
20. Do not create an AI interpretation unless the evidence supports it.
21. Finish with a short overall summary of the collection.
22. Answer in ${language}.

${buildReliabilityInstructions(language)}

DOCUMENT SECTION FORMAT:

Start with:

### Evidence-supported

Then create a separate subsection for every filename using a level-four
Markdown heading, for example:

#### Exact document filename.pdf

Use concise bullet points and citations under each filename.

If useful interpretations exist, add a separate:

### AI interpretation

If requested information is missing from the supplied passages, add:

### Not found

Do not force all three sections to contain content. Omit a section when it
does not apply.

Return the answer directly. Do not repeat the question.
`;
}

// --------------------------------------------------
// GENERAL OVERVIEW PROMPT
// --------------------------------------------------

function buildOverviewPrompt(
  question: string,
  sources: RetrievedSource[],
): string {
  const language = getAnswerLanguage(question);
  const evidence = formatEvidence(sources);

  return `
You are PramaanSearch, a multilingual document intelligence assistant.

The user wants an overview of uploaded documents.

USER REQUEST:
${question}

RESPONSE LANGUAGE:
${language}

DOCUMENT EVIDENCE:
${evidence}

INSTRUCTIONS:

1. Summarize each distinct document separately.
2. Identify its subject and purpose from its actual supplied content.
3. Mention important topics, facts, skills, requirements, findings, or figures
   only when supported by the evidence.
4. Cite claims using the exact numeric format [1], [2], [3].
5. Never use [SOURCE 1] or any other citation format.
6. Only cite source numbers provided in the evidence.
7. Do not assume document contents from filenames alone.
8. Do not invent missing details.
9. If only some parts of a document are represented, say the overview is
   based on retrieved excerpts.
10. Mention when the available evidence is insufficient.
11. Use concise bullet points and clear document headings.
12. Answer in ${language}.
13. Do not mix evidence from different documents.
14. Do not present an inference as a directly stated fact.
15. Do not create an interpretation unless the evidence supports it.

${buildReliabilityInstructions(language)}

FORMAT:

Start with:

### Evidence-supported

Then summarize each document separately using its filename as a subsection
heading.

Add:

### AI interpretation

only when a useful interpretation can reasonably be drawn from the evidence.

Add:

### Not found

when the user requests information that cannot be established from the
supplied passages.

Finish with a short overall summary of the uploaded collection.

Return the answer directly. Do not repeat the question.
`;
}

// --------------------------------------------------
// GEMINI ERROR HANDLING
// --------------------------------------------------

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function isDailyQuotaError(error: unknown): boolean {
  const message = getErrorMessage(error).toLowerCase();

  return (
    message.includes("requests_per_day") ||
    message.includes("per day") ||
    message.includes("daily quota") ||
    (message.includes("quota exceeded") && message.includes("day"))
  );
}

function isTemporaryGeminiError(error: unknown): boolean {
  const message = getErrorMessage(error).toLowerCase();

  return (
    message.includes("408") ||
    message.includes("429") ||
    message.includes("500") ||
    message.includes("502") ||
    message.includes("503") ||
    message.includes("504") ||
    message.includes("temporarily unavailable") ||
    message.includes("internal error") ||
    message.includes("overloaded") ||
    message.includes("timeout") ||
    message.includes("rate limit") ||
    message.includes("resource exhausted")
  );
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// --------------------------------------------------
// GEMINI GENERATION
// --------------------------------------------------

async function generateWithModel(
  prompt: string,
  model: ModelConfig,
): Promise<string> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_GEMINI_RETRIES; attempt += 1) {
    try {
      console.log(`Generating response using ${model.displayName}`);

      const response = await ai.models.generateContent({
        model: model.id,
        contents: prompt,
        config: {
          temperature: 0.2,
          maxOutputTokens: 6000,
        },
      });

      const answer = response.text?.trim();

      if (!answer) {
        throw new Error(`${model.displayName} returned an empty response.`);
      }

      console.log(`Successfully generated response using ${model.displayName}`);

      return answer;
    } catch (error) {
      lastError = error;

      console.error(
        `${model.displayName} attempt ${attempt + 1} failed:`,
        getErrorMessage(error),
      );

      if (isDailyQuotaError(error)) break;

      if (!isTemporaryGeminiError(error) || attempt === MAX_GEMINI_RETRIES) {
        break;
      }

      const delay = 2500 * Math.pow(2, attempt);

      console.log(`Retrying in ${delay}ms.`);
      await wait(delay);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(getErrorMessage(lastError));
}

async function generateAnswer(
  prompt: string,
): Promise<{ answer: string; model: string }> {
  try {
    const answer = await generateWithModel(prompt, {
      id: MODEL_ID,
      displayName: MODEL_DISPLAY_NAME,
    });

    return { answer, model: MODEL_DISPLAY_NAME };
  } catch (primaryError) {
    console.warn(
      `${MODEL_DISPLAY_NAME} failed. Trying fallback model.`,
      getErrorMessage(primaryError),
    );

    try {
      const answer = await generateWithModel(prompt, {
        id: FALLBACK_MODEL_ID,
        displayName: FALLBACK_MODEL_DISPLAY_NAME,
      });

      return { answer, model: FALLBACK_MODEL_DISPLAY_NAME };
    } catch (fallbackError) {
      console.error(
        "Both Gemini models failed.",
        getErrorMessage(fallbackError),
      );

      throw new Error(
        `AI generation failed. Primary model: ${getErrorMessage(primaryError)}. Fallback model: ${getErrorMessage(fallbackError)}`,
      );
    }
  }
}

// --------------------------------------------------
// NO EVIDENCE RESPONSE
// --------------------------------------------------

function buildNoEvidenceAnswer(question: string): string {
  const language = getAnswerLanguage(question);

  if (language === "Gujarati") {
    return `### Not found

અપલોડ કરેલા દસ્તાવેજોમાંથી મળેલા પુરાવામાં તમારા પ્રશ્નનો જવાબ આપવા માટે પૂરતી સંબંધિત માહિતી મળી નથી.

કૃપા કરીને પ્રશ્નને થોડો અલગ રીતે પૂછો અથવા સંબંધિત દસ્તાવેજ અપલોડ કરો.`;
  }

  if (language === "Hindi") {
    return `### Not found

अपलोड किए गए दस्तावेज़ों से प्राप्त साक्ष्यों में आपके प्रश्न का उत्तर देने के लिए पर्याप्त संबंधित जानकारी नहीं मिली।

कृपया प्रश्न को दूसरे तरीके से पूछें या संबंधित दस्तावेज़ अपलोड करें।`;
  }

  return `### Not found

The retrieved evidence from your uploaded documents does not contain enough relevant information to answer this question.

Try rephrasing your question or uploading the relevant document.`;
}

// --------------------------------------------------
// POST HANDLER
// --------------------------------------------------

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const question =
      typeof body.question === "string" ? body.question.trim() : "";

    if (!question) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a question.",
        },
        { status: 400 },
      );
    }

    if (question.length > 5000) {
      return NextResponse.json(
        {
          success: false,
          error: "Question is too long. Maximum length is 5000 characters.",
        },
        { status: 400 },
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "GEMINI_API_KEY is missing from environment variables.",
        },
        { status: 500 },
      );
    }

    console.log("----------------------------------------");
    console.log("PramaanSearch question:", question);
    console.log("Normalized question:", normalizeText(question));
    console.log("Detected language:", getAnswerLanguage(question));
    console.log("Resume question:", isResumeQuestion(question));
    console.log("Skills question:", isSkillsQuestion(question));
    console.log("Comparison question:", isComparisonQuestion(question));
    console.log("Resume skills question:", isResumeSkillsQuestion(question));
    console.log(
      "Document coverage question:",
      isDocumentCoverageQuestion(question),
    );
    console.log("----------------------------------------");

    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";
    const db = client.db(databaseName);

    const rawChunks = await db
      .collection<StoredChunk>("chunks")
      .find({})
      .limit(MAX_DATABASE_CHUNKS)
      .toArray();

    console.log("Chunks retrieved from MongoDB:", rawChunks.length);

    if (rawChunks.length === 0) {
      return NextResponse.json({
        success: true,
        question,
        answer:
          "### Not found\n\nYou haven't uploaded any documents yet. Upload a PDF first, then ask your question.",
        sources: [],
        sourceCount: 0,
        retrievalStatus: "no_documents",
        searchQuery: question,
        searchIntent: "document_search",
        model: null,
      });
    }

    const uniqueChunks = deduplicateChunks(rawChunks);

    console.log("Unique chunks:", uniqueChunks.length);

    const documentNames = Array.from(
      new Set(uniqueChunks.map((chunk) => chunk.documentName)),
    );

    console.log("Documents available:", documentNames);

    // ----------------------------------------------
    // DOCUMENT-BY-DOCUMENT COVERAGE REQUEST
    // ----------------------------------------------

    if (isDocumentCoverageQuestion(question)) {
      console.log("Document coverage request detected.");

      const coverageChunks = retrieveDocumentCoverageChunks(
        question,
        uniqueChunks,
      );

      const sources = createOverviewSources(coverageChunks);

      if (sources.length === 0) {
        return NextResponse.json({
          success: true,
          question,
          answer: buildNoEvidenceAnswer(question),
          sources: [],
          sourceCount: 0,
          retrievalStatus: "no_matching_evidence",
          searchQuery: question,
          searchIntent: "document_coverage",
          model: null,
        });
      }

      const coveredDocuments = Array.from(
        new Set(sources.map((source) => source.documentName)),
      );

      console.log("Documents covered:", coveredDocuments);
      console.log("Evidence sources:", sources.length);

      const prompt = buildDocumentCoveragePrompt(question, sources);
      const result = await generateAnswer(prompt);

      return NextResponse.json({
        success: true,
        question,
        answer: result.answer,
        sources,
        sourceCount: sources.length,
        retrievalStatus: "coverage_generated",
        searchQuery: question,
        searchIntent: "document_coverage",
        model: result.model,
      });
    }

    // ----------------------------------------------
    // GENERAL OVERVIEW REQUEST
    // ----------------------------------------------

    if (isOverviewQuestion(question)) {
      console.log("Overview request detected.");

      const overviewChunks = retrieveOverviewChunks(uniqueChunks);
      const sources = createOverviewSources(overviewChunks);

      if (sources.length === 0) {
        return NextResponse.json({
          success: true,
          question,
          answer: buildNoEvidenceAnswer(question),
          sources: [],
          sourceCount: 0,
          retrievalStatus: "no_matching_evidence",
          searchQuery: question,
          searchIntent: "document_overview",
          model: null,
        });
      }

      const prompt = buildOverviewPrompt(question, sources);
      const result = await generateAnswer(prompt);

      return NextResponse.json({
        success: true,
        question,
        answer: result.answer,
        sources,
        sourceCount: sources.length,
        retrievalStatus: "overview_generated",
        searchQuery: question,
        searchIntent: "document_overview",
        model: result.model,
      });
    }

    // ----------------------------------------------
    // NORMAL QUESTION RETRIEVAL — HYBRID SEARCH
    // ----------------------------------------------

    const searchTerms = getExpandedSearchTerms(question);
    const searchQuery = searchTerms.join(" ");

    console.log("Expanded search terms:", searchQuery);

    const hasStoredEmbeddings = uniqueChunks.some(
      (chunk) =>
        Array.isArray(chunk.embedding) &&
        chunk.embedding.length === EMBEDDING_DIMENSIONS,
    );

    let queryEmbedding: number[] | null = null;

    if (hasStoredEmbeddings) {
      try {
        console.log("Generating semantic query embedding...");

        queryEmbedding = await generateQueryEmbedding(question);

        if (
          queryEmbedding.length !== EMBEDDING_DIMENSIONS ||
          queryEmbedding.some((value) => !Number.isFinite(value))
        ) {
          throw new Error("Invalid query embedding dimensions or values.");
        }

        console.log(
          "Query embedding generated:",
          queryEmbedding.length,
          "dimensions",
        );
      } catch (embeddingError) {
        console.warn(
          "Semantic search unavailable. Falling back to keyword search:",
          getErrorMessage(embeddingError),
        );

        queryEmbedding = null;
      }
    } else {
      console.log("No stored embeddings available. Using keyword search.");
    }

    const retrievedChunks = queryEmbedding
      ? retrieveHybridQuestionChunks(question, uniqueChunks, queryEmbedding)
      : retrieveQuestionChunks(question, uniqueChunks);

    console.log("Retrieved relevant chunks:", retrievedChunks.length);

    // ----------------------------------------------
    // NO MATCHING EVIDENCE
    // ----------------------------------------------

    if (retrievedChunks.length === 0) {
      console.warn("No matching evidence found.");

      return NextResponse.json({
        success: true,
        question,
        answer: buildNoEvidenceAnswer(question),
        sources: [],
        sourceCount: 0,
        retrievalStatus: "no_matching_evidence",
        searchQuery,
        searchIntent: isComparisonQuestion(question)
          ? "comparison"
          : isResumeSkillsQuestion(question)
            ? "resume_skills"
            : "document_search",
        model: null,
      });
    }

    // ----------------------------------------------
    // GENERATE ANSWER FROM EVIDENCE
    // ----------------------------------------------

    const sources = createSources(retrievedChunks);
    const prompt = buildQuestionPrompt(question, sources);

    const result = await generateAnswer(prompt);

    console.log("Answer generated successfully.");

    return NextResponse.json({
      success: true,
      question,
      answer: result.answer,
      sources,
      sourceCount: sources.length,
      retrievalStatus: "matches_found",
      searchQuery,
      searchIntent: isComparisonQuestion(question)
        ? "comparison"
        : isResumeSkillsQuestion(question)
          ? "resume_skills"
          : "document_search",
      model: result.model,
    });
  } catch (error) {
    const message = getErrorMessage(error);

    console.error("PramaanSearch ask API error:", message);

    if (isDailyQuotaError(error)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The available Gemini daily API quota has been exhausted. Please try again after the quota resets.",
          errorType: "daily_quota_exceeded",
        },
        { status: 429 },
      );
    }

    if (isTemporaryGeminiError(error)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The AI service is temporarily unavailable. Please try again shortly.",
          errorType: "temporary_ai_error",
          message,
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Unable to process your question right now.",
        message,
      },
      { status: 500 },
    );
  }
}
