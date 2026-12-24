// Transcribes an audio file in the browser with Whisper, using Transformers.js.
// The audio stays on the device. The first use downloads the speech model (about 40 MB).

const LIBRARY_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/dist/transformers.min.js";
const MODEL_ID = "Xenova/whisper-tiny"; // Multilingual. Smaller models are faster but less accurate.

let transcriberPromise = null;

function loadTranscriber(onStatus) {
  if (!transcriberPromise) {
    transcriberPromise = import(LIBRARY_URL)
      .then(({ pipeline }) =>
        pipeline("automatic-speech-recognition", MODEL_ID, {
          progress_callback: (info) => {
            if (info.status === "progress" && onStatus) {
              onStatus(`Downloading the speech model… ${Math.round(info.progress ?? 0)}%`);
            }
          },
        })
      )
      .catch((err) => {
        transcriberPromise = null; // allow a retry after a failure
        throw err;
      });
  }
  return transcriberPromise;
}

// language is a Whisper language name, such as "english" or "bengali".
export async function transcribeFile(file, onStatus, language = "english") {
  onStatus("Loading the speech model (first time only)…");
  const transcriber = await loadTranscriber(onStatus);

  onStatus("Reading the audio file…");
  const audioContext = new AudioContext({ sampleRate: 16000 }); // Whisper expects 16 kHz audio
  try {
    const decoded = await audioContext.decodeAudioData(await file.arrayBuffer());
    const samples = decoded.getChannelData(0);

    onStatus("Transcribing. Long files can take a while.");
    const result = await transcriber(samples, {
      chunk_length_s: 30,
      stride_length_s: 5,
      language,
      task: "transcribe",
    });
    return (result.text || "").trim();
  } finally {
    audioContext.close();
  }
}
