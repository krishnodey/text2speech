import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanText, splitSentences, chunkSentence, prepareChunks } from "../js/textUtils.js";

test("cleanText joins words split by a hyphenated line break", () => {
  assert.equal(cleanText("exam-\nple text"), "example text");
});

test("cleanText collapses spaces and keeps paragraph breaks", () => {
  assert.equal(cleanText("one   two\nthree\n\n\n\nfour"), "one two\nthree\n\nfour");
});

test("splitSentences splits on terminal punctuation", () => {
  assert.deepEqual(splitSentences("Hello there. How are you? Fine!"), [
    "Hello there.",
    "How are you?",
    "Fine!",
  ]);
});

test("splitSentences keeps a final sentence without punctuation", () => {
  assert.deepEqual(splitSentences("no ending here"), ["no ending here"]);
});

test("splitSentences treats paragraphs separately", () => {
  assert.deepEqual(splitSentences("First para.\n\nSecond para"), ["First para.", "Second para"]);
});

test("splitSentences joins a sentence broken across lines", () => {
  assert.deepEqual(splitSentences("This is\nsplit. Next."), ["This is split.", "Next."]);
});

test("splitSentences returns an empty list for blank input", () => {
  assert.deepEqual(splitSentences("   \n\n  "), []);
});

test("chunkSentence leaves short sentences alone", () => {
  assert.deepEqual(chunkSentence("short one", 50), ["short one"]);
});

test("chunkSentence splits long sentences at word boundaries", () => {
  assert.deepEqual(chunkSentence("aaa bbb ccc", 7), ["aaa bbb", "ccc"]);
});

test("prepareChunks never returns a chunk longer than the limit", () => {
  const long = Array(100).fill("word").join(" ") + ".";
  const chunks = prepareChunks(long + " Short.", 60);
  assert.ok(chunks.length > 1);
  for (const c of chunks) assert.ok(c.length <= 60, `chunk too long: ${c.length}`);
});
