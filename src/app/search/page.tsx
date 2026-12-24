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
    setMessage("");
    setError("");
    setHasSearched(false);
  }

  return (
    <main className="min-h-screen bg-[#080b16] text-white">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <header className="mb-12 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold tracking-tight">
            <span className="text-violet-400">Pramaan</span>Search
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5"
          >
            Dashboard
          </Link>
        </header>

        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-xs font-medium tracking-wide text-violet-300">
            DOCUMENT INTELLIGENCE
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Find answers in your
            <span className="block bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              documents.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
            Search across your uploaded PDFs and discover the exact passages
            that contain relevant information.
          </p>

          <form onSubmit={handleSearch} className="mt-10">
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#111629] p-3 shadow-2xl shadow-violet-950/20 sm:flex-row">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ask or search your documents..."
                maxLength={300}
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-gray-500"
              />

              <button
                type="submit"
                disabled={isLoading}
                className="rounded-xl bg-violet-600 px-7 py-3 text-sm font-semibold transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? "Searching..." : "Search documents"}
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-gray-500">
            <span>Try:</span>
            {["React", "Node.js", "tent configurator"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setQuery(item)}
                className="rounded-full border border-white/10 px-3 py-1.5 transition hover:border-violet-400/50 hover:text-violet-300"
              >
                {item}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-left text-sm text-red-300">
              {error}
            </div>
          )}
        </section>

        {hasSearched && (
          <section className="mt-14">
            <div className="mb-6 flex flex-col justify-between gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-violet-400">
                  Search evidence
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  Results for &quot;{searchedQuery}&quot;
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Searched {totalChunks} document chunks · {results.length}{" "}
                  matching passages
                </p>
              </div>

              <button
                type="button"
                onClick={clearSearch}
                className="self-start text-sm text-gray-400 transition hover:text-white sm:self-auto"
              >
                Clear search
              </button>
            </div>

            {results.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#111629] px-6 py-14 text-center">
                <div className="text-3xl">⌕</div>
                <h3 className="mt-4 text-lg font-semibold">
                  No matching evidence found
                </h3>
                <p className="mt-2 text-sm text-gray-400">
                  {message ||
                    "Try different keywords or upload another document."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {results.map((result, index) => (
                  <article
                    key={`${result.documentId}-${result.pageNumber}-${result.chunkIndex}`}
                    className="rounded-2xl border border-white/10 bg-[#111629] p-5 transition hover:border-violet-400/30 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-violet-400/10 px-3 py-1.5 text-xs font-medium text-violet-300">
                          Result {index + 1}
                        </span>

                        <span className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-gray-400">
                          Page {result.pageNumber}
                        </span>

                        <span className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-gray-400">
                          Chunk {result.chunkIndex}
                        </span>
                      </div>

                      <span className="text-xs text-gray-500">
                        Score: {result.score}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-2">
                      <span className="text-sm">📄</span>
                      <h3 className="break-all text-sm font-semibold text-gray-200">
                        {result.documentName}
                      </h3>
                    </div>

                    <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-400">
                      {result.text}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                      <span className="mr-1 text-xs text-gray-500">
                        Matched terms:
                      </span>

                      {result.matchedTerms.map((term) => (
                        <span
                          key={term}
                          className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300"
                        >
                          {term}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {!hasSearched && !isLoading && (
          <section className="mt-16 grid gap-4 sm:grid-cols-3">
            {[
              {
                title: "Search documents",
                description:
                  "Find matching passages across your uploaded PDFs.",
                icon: "⌕",
              },
              {
                title: "Discover evidence",
                description:
                  "See the source document and page for every result.",
                icon: "◎",
              },
              {
                title: "Verify information",
                description:
                  "Inspect the original extracted passage before trusting an answer.",
                icon: "✓",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-[#111629] p-5"
              >
                <div className="text-2xl text-violet-400">{feature.icon}</div>
                <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </section>
        )}

        <footer className="mt-20 border-t border-white/10 py-7 text-center text-xs text-gray-600">
          PramaanSearch · Search Smarter. Discover Truth.
        </footer>
      </div>
    </main>
  );
}
