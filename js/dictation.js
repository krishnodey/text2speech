// Live dictation with the browser's speech recognition.
// Works in Chrome, Edge, and Safari. Firefox does not support it.
// Note: Chrome and Edge send the audio to their speech service to recognize it.

const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;

// Errors that mean dictation cannot continue.
const FATAL_ERRORS = new Set(["not-allowed", "service-not-allowed", "audio-capture", "network"]);

export function isDictationSupported() {
  return Boolean(SpeechRecognitionAPI);
}

export function createDictation({ onText, onInterim, onError }) {
  let recognizer = null;
  let active = false;

  function build(lang) {
    const r = new SpeechRecognitionAPI();
    r.lang = lang || navigator.language || "en-US";
    r.continuous = true;
    r.interimResults = true;

    r.onresult = (event) => {
      let finalText = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      if (finalText) onText(finalText);
      if (interim && onInterim) onInterim(interim);
    };

    r.onerror = (event) => {
      if (FATAL_ERRORS.has(event.error)) {
        active = false;
        onError(`Dictation stopped: ${event.error}`);
      }
      // Other errors, such as "no-speech", are ignored. onend restarts listening.
    };

    // Browsers end recognition after a pause in speech. Restart it while dictation is on.
    r.onend = () => {
      if (!active) return;
      try {
        r.start();
      } catch {
        active = false;
      }
    };

    return r;
  }

  return {
    start(lang) {
      active = true;
      recognizer = build(lang);
      try {
        recognizer.start();
      } catch (err) {
        active = false;
        onError(`Could not start dictation. ${err.message}`);
      }
    },
    stop() {
      active = false;
      if (recognizer) recognizer.stop();
    },
  };
}
