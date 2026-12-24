import { NextResponse } from "next/server";
import { GridFSBucket, ObjectId } from "mongodb";

import clientPromise from "../../../lib/mongodb";

const GRIDFS_BUCKET_NAME = "pdfFiles";

export async function GET() {
  try {
    const client = await clientPromise;

    const databaseName = process.env.MONGODB_DATABASE || "pramaansearch";
    const database = client.db(databaseName);

    const documents = await database
      .collection("documents")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const bucket = new GridFSBucket(database, {
      bucketName: GRIDFS_BUCKET_NAME,
    });

    const formattedDocuments = await Promise.all(
      documents.map(async (document) => {
        const gridFsFileId = document.gridFsFileId;

        let hasOriginalPdf = false;
        let pdfStorageStatus = "unavailable";
        let gridFsFileSize = 0;

        if (
          document.storageType === "gridfs" &&
          gridFsFileId instanceof ObjectId
        ) {
          const gridFsFiles = await bucket
            .find({ _id: gridFsFileId })
            .toArray();

          const storedFile = gridFsFiles[0];

          if (storedFile) {
            gridFsFileSize = storedFile.length;

            if (storedFile.length > 0) {
              if (
                typeof document.fileSize === "number" &&
                storedFile.length !== document.fileSize
              ) {
                pdfStorageStatus = "size-mismatch";
              } else {
                hasOriginalPdf = true;
                pdfStorageStatus = "available";
              }
            } else {
              pdfStorageStatus = "empty";
            }
          } else {
            pdfStorageStatus = "missing";
          }
        }

        return {
          id: document._id.toString(),
          name: document.name,
          size: document.fileSize,
          pageCount: document.pageCount,
          characterCount: document.characterCount,
          chunkCount: document.chunkCount,
          status: document.status,
          createdAt: document.createdAt,

          hasOriginalPdf,
          storageType: document.storageType || "text-only",
          pdfStorageStatus,
          gridFsFileSize,
        };
      }),
    );

    return NextResponse.json({
      success: true,
      count: formattedDocuments.length,
      documents: formattedDocuments,
    });
  } catch (error) {
    console.error("Fetch documents error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Could not retrieve documents.",
      },
      { status: 500 },
    );
  }
}
