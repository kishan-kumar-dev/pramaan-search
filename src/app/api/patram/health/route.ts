
import { connection, NextResponse } from "next/server";

export async function GET() {
  await connection();

  const apiUrl = process.env.PATRAM_API_URL;

  if (!apiUrl) {
    return NextResponse.json(
      {
        status: "error",
        message: "PATRAM_API_URL is missing.",
      },
      { status: 500 },
    );
  }

  try {
    const healthUrl = `${apiUrl.replace(/\/+$/, "")}/health`;

    const response = await fetch(healthUrl, {
      method: "GET",
      headers: {
        "ngrok-skip-browser-warning": "true",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          status: "error",
          message: "Patram service returned an error.",
          upstreamStatus: response.status,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      status: "connected",
      patram: data,
    });
  } catch (error) {
    console.error("Patram health check failed:", error);

    return NextResponse.json(
      {
        status: "error",
        message: "Could not connect to the Patram service.",
      },
      { status: 502 },
    );
  }
}
