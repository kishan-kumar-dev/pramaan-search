
import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET() {
  try {
    const client = await clientPromise;

    const databaseName =
      process.env.MONGODB_DATABASE || "pramaansearch";

    const database = client.db(databaseName);

    // Send a ping to verify the database connection.
    await database.command({ ping: 1 });

    return NextResponse.json({
      success: true,
      message: "MongoDB connected successfully!",
      database: databaseName,
      cluster: "Cluster0",
    });
  } catch (error) {
    console.error("MongoDB connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "MongoDB connection failed.",
        error:
          error instanceof Error
            ? error.message
            : "Unknown database error",
      },
      { status: 500 },
    );
  }
}
