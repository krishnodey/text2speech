# TTS Reader

Read pasted text or PDF files aloud in your browser. Your files never leave your device.

**Live demo:** _add your link after you deploy_

## Features

- Paste text or upload a PDF and listen to it.
- Play, pause, stop, and resume.
- Adjust speed and choose from the voices your browser or operating system provides.
- The current section is highlighted. Click any section to start reading from it.
- Settings (voice and speed) are saved in the browser.

## Tech stack

- Plain HTML, CSS, and JavaScript (ES modules). No build step.
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) for speech output.
- [PDF.js](https://mozilla.github.io/pdf.js/) for extracting text from PDFs.
- Node's built-in test runner for unit tests.

## Run locally

You need Node.js 18 or newer and Python 3 (for a simple local server).

```bash
git clone https://github.com/<your-username>/tts-reader.git
cd tts-reader
npm test          # run unit tests
npm start         # serves the app at http://localhost:8000
```

Open `http://localhost:8000` in your browser. Opening `index.html` directly from the file system will not work, because browsers block ES modules on `file://` URLs.

## Deploy (free)

**GitHub Pages:**
1. Push the repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main`, and select `/ (root)`.
4. Your site will be live at `https://<your-username>.github.io/tts-reader/`.

Netlify and Cloudflare Pages also work. Connect the repository and leave the build command empty.

## Limitations

- **Voice quality** depends on the browser and operating system. Some browsers and systems offer better voices than others.
- **Scanned PDFs** have no text layer, so they cannot be read. OCR is not included.
- **Sentence splitting** is rule-based. Abbreviations such as "Dr." or "e.g." can split a sentence in the wrong place.
- **Hyphenation** is joined when a word breaks across lines. A real hyphen at a line break (for example, "well-" "known") is also removed.
- **Speed and voice changes** apply from the next section, not mid-section.
- **Browser support:** Speech output works in most current desktop and mobile browsers. Voice lists and behavior vary.

## Roadmap

- **v2:** Add a Python backend (Flask or FastAPI) that runs an open-source neural TTS model such as Piper or Kokoro for higher-quality voices.
- OCR support for scanned PDFs.
- Export the speech as an audio file.

## License

MIT
