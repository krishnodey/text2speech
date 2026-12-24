import { prepareChunks } from "./textUtils.js";
import { extractPdfText } from "./pdfExtract.js";

const $ = (id) => document.getElementById(id);
const els = {
  text: $("text"),
  file: $("file"),
  play: $("play"),
  pause: $("pause"),
  stop: $("stop"),
  rate: $("rate"),
  rateValue: $("rate-value"),
  voice: $("voice"),
  output: $("output"),
  status: $("status"),
};

const synth = window.speechSynthesis;
const VOICE_KEY = "tts-reader:voice";
const RATE_KEY = "tts-reader:rate";

let chunks = [];
let index = 0;
let state = "idle"; // "idle" | "playing" | "paused"
let session = 0; // increases on every stop or restart, so stale callbacks are ignored

// ---------- helpers ----------

function setStatus(message) {
  els.status.textContent = message;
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

function currentVoice() {
  const name = els.voice.value;
  return synth.getVoices().find((v) => v.name === name) || null;
}

// ---------- playback ----------

function speakChunk(i, mySession) {
  if (mySession !== session) return;
  if (i >= chunks.length) {
    state = "idle";
    index = 0;
    highlight(-1);
    setStatus("Finished.");
    return;
  }

  index = i;
  highlight(i);

  const utter = new SpeechSynthesisUtterance(chunks[i]);
  utter.rate = Number(els.rate.value);
  const voice = currentVoice();
  if (voice) utter.voice = voice;

  utter.onend = () => {
    if (mySession === session) speakChunk(i + 1, mySession);
  };
  utter.onerror = (event) => {
    if (mySession !== session) return;
    if (event.error === "canceled" || event.error === "interrupted") return;
    setStatus(`Speech error: ${event.error}`);
    stopInternal();
  };

  synth.speak(utter);
}

// Play starts from the beginning or current position. Pass an index to start at a section.
function play(fromIndex = null) {
  if (state === "paused" && fromIndex === null) {
    synth.resume();
    state = "playing";
    setStatus("Reading…");
    return;
  }

  if (fromIndex === null) {
    if (state === "idle") {
      chunks = prepareChunks(els.text.value);
      renderChunks();
      index = 0;
    }
    fromIndex = index;
  }

  if (!chunks.length) {
    setStatus("Nothing to read yet. Paste some text or upload a PDF.");
    return;
  }

  synth.cancel();
  session++;
  state = "playing";
  setStatus("Reading…");
  speakChunk(fromIndex, session);
}

function pause() {
  if (state !== "playing") return;
  synth.pause();
  state = "paused";
  setStatus("Paused.");
}

function stopInternal() {
  session++;
  synth.cancel();
  state = "idle";
  index = 0;
  highlight(-1);
}

function stop() {
  stopInternal();
  setStatus("Stopped.");
}

// ---------- voices and settings ----------

function populateVoices() {
  const voices = synth.getVoices();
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
  } else {
    const english = voices.find((v) => v.lang.startsWith("en"));
    if (english) els.voice.value = english.name;
  }
}

const savedRate = load(RATE_KEY);
if (savedRate) els.rate.value = savedRate;
els.rateValue.textContent = `${els.rate.value}×`;

// ---------- events ----------

if (!synth || !("SpeechSynthesisUtterance" in window)) {
  setStatus("Your browser does not support speech synthesis. Try Chrome, Edge, Safari, or Firefox.");
  [els.play, els.pause, els.stop].forEach((b) => (b.disabled = true));
} else {
  populateVoices();
  synth.addEventListener("voiceschanged", populateVoices);
}

els.play.addEventListener("click", () => play());
els.pause.addEventListener("click", pause);
els.stop.addEventListener("click", stop);

els.rate.addEventListener("input", () => {
  els.rateValue.textContent = `${els.rate.value}×`;
  save(RATE_KEY, els.rate.value);
});

els.voice.addEventListener("change", () => save(VOICE_KEY, els.voice.value));

els.text.addEventListener("change", () => {
  if (state !== "idle") return;
  chunks = prepareChunks(els.text.value);
  renderChunks();
  setStatus(`${chunks.length} sections ready.`);
});

els.output.addEventListener("click", (event) => {
  const chunk = event.target.closest(".chunk");
  if (chunk) play(Number(chunk.dataset.index));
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

  stopInternal();
  setStatus("Extracting text from PDF…");
  try {
    els.text.value = await extractPdfText(file);
    chunks = prepareChunks(els.text.value);
    renderChunks();
    setStatus(`Loaded ${file.name}: ${chunks.length} sections. Press Play.`);
  } catch (err) {
    console.error(err);
    setStatus(`Could not read this PDF. ${err.message}`);
  }
});

window.addEventListener("beforeunload", stopInternal);
