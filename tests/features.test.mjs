import { test } from "node:test";
import assert from "node:assert/strict";
import { hashText, safeFileName } from "../js/textUtils.js";

test("hashText gives the same value for the same text", () => {
  assert.equal(hashText("Hello world"), hashText("Hello world"));
});

test("hashText gives different values for different text", () => {
  assert.notEqual(hashText("Hello world"), hashText("Hello there"));
});

test("safeFileName drops the file extension", () => {
  assert.equal(safeFileName("report.pdf"), "report");
});

test("safeFileName removes characters that are unsafe in file names", () => {
  assert.equal(safeFileName("a/b:c?.pdf"), "a b c");
});

test("safeFileName uses the fallback when the name is empty", () => {
  assert.equal(safeFileName("", "text"), "text");
  assert.equal(safeFileName(null), "text");
});

test("safeFileName limits the length", () => {
  assert.ok(safeFileName("x".repeat(200)).length <= 80);
});
