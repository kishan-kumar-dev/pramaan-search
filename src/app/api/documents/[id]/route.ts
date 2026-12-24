import { NextResponse } from "next/server";
import { GridFSBucket, ObjectId } from "mongodb";

import clientPromise from "../../../../lib/mongodb";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const GRIDFS_BUCKET_NAME = "pdfFiles";

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid document ID.",
        },
        { status: 400 },
      );
    }

    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";
    const database = client.db(databaseName);

    const documentId = new ObjectId(id);

    // 1. Find the document.
    const document = await database
      .collection("documents")
      .findOne({ _id: documentId });

    if (!document) {
      return NextResponse.json(
        {
          success: false,
          error: "Document not found.",
        },
        { status: 404 },
      );
    }

    let originalPdfDeleted = false;

    // 2. Delete the associated original PDF from GridFS.
    const rawGridFsFileId = document.gridFsFileId;

    let gridFsFileId: ObjectId | null = null;

    if (rawGridFsFileId instanceof ObjectId) {
      gridFsFileId = rawGridFsFileId;
    } else if (
      typeof rawGridFsFileId === "string" &&
      ObjectId.isValid(rawGridFsFileId)
    ) {
      gridFsFileId = new ObjectId(rawGridFsFileId);
    }

    if (gridFsFileId) {
      const bucket = new GridFSBucket(database, {
        bucketName: GRIDFS_BUCKET_NAME,
      });

      const storedPdf = await bucket.find({ _id: gridFsFileId }).hasNext();

      if (storedPdf) {
        await bucket.delete(gridFsFileId);
        originalPdfDeleted = true;
      }
    }

    // 3. Delete all extracted chunks belonging to this document.
    const chunksResult = await database
      .collection("chunks")
      .deleteMany({ documentId });

    // 4. Delete the document metadata last.
    const documentResult = await database
      .collection("documents")
      .deleteOne({ _id: documentId });

    if (documentResult.deletedCount !== 1) {
      throw new Error("Document metadata could not be deleted.");
    }

    return NextResponse.json({
      success: true,
      message: "Document and associated data deleted successfully.",
      documentId: id,
      deletedChunks: chunksResult.deletedCount,
      originalPdfDeleted,
    });
  } catch (error) {
    console.error("Delete document error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Could not completely delete the document.",
      },
      { status: 500 },
    );
  }
}
