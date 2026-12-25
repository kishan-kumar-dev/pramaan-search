import { NextResponse } from "next/server";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

export async function POST(request: Request) {
  const apiUrl = process.env.PATRAM_API_URL;
  const apiSecret = process.env.PATRAM_API_SECRET;

  if (!apiUrl || !apiSecret) {
    return NextResponse.json(
      {
        status: "error",
        message: "Patram API environment variables are missing.",
      },
      { status: 500 },
    );
  }

  try {
    const incomingForm = await request.formData();
    const file = incomingForm.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          status: "error",
          message: "Please upload a PDF using the file field.",
        },
        { status: 400 },
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          status: "error",
          message: "The uploaded PDF is empty.",
        },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          status: "error",
          message: "PDF exceeds the 20 MB limit.",
        },
        { status: 413 },
      );
    }

    if (
      !file.name.toLowerCase().endsWith(".pdf") ||
      file.type !== "application/pdf"
    ) {
      return NextResponse.json(
        {
          status: "error",
          message: "Only PDF files are supported.",
        },
        { status: 400 },
      );
    }

    const fileBytes = await file.arrayBuffer();
    const header = new TextDecoder().decode(fileBytes.slice(0, 5));

    if (header !== "%PDF-") {
      return NextResponse.json(
        {
          status: "error",
          message: "The uploaded file is not a valid PDF.",
        },
        { status: 400 },
      );
    }

    const outgoingForm = new FormData();

    outgoingForm.append(
      "file",
      new Blob([fileBytes], { type: "application/pdf" }),
      file.name,
    );

    const upstreamResponse = await fetch(
      `${apiUrl.replace(/\/+$/, "")}/extract`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiSecret}`,
          "ngrok-skip-browser-warning": "true",
        },
        body: outgoingForm,
        cache: "no-store",
        signal: AbortSignal.timeout(120000),
      },
    );

    const responseText = await upstreamResponse.text();

    let upstreamData: unknown;

    try {
      upstreamData = JSON.parse(responseText);
    } catch {
      upstreamData = {
        message: "Patram service returned an invalid response.",
      };
    }

    return NextResponse.json(
      {
        status: upstreamResponse.ok ? "success" : "error",
        provider: "Patram1.5-7B",
        upstreamStatus: upstreamResponse.status,
        result: upstreamData,
      },
      { status: upstreamResponse.status },
    );
  } catch (error) {
    console.error("Patram PDF forwarding failed:", error);

    return NextResponse.json(
      {
        status: "error",
        message: "Could not communicate with the Patram service.",
        hint: "Check that Colab and the ngrok tunnel are running.",
      },
      { status: 502 },
    );
  }
}
