import { GoogleGenAI } from "@google/genai";

const MODEL_ID = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;
const BATCH_SIZE = 16;

type EmbeddingTask = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

let ai: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing.");
  }

  if (!ai) {
    ai = new GoogleGenAI({ apiKey });
  }

  return ai;
}

export type GeneratedEmbedding = {
  text: string;
  values: number[];
};

export async function generateEmbeddings(
  texts: string[],
  taskType: EmbeddingTask = "RETRIEVAL_DOCUMENT",
): Promise<GeneratedEmbedding[]> {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const normalizedTexts = texts.map((text) => text.trim());

  if (normalizedTexts.some((text) => text.length === 0)) {
    throw new Error("Embedding input cannot contain empty text.");
  }

  const client = getAI();
  const results: GeneratedEmbedding[] = [];

  // Process inputs in small batches.
  for (let start = 0; start < normalizedTexts.length; start += BATCH_SIZE) {
    const batch = normalizedTexts.slice(start, start + BATCH_SIZE);

    const response = await client.models.embedContent({
      model: MODEL_ID,
      contents: batch,
      config: {
        taskType,
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });

    const embeddings = response.embeddings;

    if (!embeddings || embeddings.length !== batch.length) {
      throw new Error(
        "Embedding API returned an unexpected number of embeddings.",
      );
    }

    for (let index = 0; index < batch.length; index++) {
      const values = embeddings[index]?.values;

      if (
        !values ||
        values.length !== EMBEDDING_DIMENSIONS ||
        values.some((value) => !Number.isFinite(value))
      ) {
        throw new Error(
          `Invalid embedding returned for input ${start + index + 1}.`,
        );
      }

      results.push({
        text: batch[index],
        values,
      });
    }
  }

  return results;
}

export async function generateQueryEmbedding(
  question: string,
): Promise<number[]> {
  const text = question.trim();

  if (!text) {
    throw new Error("Search question cannot be empty.");
  }

  const results = await generateEmbeddings([text], "RETRIEVAL_QUERY");

  return results[0].values;
}
