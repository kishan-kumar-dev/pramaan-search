import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb";

type StoredChunk = {
  _id: unknown;
  documentId: unknown;
  documentName: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  characterCount: number;
  createdAt?: Date;
};

type SearchResult = {
  id: string;
  documentId: string;
  documentName: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  characterCount: number;
  matchedTerms: string[];
  score: number;
};

function normalizeText(value: string): string {
  return value.normalize("NFC").toLocaleLowerCase().trim();
}

function tokenize(value: string): string[] {
  return normalizeText(value).match(/[\p{L}\p{N}]+/gu) || [];
}

export async function GET(request: Request) {
  // IMPORTANT:
  // Keep request.url outside the try/catch.
  // Next.js uses this access to detect request-time rendering.
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();

  // Validate the search query.
  if (!query) {
    return NextResponse.json(
      {
        success: false,
        message: "Please enter a search query.",
        results: [],
      },
      { status: 400 },
    );
  }

  if (query.length > 300) {
    return NextResponse.json(
      {
        success: false,
        message: "Search query cannot exceed 300 characters.",
        results: [],
      },
      { status: 400 },
    );
  }

  const queryTerms = [...new Set(tokenize(query))];

  if (queryTerms.length === 0) {
    return NextResponse.json({
      success: true,
      query,
      searchType: "keyword",
      totalChunksSearched: 0,
      resultCount: 0,
      message: "No searchable words were found in your query.",
      results: [],
    });
  }

  try {
    // Connect to MongoDB.
    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";

    const database = client.db(databaseName);

    // Retrieve stored document chunks.
    const chunks = await database
      .collection<StoredChunk>("chunks")
      .find({})
      .limit(5000)
      .toArray();

    // Calculate relevance scores.
    const results: SearchResult[] = chunks
      .map((chunk) => {
        const normalizedChunk = normalizeText(chunk.text);
        const chunkTerms = tokenize(chunk.text);

        const termCounts = new Map<string, number>();

        for (const term of chunkTerms) {
          termCounts.set(term, (termCounts.get(term) || 0) + 1);
        }

        const matchedTerms = queryTerms.filter((term) => termCounts.has(term));

        const totalOccurrences = matchedTerms.reduce(
          (total, term) => total + (termCounts.get(term) || 0),
          0,
        );

        const coverage = matchedTerms.length / queryTerms.length;

        const normalizedQuery = normalizeText(query);

        const phraseMatch =
          normalizedQuery.length > 0 &&
          normalizedChunk.includes(normalizedQuery);

        const score =
          coverage * 10 +
          Math.min(totalOccurrences, 10) * 0.5 +
          (phraseMatch ? 5 : 0);

        return {
          id: String(chunk._id),
          documentId: String(chunk.documentId),
          documentName: chunk.documentName,
          pageNumber: chunk.pageNumber,
          chunkIndex: chunk.chunkIndex,
          text: chunk.text,
          characterCount: chunk.characterCount,
          matchedTerms,
          score: Number(score.toFixed(2)),
        };
      })
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    return NextResponse.json({
      success: true,
      query,
      searchType: "keyword",
      totalChunksSearched: chunks.length,
      resultCount: results.length,
      message:
        results.length > 0
          ? `Found ${results.length} matching passages.`
          : "No matching passages found in your uploaded documents.",
      results,
    });
  } catch (error) {
    console.error("Document search error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An error occurred while searching documents.",
        results: [],
      },
      { status: 500 },
    );
  }
}
