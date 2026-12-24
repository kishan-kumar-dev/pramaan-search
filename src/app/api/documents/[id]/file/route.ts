import { NextResponse } from "next/server";
import { GridFSBucket, ObjectId } from "mongodb";
import { Readable } from "node:stream";

import clientPromise from "../../../../../lib/mongodb";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    // 1. Get the document ID from the URL.
    const { id } = await context.params;

    // 2. Validate MongoDB ObjectId.
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid document ID.",
        },
        { status: 400 },
      );
    }

    const documentId = new ObjectId(id);

    // 3. Connect to MongoDB.
    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";

    const database = client.db(databaseName);

    // 4. Find document metadata.
    const document = await database.collection("documents").findOne({
      _id: documentId,
    });

    if (!document) {
      return NextResponse.json(
        {
          success: false,
          error: "Document not found.",
        },
        { status: 404 },
      );
    }

    // 5. Check original PDF storage reference.
    if (
      !document.gridFsFileId ||
      !(document.gridFsFileId instanceof ObjectId)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Original PDF is not available. This document may have been uploaded before PDF storage was enabled.",
        },
        { status: 404 },
      );
    }

    // 6. Create GridFS bucket.
    const bucket = new GridFSBucket(database, {
      bucketName: "pdfFiles",
    });

    // 7. Find the stored PDF.
    const files = await bucket
      .find({
        _id: document.gridFsFileId,
      })
      .limit(1)
      .toArray();

    if (files.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Original PDF file was not found in GridFS.",
        },
        { status: 404 },
      );
    }

    const storedFile = files[0];

    // 8. Stream the PDF from GridFS.
    const downloadStream = bucket.openDownloadStream(document.gridFsFileId);

    // 9. Convert Node.js stream into a web stream.
    const webStream = Readable.toWeb(
      downloadStream,
    ) as ReadableStream<Uint8Array>;

    // 10. Return the original PDF.
    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",

        "Content-Disposition": `inline; filename="${encodeURIComponent(
          document.name || storedFile.filename || "document.pdf",
        )}"`,

        "Content-Length": String(storedFile.length),

        "Cache-Control": "private, no-store",

        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("PDF retrieval error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Unable to retrieve PDF.",
      },
      { status: 500 },
    );
  }
}
