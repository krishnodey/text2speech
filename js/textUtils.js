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
    // Sentence ends: . ! ? plus Bengali/Hindi danda (। ॥), Arabic full stop (۔), and CJK marks (。？！).
    const matches = flat.match(/[^.!?।॥۔。？！]+(?:[.!?।॥۔。？！]+["')\]]*|$)/g) || [];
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
    // Languages without spaces (such as Chinese or Japanese) can have a "word" longer than the limit.
    if (word.length > max) {
      if (current) chunks.push(current);
      for (let i = 0; i < word.length; i += max) chunks.push(word.slice(i, i + max));
      current = "";
      continue;
    }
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

// Short, stable key for a text (djb2 hash). Used to remember the reading position.
export function hashText(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

// Makes a name that is safe to use as a download file name.
export function safeFileName(name, fallback = "text") {
  const base = String(name ?? "")
    .replace(/\.[^.]+$/, "") // drop the extension
    .replace(/[^\p{L}\p{N} _-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (base || fallback).slice(0, 80);
}

// ---------- cleaning text for speech ----------

// A line is kept only if it has a letter or a digit. Lines of only symbols, dashes, or dots are dropped,
// and so are lines that are only a page number, such as "3" or "Page 3 of 10".
function keepSpeechLine(line) {
  const t = line.trim();
  if (!t) return false;
  if (!/[\p{L}\p{N}]/u.test(t)) return false;
  if (/^(page\s*)?\d{1,4}(\s*(of|\/)\s*\d{1,4})?$/i.test(t)) return false;
  return true;
}

// Makes symbols and punctuation easier to hear. Also fixes characters that speech engines read badly.
export function cleanForSpeech(raw) {
  let text = String(raw ?? "").normalize("NFKC"); // "ﬁ" -> "fi", full-width characters -> normal

  text = text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\uFEFF\u00AD]/g, "")
    .split(/\r?\n/)
    .filter(keepSpeechLine)
    .join("\n");

  text = text
    .replace(/\bhttps?:\/\/\S+/gi, " link ")
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[–—―]/g, ", ")
    .replace(/…/g, "...")
    .replace(/[•◦▪▫‣●○■□◆◇★☆✓✔✗✘❖▶►·]/g, " ")
    .replace(/→|⇒/g, " to ")
    .replace(/≤/g, " less than or equal to ")
    .replace(/≥/g, " greater than or equal to ")
    .replace(/≠/g, " not equal to ")
    .replace(/≈/g, " approximately ")
    .replace(/×/g, " times ")
    .replace(/=/g, " equals ")
    .replace(/\+/g, " plus ")
    .replace(/%/g, " percent ")
    .replace(/&/g, " and ")
    .replace(/@/g, " at ");

  return cleanText(text);
}

// Removes lines that repeat on most pages (headers and footers). Takes one string per page.
export function removeRepeatedLines(pages, { minPages = 3, maxLength = 90 } = {}) {
  if (pages.length < minPages) return pages;

  const pageLines = pages.map((page) =>
    page.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  );

  const counts = new Map();
  for (const lines of pageLines) {
    for (const line of new Set(lines)) {
      if (line.length <= maxLength) counts.set(line, (counts.get(line) || 0) + 1);
    }
  }

  const threshold = Math.max(minPages, Math.ceil(pages.length * 0.5));
  const repeated = new Set([...counts].filter(([, n]) => n >= threshold).map(([line]) => line));

  return pageLines.map((lines) => lines.filter((line) => !repeated.has(line)).join("\n"));
}
