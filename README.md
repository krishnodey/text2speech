# Text2Speech

Listen to text or PDF files, dictate, and transcribe audio. It all runs in your browser. Your files are not uploaded.

**Live app:** https://krishnodey.github.io/text2speech/

## Features

- **Read aloud:** paste text or upload a PDF, then press Play. Click any section to start there.
- **Languages:** English, Bengali, French, Spanish, German, Portuguese, Hindi, Arabic, Chinese, and Japanese.
- **Dictate:** press Dictate and speak. Works in Chrome, Edge, and Safari.
- **Transcribe audio:** upload an audio file and get the text.
- **Save:** download the text as a `.txt` file.

## How to use it

1. Type or paste text, or upload a PDF or audio file.
2. In Settings, choose the language, speed, and voice.
3. Press ▶ to listen.

Your place is saved, so you can come back later.

## Run it on your computer

You need Node.js 18 or newer.

```bash
npm test     # run the tests
npm start    # open http://localhost:8000 in your browser
```

## Deploy your own copy (free)

1. Push the project to your GitHub account.
2. Go to **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.

Your site will be at `https://<your-username>.github.io/text2speech/`.

## Limits

- Voices depend on the voices installed on your device.
- Transcription is less accurate in some languages.
- Scanned PDFs cannot be read.
- Dictation does not work in Firefox.

## License

MIT
