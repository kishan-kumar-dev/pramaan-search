import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";

import clientPromise from "../../../../lib/mongodb";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type AuditDocument = {
  _id: ObjectId;
  name?: string;
  fileSize?: number;
  pageCount?: number;
  characterCount?: number;
  chunkCount?: number;
  createdAt?: Date | string;
  storageType?: string;
  gridFsFileId?: ObjectId | string;
  fileHash?: string;
  contentHash?: string;
  extractedText?: string;
};

type AuditEntry = {
  id: string;
  name: string;
  fileSize: number | null;
  pageCount: number | null;
  chunkCount: number;
  createdAt: Date | string | null;
  storageType: string;
  gridFsFileId: string | null;
  fileHash: string | null;
  contentHash: string | null;
};

// --------------------------------------------------
// HASH HELPERS
// --------------------------------------------------

function normalizeText(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function hashText(text: string): string {
  return createHash("sha256").update(normalizeText(text)).digest("hex");
}

// --------------------------------------------------
// GET: READ-ONLY DUPLICATE AUDIT
// --------------------------------------------------

export async function GET() {
  // Never expose this diagnostic endpoint on the public deployment.
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { success: false, error: "Not found." },
      { status: 404 },
    );
  }

  try {
    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";
    const database = client.db(databaseName);

    const documents = (await database
      .collection("documents")
      .find({})
      .project({
        name: 1,
        fileSize: 1,
        pageCount: 1,
        characterCount: 1,
        chunkCount: 1,
        createdAt: 1,
        storageType: 1,
        gridFsFileId: 1,
        fileHash: 1,
        contentHash: 1,
        extractedText: 1,
      })
      .toArray()) as unknown as AuditDocument[];

    // Count actual chunk records for each document.
    const chunkCounts = await database
      .collection("chunks")
      .aggregate([
        {
          $group: {
            _id: "$documentId",
            actualChunkCount: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const chunkCountMap = new Map<string, number>();

    for (const item of chunkCounts) {
      if (item._id) {
        chunkCountMap.set(
          item._id.toString(),
          Number(item.actualChunkCount || 0),
        );
      }
    }

    // Prepare safe report entries. Extracted text itself is never returned.
    const entries: AuditEntry[] = documents.map((document) => ({
      id: document._id.toString(),
      name: document.name || "Unnamed document",
      fileSize:
        typeof document.fileSize === "number" ? document.fileSize : null,
      pageCount:
        typeof document.pageCount === "number" ? document.pageCount : null,
      chunkCount: chunkCountMap.get(document._id.toString()) || 0,
      createdAt: document.createdAt || null,
      storageType: document.storageType || "text-only",
      gridFsFileId: document.gridFsFileId
        ? document.gridFsFileId.toString()
        : null,
      fileHash: document.fileHash || null,
      contentHash: document.contentHash || null,
    }));

    // Group documents by content fingerprint.
    // For legacy records, calculate the fingerprint from extractedText.
    const contentGroups = new Map<string, AuditDocument[]>();

    for (const document of documents) {
      let fingerprint: string | null = null;

      if (
        typeof document.contentHash === "string" &&
        document.contentHash.length > 0
      ) {
        fingerprint = document.contentHash;
      } else if (
        typeof document.extractedText === "string" &&
        normalizeText(document.extractedText).length > 0
      ) {
        fingerprint = hashText(document.extractedText);
      }

      if (!fingerprint) {
        continue;
      }

      const key = `content:${fingerprint}`;
      const group = contentGroups.get(key) || [];

      group.push(document);
      contentGroups.set(key, group);
    }

    // Also find exact-file duplicates where content text is unavailable.
    const fileGroups = new Map<string, AuditDocument[]>();

    for (const document of documents) {
      if (
        typeof document.fileHash !== "string" ||
        document.fileHash.length === 0
      ) {
        continue;
      }

      const key = `file:${document.fileHash}`;
      const group = fileGroups.get(key) || [];

      group.push(document);
      fileGroups.set(key, group);
    }

    const duplicateGroups: Array<{
      groupId: string;
      reasons: string[];
      documentCount: number;
      suggestedKeepDocumentId: string;
      documents: AuditEntry[];
    }> = [];

    const processedDocumentIds = new Set<string>();

    // Build groups from matching extracted content.
    for (const [key, group] of contentGroups.entries()) {
      if (group.length < 2) {
        continue;
      }

      const sorted = [...group].sort((a, b) => {
        const aDate = new Date(a.createdAt || 0).getTime();
        const bDate = new Date(b.createdAt || 0).getTime();

        const aHasPdf = Boolean(a.gridFsFileId);
        const bHasPdf = Boolean(b.gridFsFileId);

        if (aHasPdf !== bHasPdf) {
          return aHasPdf ? -1 : 1;
        }

        return bDate - aDate;
      });

      const fileHashes = sorted
        .map((document) => document.fileHash)
        .filter((value): value is string => Boolean(value));

      const hasIdenticalPdf = new Set(fileHashes).size < fileHashes.length;

      const ids = sorted.map((document) => document._id.toString());

      ids.forEach((id) => processedDocumentIds.add(id));

      duplicateGroups.push({
        groupId: key,
        reasons: [
          "identical_extracted_content",
          ...(hasIdenticalPdf ? ["identical_pdf_file"] : []),
        ],
        documentCount: sorted.length,
        suggestedKeepDocumentId: sorted[0]._id.toString(),
        documents: sorted.map((document) => ({
          id: document._id.toString(),
          name: document.name || "Unnamed document",
          fileSize:
            typeof document.fileSize === "number" ? document.fileSize : null,
          pageCount:
            typeof document.pageCount === "number" ? document.pageCount : null,
          chunkCount: chunkCountMap.get(document._id.toString()) || 0,
          createdAt: document.createdAt || null,
          storageType: document.storageType || "text-only",
          gridFsFileId: document.gridFsFileId
            ? document.gridFsFileId.toString()
            : null,
          fileHash: document.fileHash || null,
          contentHash: document.contentHash || null,
        })),
      });
    }

    // Add exact-file duplicate groups not already covered by content groups.
    for (const [key, group] of fileGroups.entries()) {
      if (group.length < 2) {
        continue;
      }

      const unprocessed = group.filter(
        (document) => !processedDocumentIds.has(document._id.toString()),
      );

      if (unprocessed.length < 2) {
        continue;
      }

      const sorted = [...unprocessed].sort((a, b) => {
        const aDate = new Date(a.createdAt || 0).getTime();
        const bDate = new Date(b.createdAt || 0).getTime();

        return bDate - aDate;
      });

      duplicateGroups.push({
        groupId: key,
        reasons: ["identical_pdf_file"],
        documentCount: sorted.length,
        suggestedKeepDocumentId: sorted[0]._id.toString(),
        documents: sorted.map((document) => ({
          id: document._id.toString(),
          name: document.name || "Unnamed document",
          fileSize:
            typeof document.fileSize === "number" ? document.fileSize : null,
          pageCount:
            typeof document.pageCount === "number" ? document.pageCount : null,
          chunkCount: chunkCountMap.get(document._id.toString()) || 0,
          createdAt: document.createdAt || null,
          storageType: document.storageType || "text-only",
          gridFsFileId: document.gridFsFileId
            ? document.gridFsFileId.toString()
            : null,
          fileHash: document.fileHash || null,
          contentHash: document.contentHash || null,
        })),
      });
    }

    return NextResponse.json({
      success: true,
      readOnly: true,
      message: "Duplicate audit completed. No database records were changed.",
      summary: {
        totalDocuments: documents.length,
        totalChunkRecords: chunkCounts.reduce(
          (total, item) => total + Number(item.actualChunkCount || 0),
          0,
        ),
        duplicateGroups: duplicateGroups.length,
        documentsInDuplicateGroups: new Set(
          duplicateGroups.flatMap((group) =>
            group.documents.map((document) => document.id),
          ),
        ).size,
      },
      duplicateGroups,
      documents: entries,
    });
  } catch (error) {
    console.error("Duplicate audit error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Could not complete duplicate audit.",
        details: error instanceof Error ? error.message : "Unknown error.",
      },
      { status: 500 },
    );
  }
}
