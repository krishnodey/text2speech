import { prepareChunks, hashText, safeFileName, cleanForSpeech, removeRepeatedLines } from "./textUtils.js";
import { extractPdfPages } from "./pdfExtract.js";
import { createDictation, isDictationSupported } from "./dictation.js";
import { transcribeFile } from "./whisper.js";
import { LANGUAGES, getLanguage, voicesFor } from "./languages.js";

const $ = (id) => document.getElementById(id);
const els = {
  text: $("text"),
  file: $("file"),
  audio: $("audio"),
  play: $("play"),
  pause: $("pause"),
  stop: $("stop"),
  dictate: $("dictate"),
  download: $("download"),
  sleep: $("sleep"),
  clean: $("clean"),
  rate: $("rate"),
  rateValue: $("rate-value"),
  language: $("language"),
  voice: $("voice"),
  output: $("output"),
  status: $("status"),
  progressFill: $("progress-fill"),
  progressLabel: $("progress-label"),
};

const synth = window.speechSynthesis;
const RATE_KEY = "tts-reader:rate";
const VOICE_KEY = "tts-reader:voice";
const SLEEP_KEY = "tts-reader:sleep";
const CLEAN_KEY = "tts-reader:clean";
const LANG_KEY = "tts-reader:language";

let chunks = [];
let index = 0;
let state = "idle"; // "idle" | "playing" | "paused"
let session = 0; // increases on every play or stop, so stale callbacks are ignored
let sourceName = "text";
let sleepTimer = null;
let dictating = false;

// ---------- helpers ----------

function setStatus(message) {
  els.status.textContent = message;
}

// The body's data-state attribute drives the play/pause buttons and the logo animation in CSS.
function setState(next) {
  state = next;
  document.body.dataset.state = next;
}

function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage may be blocked; settings just won't persist */
  }
}

function load(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// The reading position is saved for each text, so it can be restored later.
function positionKey(text) {
  return `tts-reader:pos:${hashText(text)}`;
}

function renderChunks() {
  els.output.innerHTML = "";
  chunks.forEach((text, i) => {
    const span = document.createElement("span");
    span.className = "chunk";
    span.dataset.index = i;
    span.textContent = text + " ";
    span.title = "Click to start reading here";
    els.output.appendChild(span);
  });
}

function highlight(i) {
  els.output.querySelectorAll(".chunk.current").forEach((el) => el.classList.remove("current"));
  const el = els.output.querySelector(`.chunk[data-index="${i}"]`);
  if (el) {
    el.classList.add("current");
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

// Shows the section number and fills the progress bar. Pass -1 to reset.
function showProgress(i) {
  if (!chunks.length) {
    els.progressFill.style.width = "0%";
    els.progressLabel.textContent = "Ready when you are";
    return;
  }
  if (i < 0) {
    els.progressFill.style.width = "0%";
    els.progressLabel.textContent = `${chunks.length} sections ready`;
    return;
  }
  els.progressFill.style.width = `${((i + 1) / chunks.length) * 100}%`;
  els.progressLabel.textContent = `Section ${i + 1} of ${chunks.length}`;
}

// Splits text into sections and restores the saved position for it. Returns a status message.
function loadChunks(text) {
  const speechText = els.clean.checked ? cleanForSpeech(text) : text;
  chunks = prepareChunks(speechText);
  renderChunks();
  index = 0;
  const saved = Number(load(positionKey(text)));
  if (Number.isInteger(saved) && saved > 0 && saved < chunks.length) {
    index = saved;
    highlight(saved);
    showProgress(saved - 1);
    return `Resuming at section ${saved + 1} of ${chunks.length}.`;
  }
  showProgress(-1);
  return `${chunks.length} sections ready.`;
}

function markPosition(i) {
  index = i;
  highlight(i);
  showProgress(i);
  save(positionKey(els.text.value), String(i));
}

function currentVoice() {
  const name = els.voice.value;
  return synth.getVoices().find((v) => v.name === name) || null;
}

// ---------- playback ----------

function finishPlayback(message) {
  clearTimeout(sleepTimer);
  sleepTimer = null;
  setState("idle");
  index = 0;
  highlight(-1);
  showProgress(-1);
  setStatus(message);
}

function stopPlayback() {
  session++;
  synth.cancel();
  finishPlayback("Stopped.");
}

function speakChunk(i, mySession) {
  if (mySession !== session) return;
  if (i >= chunks.length) {
    save(positionKey(els.text.value), "0");
    finishPlayback("Finished. Nice listen!");
    return;
  }

  markPosition(i);

  const utter = new SpeechSynthesisUtterance(chunks[i]);
  utter.rate = Number(els.rate.value);
  const voice = currentVoice();
  if (voice) utter.voice = voice;
  utter.lang = getLanguage(els.language.value).bcp47;

  utter.onend = () => {
    if (mySession === session) speakChunk(i + 1, mySession);
  };
  utter.onerror = (event) => {
    if (mySession !== session) return;
    if (event.error === "canceled" || event.error === "interrupted") return;
    session++;
    synth.cancel();
    finishPlayback(`Speech error: ${event.error}`);
  };

  synth.speak(utter);
}

// Plays from the saved or current section. Pass an index to start at a specific section.
function play(fromIndex = null) {
  if (dictating) stopDictation();

  if (state === "paused" && fromIndex === null) {
    synth.resume();
    setState("playing");
    setStatus("Reading…");
    return;
  }

  if (state === "idle") setStatus(loadChunks(els.text.value));

  if (!chunks.length) {
    setStatus("Nothing to read yet. Paste text, upload a PDF, or transcribe an audio file.");
    return;
  }

  session++;
  synth.cancel();
  setState("playing");
  setStatus("Reading…");
  scheduleSleep();
  speakChunk(fromIndex ?? index, session);
}

function pause() {
  if (state !== "playing") return;
  synth.pause();
  setState("paused");
  setStatus("Paused. Press Play to continue.");
}

// Stops playback after the chosen number of minutes. Set to Off to cancel.
function scheduleSleep() {
  clearTimeout(sleepTimer);
  sleepTimer = null;
  const minutes = Number(els.sleep.value);
  if (minutes > 0 && state === "playing") {
    sleepTimer = setTimeout(() => {
      stopPlayback();
      setStatus(`Stopped after ${minutes} minutes.`);
    }, minutes * 60 * 1000);
  }
}

// ---------- dictation ----------

const dictation = createDictation({
  onText: (text) => {
    els.text.value = `${els.text.value.trimEnd()} ${text.trim()}`.trim();
  },
  onInterim: (text) => setStatus(`Listening… ${text}`),
  onError: (message) => {
    stopDictation();
    setStatus(message);
  },
});

function startDictation() {
  if (!isDictationSupported()) {
    setStatus("Dictation is not supported in this browser. Try Chrome, Edge, or Safari.");
    return;
  }
  if (state !== "idle") {
    setStatus("Stop playback before dictating.");
    return;
  }
  dictating = true;
  els.dictate.innerHTML = '<span class="icon" aria-hidden="true">⏹</span><span>Stop</span>';
  setStatus("Listening… speak now.");
  dictation.start(getLanguage(els.language.value).bcp47);
}

function stopDictation() {
  if (!dictating) return;
  dictating = false;
  dictation.stop();
  els.dictate.innerHTML = '<span class="icon" aria-hidden="true">🎙</span><span>Dictate</span>';
  if (state === "idle") setStatus(loadChunks(els.text.value));
}

// ---------- voices and settings ----------

// Shows the voices for the selected language. If the device has none, it shows all voices.
function populateVoices() {
  const all = synth.getVoices();
  const language = getLanguage(els.language.value);
  const matching = voicesFor(all, language.code);
  const voices = matching.length ? matching : all;
  const saved = load(VOICE_KEY);

  els.voice.innerHTML = "";
  voices.forEach((v) => {
    const option = document.createElement("option");
    option.value = v.name;
    option.textContent = `${v.name} (${v.lang})`;
    els.voice.appendChild(option);
  });

  if (saved && voices.some((v) => v.name === saved)) {
    els.voice.value = saved;
  } else if (matching.length) {
    els.voice.value = matching[0].name;
  }
  return matching.length > 0;
}

function populateLanguages() {
  LANGUAGES.forEach((l) => {
    const option = document.createElement("option");
    option.value = l.code;
    option.textContent = l.label;
    els.language.appendChild(option);
  });
}

// ---------- source tabs ----------

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => {
      const on = t === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll("[data-panel-id]").forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.panelId === tab.dataset.panel);
    });
  });
});

// ---------- startup ----------

const savedRate = load(RATE_KEY);
if (savedRate) els.rate.value = savedRate;
els.rateValue.textContent = `${els.rate.value}×`;

const savedClean = load(CLEAN_KEY);
if (savedClean) els.clean.checked = savedClean === "on";

populateLanguages();
const savedLanguage = load(LANG_KEY);
if (savedLanguage && LANGUAGES.some((l) => l.code === savedLanguage)) els.language.value = savedLanguage;

const savedSleep = load(SLEEP_KEY);
if (savedSleep) els.sleep.value = savedSleep;

if (!synth) {
  setStatus("Your browser does not support speech output. Try Chrome, Edge, Safari, or Firefox.");
  [els.play, els.pause, els.stop].forEach((b) => (b.disabled = true));
} else {
  populateVoices();
  synth.addEventListener("voiceschanged", () => populateVoices());
}

if (!isDictationSupported()) {
  els.dictate.disabled = true;
  els.dictate.title = "Not supported in this browser. Try Chrome, Edge, or Safari.";
}

setState("idle");

// ---------- events ----------

els.play.addEventListener("click", () => play());
els.pause.addEventListener("click", pause);
els.stop.addEventListener("click", stopPlayback);

els.dictate.addEventListener("click", () => {
  if (dictating) stopDictation();
  else startDictation();
});

els.rate.addEventListener("input", () => {
  els.rateValue.textContent = `${els.rate.value}×`;
  save(RATE_KEY, els.rate.value);
});

els.voice.addEventListener("change", () => save(VOICE_KEY, els.voice.value));

els.language.addEventListener("change", () => {
  save(LANG_KEY, els.language.value);
  const language = getLanguage(els.language.value);
  const hasVoice = populateVoices();
  if (state === "idle") {
    setStatus(
      hasVoice
        ? loadChunks(els.text.value)
        : `No ${language.label} voice is installed on this device. Add one in your system settings.`
    );
  }
});

els.clean.addEventListener("change", () => {
  save(CLEAN_KEY, els.clean.checked ? "on" : "off");
  if (state === "idle") setStatus(loadChunks(els.text.value));
});

els.sleep.addEventListener("change", () => {
  save(SLEEP_KEY, els.sleep.value);
  scheduleSleep();
});

els.text.addEventListener("change", () => {
  if (state !== "idle") return;
  setStatus(loadChunks(els.text.value));
});

els.output.addEventListener("click", (event) => {
  const chunk = event.target.closest(".chunk");
  if (chunk) play(Number(chunk.dataset.index));
});

els.download.addEventListener("click", () => {
  const text = els.text.value.trim();
  if (!text) {
    setStatus("There is no text to download yet.");
    return;
  }
  const url = URL.createObjectURL(new Blob([`${text}\n`], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${sourceName || "text"}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

els.file.addEventListener("change", async () => {
  const file = els.file.files[0];
  els.file.value = "";
  if (!file) return;

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    setStatus("Please choose a PDF file.");
    return;
  }

  stopPlayback();
  setStatus("Extracting text from PDF…");
  try {
    const pages = await extractPdfPages(file);
    els.text.value = (els.clean.checked ? removeRepeatedLines(pages) : pages).join("\n\n");
    sourceName = safeFileName(file.name);
    setStatus(`Loaded ${file.name}. ${loadChunks(els.text.value)} Press Play.`);
  } catch (err) {
    console.error(err);
    setStatus(`Could not read this PDF. ${err.message}`);
  }
});

els.audio.addEventListener("change", async () => {
  const file = els.audio.files[0];
  els.audio.value = "";
  if (!file) return;

  stopPlayback();
  try {
    const text = await transcribeFile(file, setStatus, getLanguage(els.language.value).whisper);
    if (!text) {
      setStatus("No speech was found in this file.");
      return;
    }
    els.text.value = text;
    sourceName = safeFileName(file.name);
    setStatus(`Transcribed ${file.name}. ${loadChunks(text)} Press Play.`);
  } catch (err) {
    console.error(err);
    setStatus(`Could not transcribe this file. ${err.message}`);
  }
});

window.addEventListener("beforeunload", () => {
  if (dictating) dictation.stop();
  if (synth) synth.cancel();
});
