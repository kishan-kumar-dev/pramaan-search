
export type DocumentPage = {
  pageNumber: number;
  text: string;
  characterCount: number;
};

export type DocumentChunk = {
  id: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  characterCount: number;
};

const DEFAULT_CHUNK_SIZE = 1000;
const DEFAULT_OVERLAP = 150;

function findSplitPosition(
  text: string,
  start: number,
  limit: number,
): number {
  const minimum = start + Math.floor((limit - start) * 0.6);

  // Prefer paragraph boundaries.
  const paragraphBreak = text.lastIndexOf("\n", limit);

  if (paragraphBreak >= minimum) {
    return paragraphBreak;
  }

  // Prefer sentence boundaries.
  const sentenceBreak = Math.max(
    text.lastIndexOf(". ", limit),
    text.lastIndexOf("? ", limit),
    text.lastIndexOf("! ", limit),
  );

  if (sentenceBreak >= minimum) {
    return sentenceBreak + 1;
  }

  // Prefer word boundaries.
  const wordBreak = text.lastIndexOf(" ", limit);

  if (wordBreak >= minimum) {
    return wordBreak;
  }

  return limit;
}

function findNextChunkStart(
  text: string,
  currentStart: number,
  end: number,
  overlap: number,
): number {
  const target = Math.max(currentStart + 1, end - overlap);

  // Find the first whitespace at or after the target.
  // This prevents starting in the middle of a word.
  let nextStart = target;

  while (nextStart < end && !/\s/.test(text[nextStart])) {
    nextStart++;
  }

  // Skip whitespace before the next word.
  while (nextStart < end && /\s/.test(text[nextStart])) {
    nextStart++;
  }

  // Guarantee progress even for unusually long words.
  if (nextStart <= currentStart) {
    nextStart = end;
  }

  return nextStart;
}

export function chunkDocumentPages(
  pages: DocumentPage[],
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_OVERLAP,
): DocumentChunk[] {
  if (
    !Number.isInteger(chunkSize) ||
    !Number.isInteger(overlap) ||
    chunkSize <= 0 ||
    overlap < 0 ||
    overlap >= chunkSize
  ) {
    throw new Error("Invalid chunk size or overlap.");
  }

  const chunks: DocumentChunk[] = [];

  for (const page of pages) {
    const text = page.text.trim();

    if (!text) {
      continue;
    }

    let start = 0;
    let chunkIndex = 0;

    while (start < text.length) {
      const limit = Math.min(start + chunkSize, text.length);

      let end =
        limit === text.length
          ? limit
          : findSplitPosition(text, start, limit);

      if (end <= start) {
        end = limit;
      }

      const chunkText = text.slice(start, end).trim();

      if (chunkText.length > 0) {
        chunkIndex++;

        chunks.push({
          id: `page-${page.pageNumber}-chunk-${chunkIndex}`,
          pageNumber: page.pageNumber,
          chunkIndex,
          text: chunkText,
          characterCount: chunkText.length,
        });
      }

      if (end >= text.length) {
        break;
      }

      start = findNextChunkStart(
        text,
        start,
        end,
        overlap,
      );
    }
  }

  return chunks;
}
