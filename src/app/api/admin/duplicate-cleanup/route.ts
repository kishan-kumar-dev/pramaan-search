import { NextResponse } from "next/server";
import { ObjectId, type ClientSession } from "mongodb";

import clientPromise from "../../../../lib/mongodb";

// --------------------------------------------------
// FIXED TARGETS — VERIFIED FROM DUPLICATE AUDIT
// --------------------------------------------------

const KEEP_DOCUMENT_ID = "6b2d0334caeb64de8405b720";
const DELETE_DOCUMENT_ID = "6b2cfc198985a9f7c14994af";

const EXPECTED_CHUNK_COUNT = 9;
const CONFIRMATION_PHRASE = "DELETE_OLDER_DUPLICATE_RESUME";

const GRIDFS_BUCKET_NAME = "pdfFiles";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function normalizeText(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

// --------------------------------------------------
// POST: CONTROLLED DUPLICATE CLEANUP
// --------------------------------------------------

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { success: false, error: "Not found." },
      { status: 404 },
    );
  }

  let session: ClientSession | undefined;

  try {
    const body = await request.json();

    if (body.confirmation !== CONFIRMATION_PHRASE) {
      return NextResponse.json(
        {
          success: false,
          error: "Explicit cleanup confirmation is required.",
        },
        { status: 400 },
      );
    }

    const client = await clientPromise;
    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";
    const database = client.db(databaseName);

    const keepId = new ObjectId(KEEP_DOCUMENT_ID);
    const deleteId = new ObjectId(DELETE_DOCUMENT_ID);

    const documentsCollection = database.collection("documents");
    const chunksCollection = database.collection("chunks");

    // ----------------------------------------------
    // 1. VERIFY BOTH DOCUMENTS EXIST
    // ----------------------------------------------

    const keepDocument = await documentsCollection.findOne({
      _id: keepId,
    });

    const deleteDocument = await documentsCollection.findOne({
      _id: deleteId,
    });

    if (!keepDocument || !deleteDocument) {
      return NextResponse.json(
        {
          success: false,
          error:
            "One or both target documents could not be found. Nothing was deleted.",
        },
        { status: 404 },
      );
    }

    // ----------------------------------------------
    // 2. VERIFY IDENTICAL EXTRACTED CONTENT
    // ----------------------------------------------

    if (
      typeof keepDocument.extractedText !== "string" ||
      typeof deleteDocument.extractedText !== "string" ||
      normalizeText(keepDocument.extractedText) !==
        normalizeText(deleteDocument.extractedText)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The documents do not have identical extracted text. Nothing was deleted.",
        },
        { status: 409 },
      );
    }

    // ----------------------------------------------
    // 3. VERIFY THE NEWER DOCUMENT IS RETAINED
    // ----------------------------------------------

    const keepDate = new Date(keepDocument.createdAt).getTime();
    const deleteDate = new Date(deleteDocument.createdAt).getTime();

    if (
      !Number.isFinite(keepDate) ||
      !Number.isFinite(deleteDate) ||
      keepDate <= deleteDate
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The designated keep document is not demonstrably newer. Nothing was deleted.",
        },
        { status: 409 },
      );
    }

    // ----------------------------------------------
    // 4. VERIFY OLDER DOCUMENT'S GRIDFS LINK
    // ----------------------------------------------

    if (
      deleteDocument.storageType !== "gridfs" ||
      !(deleteDocument.gridFsFileId instanceof ObjectId)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The older document does not have the expected GridFS reference. Nothing was deleted.",
        },
        { status: 409 },
      );
    }

    const gridFsFileId = deleteDocument.gridFsFileId;

    const gridFsFilesCollection = database.collection(
      `${GRIDFS_BUCKET_NAME}.files`,
    );

    const gridFsChunksCollection = database.collection(
      `${GRIDFS_BUCKET_NAME}.chunks`,
    );

    const gridFsFile = await gridFsFilesCollection.findOne({
      _id: gridFsFileId,
    });

    if (!gridFsFile || gridFsFile.metadata?.documentId !== DELETE_DOCUMENT_ID) {
      return NextResponse.json(
        {
          success: false,
          error: "GridFS ownership verification failed. Nothing was deleted.",
        },
        { status: 409 },
      );
    }

    // ----------------------------------------------
    // 5. VERIFY EXACT CHUNK COUNT
    // ----------------------------------------------

    const actualChunkCount = await chunksCollection.countDocuments({
      documentId: deleteId,
    });

    if (
      actualChunkCount !== EXPECTED_CHUNK_COUNT ||
      deleteDocument.chunkCount !== EXPECTED_CHUNK_COUNT
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "The older document's chunk count differs from the audit. Nothing was deleted.",
          expectedChunks: EXPECTED_CHUNK_COUNT,
          actualChunks: actualChunkCount,
          recordedChunks: deleteDocument.chunkCount,
        },
        { status: 409 },
      );
    }

    // ----------------------------------------------
    // 6. TRANSACTIONAL CLEANUP
    // ----------------------------------------------

    session = client.startSession();

    let deletedChunkCount = 0;
    let deletedGridFsChunkCount = 0;

    await session.withTransaction(async () => {
      // Delete only the binary chunks belonging to the
      // verified older document's GridFS file.
      const gridFsChunkResult = await gridFsChunksCollection.deleteMany(
        { files_id: gridFsFileId },
        { session },
      );

      deletedGridFsChunkCount = gridFsChunkResult.deletedCount;

      // Delete the associated GridFS file metadata.
      const gridFsFileResult = await gridFsFilesCollection.deleteOne(
        { _id: gridFsFileId },
        { session },
      );

      if (gridFsFileResult.deletedCount !== 1) {
        throw new Error("Could not remove the verified GridFS file record.");
      }

      // Delete searchable chunks.
      const chunksResult = await chunksCollection.deleteMany(
        { documentId: deleteId },
        { session },
      );

      deletedChunkCount = chunksResult.deletedCount;

      if (deletedChunkCount !== EXPECTED_CHUNK_COUNT) {
        throw new Error(
          "The expected number of document chunks was not deleted.",
        );
      }

      // Finally, delete the older document record.
      const documentResult = await documentsCollection.deleteOne(
        { _id: deleteId },
        { session },
      );

      if (documentResult.deletedCount !== 1) {
        throw new Error("Could not remove the older document record.");
      }
    });

    return NextResponse.json({
      success: true,
      message: "The verified older duplicate resume was removed.",

      retainedDocument: {
        id: KEEP_DOCUMENT_ID,
        name: keepDocument.name,
      },

      deletedDocument: {
        id: DELETE_DOCUMENT_ID,
        name: deleteDocument.name,
      },

      deletedRecords: {
        documentRecords: 1,
        searchableChunks: deletedChunkCount,
        gridFsFileRecords: 1,
        gridFsBinaryChunks: deletedGridFsChunkCount,
      },

      transactionCommitted: true,
    });
  } catch (error) {
    console.error("Duplicate cleanup error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          "Duplicate cleanup failed. Check the server logs and database state before retrying.",
        details: error instanceof Error ? error.message : "Unknown error.",
      },
      { status: 500 },
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
