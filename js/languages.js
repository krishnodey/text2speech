// Languages the app supports. Each entry links the speech voice code (BCP-47, used for
// reading aloud and dictation) with the name Whisper uses for transcription.
export const LANGUAGES = [
  { code: "en", label: "English", bcp47: "en-US", whisper: "english" },
  { code: "bn", label: "বাংলা (Bengali)", bcp47: "bn-BD", whisper: "bengali" },
  { code: "fr", label: "Français (French)", bcp47: "fr-FR", whisper: "french" },
  { code: "es", label: "Español (Spanish)", bcp47: "es-ES", whisper: "spanish" },
  { code: "de", label: "Deutsch (German)", bcp47: "de-DE", whisper: "german" },
  { code: "pt", label: "Português (Portuguese)", bcp47: "pt-BR", whisper: "portuguese" },
  { code: "hi", label: "हिन्दी (Hindi)", bcp47: "hi-IN", whisper: "hindi" },
  { code: "ar", label: "العربية (Arabic)", bcp47: "ar-SA", whisper: "arabic" },
  { code: "zh", label: "中文 (Chinese)", bcp47: "zh-CN", whisper: "chinese" },
  { code: "ja", label: "日本語 (Japanese)", bcp47: "ja-JP", whisper: "japanese" },
];

export function getLanguage(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

// Voices whose language matches the code (for example "bn" matches "bn-BD" and "bn-IN").
export function voicesFor(voices, code) {
  return voices.filter((v) => v.lang && v.lang.toLowerCase().split(/[-_]/)[0] === code);
}
