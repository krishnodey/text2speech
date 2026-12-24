// Extracts the text of each PDF page using Mozilla's PDF.js (loaded from a CDN).
import * as pdfjsLib from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs";

// Returns one string per page. Pages without text (such as blank or scanned pages) are empty strings.
export async function extractPdfPages(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;

  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .filter((item) => "str" in item) // skip non-text items such as marked content
      .map((item) => item.str + (item.hasEOL ? "\n" : " "))
      .join("");
    pages.push(pageText);
  }

  if (!pages.some((p) => p.trim())) {
    throw new Error("This PDF has no selectable text. It may be a scanned image.");
  }
  return pages;
}
