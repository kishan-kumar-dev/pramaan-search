import { NextResponse } from "next/server";

import clientPromise from "../../../../lib/mongodb";
import { generateEmbeddings } from "../../../../lib/embeddings";

const BATCH_SIZE = 10;
const EMBEDDING_MODEL = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;

export async function POST() {
  try {
    // This maintenance endpoint must never run in production.
    if (process.env.NODE_ENV !== "development") {
      return NextResponse.json(
        {
          success: false,
          error: "Backfill is available only in development mode.",
        },
        { status: 403 },
      );
    }

    // Connect to MongoDB.
    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";
    const database = client.db(databaseName);

    const chunksCollection = database.collection("chunks");

    // Find only chunks that do not have an embedding.
    const missingFilter = {
      $or: [{ embedding: { $exists: false } }, { embedding: null }],
    };

    const remainingBefore =
      await chunksCollection.countDocuments(missingFilter);

    if (remainingBefore === 0) {
      return NextResponse.json({
        success: true,
        complete: true,
        processed: 0,
        remaining: 0,
        message: "All document chunks already have embeddings.",
      });
    }

    // Retrieve a small batch of existing chunks.
    const chunks = await chunksCollection
      .find(missingFilter, {
        projection: {
          text: 1,
          documentName: 1,
          pageNumber: 1,
          chunkIndex: 1,
        },
      })
      .sort({ createdAt: 1, _id: 1 })
      .limit(BATCH_SIZE)
      .toArray();

    if (chunks.length === 0) {
      return NextResponse.json({
        success: true,
        complete: true,
        processed: 0,
        remaining: 0,
        message: "No chunks need backfilling.",
      });
    }

    // Generate embeddings for this batch.
    const generated = await generateEmbeddings(
      chunks.map((chunk) => chunk.text),
      "RETRIEVAL_DOCUMENT",
    );

    if (generated.length !== chunks.length) {
      throw new Error(
        "Generated embedding count does not match the chunk count.",
      );
    }

    let processed = 0;

    // Save each embedding to its existing MongoDB chunk.
    for (let index = 0; index < chunks.length; index++) {
      const chunk = chunks[index];
      const embedding = generated[index].values;

      const result = await chunksCollection.updateOne(
        {
          _id: chunk._id,
          $or: [{ embedding: { $exists: false } }, { embedding: null }],
        },
        {
          $set: {
            embedding,
            embeddingModel: EMBEDDING_MODEL,
            embeddingDimensions: EMBEDDING_DIMENSIONS,
            embeddingUpdatedAt: new Date(),
          },
        },
      );

      if (result.modifiedCount === 1) {
        processed++;
      }
    }

    const remaining = await chunksCollection.countDocuments(missingFilter);

    return NextResponse.json({
      success: true,
      complete: remaining === 0,
      processed,
      batchSize: chunks.length,
      remaining,
      model: EMBEDDING_MODEL,
      dimensions: EMBEDDING_DIMENSIONS,
      message:
        remaining === 0
          ? "All document chunks now have embeddings."
          : `${processed} chunks processed. ${remaining} chunks remain.`,
    });
  } catch (error) {
    console.error("Embedding backfill failed:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Embedding backfill failed.",
      },
      { status: 500 },
    );
  }
}
