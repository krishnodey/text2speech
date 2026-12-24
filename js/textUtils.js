// Pure text helpers. No DOM or browser APIs, so they can be unit tested in Node.

export const MAX_CHUNK_LENGTH = 200;

export function cleanText(raw) {
  return String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/(\p{L})-\n(\p{L})/gu, "$1$2") // "exam-\nple" -> "example"
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function splitSentences(text) {
  const sentences = [];
  for (const paragraph of cleanText(text).split(/\n\n+/)) {
    const flat = paragraph.replace(/\n/g, " ").trim();
    if (!flat) continue;
    const matches = flat.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) || [];
    for (const m of matches) {
      const s = m.trim();
      if (s) sentences.push(s);
    }
  }
  return sentences;
}

// Browsers can stop long utterances early, so split very long sentences at word boundaries.
export function chunkSentence(sentence, max = MAX_CHUNK_LENGTH) {
  if (sentence.length <= max) return [sentence];
  const chunks = [];
  let current = "";
  for (const word of sentence.split(/\s+/)) {
    if (current && (current + " " + word).length > max) {
      chunks.push(current);
      current = word;
    } else {
      current = current ? current + " " + word : word;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function prepareChunks(text, max = MAX_CHUNK_LENGTH) {
  return splitSentences(text).flatMap((s) => chunkSentence(s, max));
}
