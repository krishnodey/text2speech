import { test } from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES, getLanguage, voicesFor } from "../js/languages.js";
import { splitSentences, chunkSentence } from "../js/textUtils.js";

test("language list includes English and Bengali with the right codes", () => {
  assert.ok(LANGUAGES.some((l) => l.code === "en" && l.whisper === "english"));
  const bn = getLanguage("bn");
  assert.equal(bn.bcp47, "bn-BD");
  assert.equal(bn.whisper, "bengali");
});

test("getLanguage falls back to English for unknown codes", () => {
  assert.equal(getLanguage("xx").code, "en");
});

test("voicesFor matches regional variants of the same language", () => {
  const voices = [
    { name: "A", lang: "bn-IN" },
    { name: "B", lang: "en-US" },
    { name: "C", lang: "bn_BD" },
    { name: "D", lang: "bnx-XY" },
  ];
  assert.deepEqual(voicesFor(voices, "bn").map((v) => v.name), ["A", "C"]);
});

test("splitSentences handles the Bengali danda", () => {
  assert.deepEqual(splitSentences("আমি ভাত খাই। তুমি কী খাও? ভালো।"), [
    "আমি ভাত খাই।",
    "তুমি কী খাও?",
    "ভালো।",
  ]);
});

test("chunkSentence splits text with no spaces (for example Chinese)", () => {
  const long = "中".repeat(450);
  const parts = chunkSentence(long, 200);
  assert.ok(parts.every((p) => p.length <= 200));
  assert.equal(parts.join(""), long);
});
