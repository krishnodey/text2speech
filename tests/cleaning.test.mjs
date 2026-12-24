import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanForSpeech, removeRepeatedLines, splitSentences } from "../js/textUtils.js";

test("cleanForSpeech drops lines that are only symbols or dashes", () => {
  assert.deepEqual(splitSentences(cleanForSpeech("Intro sentence.\n-----\n*****\nMore text.")), [
    "Intro sentence.",
    "More text.",
  ]);
});

test("cleanForSpeech drops page-number lines", () => {
  const out = cleanForSpeech("Real content here.\nPage 3 of 10\n7\nMore content.");
  assert.ok(!/Page 3/.test(out));
  assert.ok(!/\b7\b/.test(out));
  assert.ok(out.includes("Real content here."));
  assert.ok(out.includes("More content."));
});

test("cleanForSpeech fixes ligatures and curly quotes", () => {
  assert.equal(cleanForSpeech("the ﬁle says “hello”"), 'the file says "hello"');
});

test("cleanForSpeech turns symbols into words", () => {
  const out = cleanForSpeech("x = 5 & y + 2 is 50% done");
  assert.ok(out.includes("equals"));
  assert.ok(out.includes("and"));
  assert.ok(out.includes("plus"));
  assert.ok(out.includes("percent"));
});

test("cleanForSpeech replaces web addresses", () => {
  assert.ok(cleanForSpeech("See https://example.com/notes for more.").includes("link"));
  assert.ok(!cleanForSpeech("See https://example.com/notes for more.").includes("https"));
});

test("cleanForSpeech returns an empty string for empty input", () => {
  assert.equal(cleanForSpeech(""), "");
  assert.equal(cleanForSpeech("   \n\n  "), "");
});

test("removeRepeatedLines removes a header that repeats on most pages", () => {
  const pages = ["Course Notes\nFirst idea.", "Course Notes\nSecond idea.", "Course Notes\nThird idea.", "", "Course Notes\nLast."];
  const out = removeRepeatedLines(pages);
  assert.equal(out[0], "First idea.");
  assert.equal(out[1], "Second idea.");
  assert.equal(out[3], "");
  assert.ok(!out.some((p) => p.includes("Course Notes")));
});

test("removeRepeatedLines keeps text that appears on only one page", () => {
  const pages = ["Unique line\nA", "B", "C"];
  assert.equal(removeRepeatedLines(pages)[0], "Unique line\nA");
});

test("removeRepeatedLines leaves short documents alone", () => {
  const pages = ["Header\nA", "Header\nB"];
  assert.deepEqual(removeRepeatedLines(pages), pages);
});
