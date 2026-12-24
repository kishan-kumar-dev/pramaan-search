import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { GridFSBucket, ObjectId } from "mongodb";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createHash } from "node:crypto";

import clientPromise from "../../../../lib/mongodb";
import { chunkDocumentPages } from "../../../../lib/document-chunker";
import { generateEmbeddings } from "../../../../lib/embeddings";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_PAGES = 500;

const EMBEDDING_MODEL = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;

const GRIDFS_BUCKET_NAME = "pdfFiles";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type ExtractedPage = {
  pageNumber: number;
  text: string;
  characterCount: number;
};

type ExistingDocument = {
  _id: ObjectId;
  name?: string;
  extractedText?: string;
  fileHash?: string;
  contentHash?: string;
};

// --------------------------------------------------
// HASH HELPERS
// --------------------------------------------------

function createFileHash(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function normalizeExtractedText(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function createContentHash(text: string): string {
  return createHash("sha256")
    .update(normalizeExtractedText(text))
    .digest("hex");
}

// --------------------------------------------------
// DUPLICATE RESPONSE
// --------------------------------------------------

function duplicateResponse(
  existingDocument: ExistingDocument,
  duplicateType: "identical_pdf" | "identical_content",
) {
  return NextResponse.json(
    {
      success: false,
      duplicate: true,
      error: "This document has already been uploaded.",
      message: `A matching document already exists: ${existingDocument.name || "Existing document"}.`,
      duplicateType,
      existingDocument: {
        id: existingDocument._id.toString(),
        name: existingDocument.name || "Existing document",
      },
    },
    { status: 409 },
  );
}

// --------------------------------------------------
// POST: UPLOAD, EXTRACT AND STORE PDF
// --------------------------------------------------

export async function POST(request: Request) {
  let pdf: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;

  let database: ReturnType<Awaited<typeof clientPromise>["db"]> | null = null;

  let documentId: ObjectId | null = null;
  let gridFsFileId: ObjectId | null = null;

  let documentSaved = false;

  let fileHash: string | null = null;
  let contentHash: string | null = null;

  try {
    // ----------------------------------------------
    // 1. READ UPLOADED FILE
    // ----------------------------------------------

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          error: "Please upload a valid PDF file.",
        },
        { status: 400 },
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "The uploaded file is empty.",
        },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: "File size cannot exceed 20 MB.",
        },
        { status: 413 },
      );
    }

    // ----------------------------------------------
    // 2. READ AND VALIDATE PDF BYTES
    // ----------------------------------------------

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const pdfBuffer = Buffer.from(bytes);

    if (pdfBuffer.length !== file.size) {
      throw new Error(
        `PDF buffer size mismatch. Expected ${file.size}, received ${pdfBuffer.length}.`,
      );
    }

    const pdfSignature = pdfBuffer.subarray(0, 5).toString("utf8");

    if (pdfSignature !== "%PDF-") {
      return NextResponse.json(
        {
          success: false,
          error: "The uploaded file is not a valid PDF.",
        },
        { status: 400 },
      );
    }

    console.log("PDF INPUT VERIFIED:", {
      fileName: file.name,
      fileSize: file.size,
      bufferLength: pdfBuffer.length,
      signature: pdfSignature,
    });

    // ----------------------------------------------
    // 3. GENERATE PDF FINGERPRINT
    // ----------------------------------------------

    fileHash = createFileHash(pdfBuffer);

    console.log("PDF FINGERPRINT GENERATED:", fileHash);

    // ----------------------------------------------
    // 4. CONNECT TO MONGODB
    // ----------------------------------------------

    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";

    database = client.db(databaseName);

    const documentsCollection = database.collection("documents");
    const chunksCollection = database.collection("chunks");

    // ----------------------------------------------
    // 5. ENSURE UNIQUE INDEXES
    // ----------------------------------------------

    await Promise.all([
      documentsCollection.createIndex(
        { fileHash: 1 },
        {
          unique: true,
          name: "uniq_documents_fileHash",
          partialFilterExpression: {
            fileHash: { $type: "string" },
          },
        },
      ),

      documentsCollection.createIndex(
        { contentHash: 1 },
        {
          unique: true,
          name: "uniq_documents_contentHash",
          partialFilterExpression: {
            contentHash: { $type: "string" },
          },
        },
      ),
    ]);

    // ----------------------------------------------
    // 6. CHECK EXACT PDF DUPLICATES
    // ----------------------------------------------

    const exactDuplicate = await documentsCollection.findOne(
      { fileHash },
      {
        projection: {
          name: 1,
          fileHash: 1,
          contentHash: 1,
          extractedText: 1,
        },
      },
    );

    if (exactDuplicate) {
      console.log("DUPLICATE PDF DETECTED:", {
        uploadedFile: file.name,
        existingFile: exactDuplicate.name,
        existingDocumentId: exactDuplicate._id.toString(),
      });

      return duplicateResponse(
        exactDuplicate as ExistingDocument,
        "identical_pdf",
      );
    }

    // ----------------------------------------------
    // 7. EXTRACT PDF TEXT
    // ----------------------------------------------

    pdf = await getDocumentProxy(bytes);

    const extraction = await extractText(pdf, {
      mergePages: false,
    });

    const extractedPageTexts = Array.isArray(extraction.text)
      ? extraction.text
      : [extraction.text];

    const pages: ExtractedPage[] = extractedPageTexts.map((pageText, index) => {
      const text = String(pageText ?? "").trim();

      return {
        pageNumber: index + 1,
        text,
        characterCount: text.length,
      };
    });

    const pageCount = extraction.totalPages ?? pages.length;

    if (pageCount > MAX_PAGES) {
      return NextResponse.json(
        {
          success: false,
          error: "PDF cannot contain more than 500 pages.",
        },
        { status: 413 },
      );
    }

    const characterCount = pages.reduce(
      (total, page) => total + page.characterCount,
      0,
    );

    const extractedText = pages.map((page) => page.text).join("\n\n");

    const hasExtractableText = characterCount > 0;

    if (!hasExtractableText) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No readable text was found in this PDF. Scanned PDFs may require OCR.",
        },
        { status: 422 },
      );
    }

    // ----------------------------------------------
    // 8. GENERATE CONTENT FINGERPRINT
    // ----------------------------------------------

    contentHash = createContentHash(extractedText);

    console.log("CONTENT FINGERPRINT GENERATED:", contentHash);

    // ----------------------------------------------
    // 9. CHECK EXTRACTED CONTENT DUPLICATES
    // ----------------------------------------------

    const contentDuplicate = await documentsCollection.findOne(
      {
        contentHash,
      },
      {
        projection: {
          name: 1,
          fileHash: 1,
          contentHash: 1,
          extractedText: 1,
        },
      },
    );

    if (contentDuplicate) {
      console.log("DUPLICATE CONTENT DETECTED:", {
        uploadedFile: file.name,
        existingFile: contentDuplicate.name,
        existingDocumentId: contentDuplicate._id.toString(),
      });

      return duplicateResponse(
        contentDuplicate as ExistingDocument,
        "identical_content",
      );
    }

    // ----------------------------------------------
    // 10. CHECK OLDER DOCUMENTS WITHOUT HASHES
    // ----------------------------------------------

    const legacyDocuments = await documentsCollection
      .find(
        {
          contentHash: { $exists: false },
          extractedText: { $type: "string" },
        },
        {
          projection: {
            name: 1,
            extractedText: 1,
            fileHash: 1,
            contentHash: 1,
          },
        },
      )
      .toArray();

    const legacyDuplicate = legacyDocuments.find((document) => {
      return (
        typeof document.extractedText === "string" &&
        document.extractedText.trim().length > 0 &&
        createContentHash(document.extractedText) === contentHash
      );
    });

    if (legacyDuplicate) {
      console.log("LEGACY CONTENT DUPLICATE DETECTED:", {
        uploadedFile: file.name,
        existingFile: legacyDuplicate.name,
        existingDocumentId: legacyDuplicate._id.toString(),
      });

      return duplicateResponse(
        legacyDuplicate as ExistingDocument,
        "identical_content",
      );
    }

    // ----------------------------------------------
    // 11. CREATE DOCUMENT CHUNKS
    // ----------------------------------------------

    const chunks = chunkDocumentPages(pages);

    if (chunks.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Could not create searchable chunks from this PDF.",
        },
        { status: 422 },
      );
    }

    // ----------------------------------------------
    // 12. GENERATE GEMINI EMBEDDINGS
    // ----------------------------------------------

    const generatedEmbeddings = await generateEmbeddings(
      chunks.map((chunk) => chunk.text),
      "RETRIEVAL_DOCUMENT",
    );

    if (generatedEmbeddings.length !== chunks.length) {
      throw new Error(
        "Embedding count does not match the number of document chunks.",
      );
    }

    // ----------------------------------------------
    // 13. PREPARE DOCUMENT METADATA
    // ----------------------------------------------

    documentId = new ObjectId();

    const createdAt = new Date();

    // ----------------------------------------------
    // 14. UPLOAD ORIGINAL PDF TO GRIDFS
    // ----------------------------------------------

    const bucket = new GridFSBucket(database, {
      bucketName: GRIDFS_BUCKET_NAME,
    });

    const uploadStream = bucket.openUploadStream(file.name, {
      metadata: {
        documentId: documentId.toString(),
        originalName: file.name,
        fileSize: file.size,
        uploadedAt: createdAt,
        contentType: "application/pdf",
      },
    });

    gridFsFileId = uploadStream.id as ObjectId;

    console.log("GRIDFS UPLOAD DIAGNOSTICS:", {
      originalFileSize: file.size,
      bytesLength: bytes.length,
      bufferLength: pdfBuffer.length,
      gridFsFileId: gridFsFileId.toString(),
    });

    await pipeline(
      Readable.from([pdfBuffer], {
        objectMode: false,
      }),
      uploadStream,
    );

    console.log("GRIDFS UPLOAD PIPELINE COMPLETED");

    // ----------------------------------------------
    // 15. VERIFY GRIDFS STORAGE
    // ----------------------------------------------

    const storedFiles = await bucket
      .find({
        _id: gridFsFileId,
      })
      .toArray();

    if (storedFiles.length !== 1) {
      throw new Error(
        "GridFS verification failed: uploaded PDF record was not found.",
      );
    }

    const storedFile = storedFiles[0];

    console.log("GRIDFS STORED FILE:", {
      fileName: storedFile.filename,
      gridFsFileId: storedFile._id.toString(),
      storedSize: storedFile.length,
      expectedSize: file.size,
    });

    if (storedFile.length !== file.size) {
      throw new Error(
        `GridFS file size mismatch. Expected ${file.size} bytes, received ${storedFile.length} bytes.`,
      );
    }

    if (storedFile.length === 0) {
      throw new Error("GridFS stored an empty PDF file.");
    }

    // ----------------------------------------------
    // 16. SAVE DOCUMENT METADATA
    // ----------------------------------------------

    const documentRecord = {
      _id: documentId,

      name: file.name,
      fileSize: file.size,

      pageCount,
      characterCount,
      chunkCount: chunks.length,

      status: "completed",

      extractedText,
      hasExtractableText,
      pages,

      fileHash,
      contentHash,

      createdAt,

      gridFsFileId,
      storageType: "gridfs",
      mimeType: "application/pdf",

      embeddingModel: EMBEDDING_MODEL,
      embeddingDimensions: EMBEDDING_DIMENSIONS,
    };

    await documentsCollection.insertOne(documentRecord);

    documentSaved = true;

    // ----------------------------------------------
    // 17. SAVE SEARCHABLE CHUNKS
    // ----------------------------------------------

    const chunkDocuments = chunks.map((chunk, index) => ({
      documentId,
      documentName: file.name,

      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,

      text: chunk.text,
      characterCount: chunk.text.length,

      createdAt,

      embedding: generatedEmbeddings[index].values,
      embeddingModel: EMBEDDING_MODEL,
      embeddingDimensions: EMBEDDING_DIMENSIONS,
    }));

    await chunksCollection.insertMany(chunkDocuments);

    // ----------------------------------------------
    // 18. SUCCESS RESPONSE
    // ----------------------------------------------

    return NextResponse.json(
      {
        success: true,
        databaseSaved: true,
        duplicate: false,

        message: "PDF uploaded and processed successfully.",

        document: {
          id: documentId.toString(),
          name: file.name,
          size: file.size,

          pageCount,
          characterCount,
          chunkCount: chunks.length,

          status: "completed",
          createdAt,
        },

        originalFile: {
          saved: true,
          storage: "gridfs",
          gridFsFileId: gridFsFileId.toString(),
          bucket: GRIDFS_BUCKET_NAME,
          verifiedSize: storedFile.length,
        },

        duplicateDetection: {
          enabled: true,
          fileHash,
          contentHash,
        },

        embeddings: {
          model: EMBEDDING_MODEL,
          dimensions: EMBEDDING_DIMENSIONS,
          count: generatedEmbeddings.length,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("PDF upload and extraction error:", error);

    // ----------------------------------------------
    // 19. CLEANUP AFTER FAILURE
    // ----------------------------------------------

    if (database && documentId) {
      try {
        await database.collection("chunks").deleteMany({
          documentId,
        });

        if (documentSaved) {
          await database.collection("documents").deleteOne({
            _id: documentId,
          });
        }
      } catch (cleanupError) {
        console.error("MongoDB cleanup error:", cleanupError);
      }
    }

    if (database && gridFsFileId) {
      try {
        const bucket = new GridFSBucket(database, {
          bucketName: GRIDFS_BUCKET_NAME,
        });

        await bucket.delete(gridFsFileId);
      } catch (cleanupError) {
        console.error("GridFS cleanup error:", cleanupError);
      }
    }

    // ----------------------------------------------
    // 20. HANDLE CONCURRENT DUPLICATE UPLOADS
    // ----------------------------------------------

    const mongoError = error as {
      code?: number;
      keyPattern?: Record<string, unknown>;
    };

    if (mongoError.code === 11000 && database) {
      try {
        const duplicateConditions = [
          ...(fileHash ? [{ fileHash }] : []),
          ...(contentHash ? [{ contentHash }] : []),
        ];

        const existingDocument = await database
          .collection("documents")
          .findOne({
            $or: duplicateConditions,
          });

        if (existingDocument) {
          console.log("CONCURRENT DUPLICATE UPLOAD BLOCKED:", {
            existingFile: existingDocument.name,
            existingDocumentId: existingDocument._id.toString(),
            keyPattern: mongoError.keyPattern,
          });

          return duplicateResponse(
            existingDocument as ExistingDocument,
            existingDocument.fileHash === fileHash
              ? "identical_pdf"
              : "identical_content",
          );
        }
      } catch (duplicateError) {
        console.error("Concurrent duplicate lookup failed:", duplicateError);
      }
    }

    // ----------------------------------------------
    // 21. GENERAL ERROR RESPONSE
    // ----------------------------------------------

    return NextResponse.json(
      {
        success: false,
        error: "PDF processing failed. Please try again.",
        details:
          error instanceof Error ? error.message : "Unknown server error.",
      },
      { status: 500 },
    );
  } finally {
    // ----------------------------------------------
    // 22. RELEASE PDF RESOURCES
    // ----------------------------------------------

    if (pdf) {
      try {
        await pdf.loadingTask.destroy();
      } catch (cleanupError) {
        console.error("PDF resource cleanup error:", cleanupError);
      }
    }
  }
}
