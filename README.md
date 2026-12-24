# Text2Speech

Listen to text or PDF files, dictate text, and turn audio files into text. Everything runs in your browser. Your files are not uploaded to a server.

**Live app:** https://krishnodey.github.io/text2speech/

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/krishnodey/text2speech)
![Tests](https://github.com/krishnodey/text2speech/actions/workflows/test.yml/badge.svg)

## Features

- **Read aloud:** paste text or upload a PDF, then press Play. You can pause, stop, and resume.
- **Clean text:** before reading, the app removes page numbers, repeated headers, and empty pages. It also reads symbols as words, so "50%" becomes "50 percent." Turn this off in Settings to read the text exactly as written.
- **Click to start:** click any section to start from that section. The section being read is highlighted, and a progress bar shows your place.
- **Remember your place:** the app saves your position for each text, so you can continue later.
- **Speed, voice, and sleep timer:** change the speed, pick any voice your browser provides, and stop the reading automatically after 15, 30, or 60 minutes.
- **Dictate:** press Dictate and speak. Your words appear in the text box. Works in Chrome, Edge, and Safari.
- **Transcribe audio:** upload an English audio file. The app turns the speech into text on your device.
- **Save:** download the text as a `.txt` file.

## How to use it

1. **Add text.** Type or paste text into the box. Or add text another way:
   - **PDF:** click the PDF tile and choose a file. The text from the PDF appears in the box.
   - **Audio:** click the Audio tile and choose an English audio file. The app writes the speech as text.
   - **Dictate:** click the Dictate tile, speak, and click Stop.
2. **Set your options.** In Settings, change the speed, pick a voice, set the sleep timer, or turn Clean text on or off.
3. **Listen.** Press the ▶ button to play. Click any section in the box to start from there. Press ❚❚ to pause and ■ to stop.
4. **Save.** Click the Save tile to download the text as a `.txt` file.

Your place is saved automatically, so you can close the page and come back to it later.

## Privacy

| Feature | Where the work happens |
|---|---|
| Read aloud, PDFs, cleaning | Your device |
| Transcribe audio | Your device. The first use downloads a speech model (about 40 MB) from Hugging Face. |
| Dictate | Chrome and Edge send the audio to their speech service to recognize it. |

## Troubleshooting

- **No sound:** check the volume on your device and make sure the voice in Settings is set. Try a different voice.
- **The PDF shows an error:** the PDF has no selectable text. It is probably a scan. Scanned PDFs are not supported yet.
- **Dictate does nothing:** allow microphone access when your browser asks. Use Chrome, Edge, or Safari.
- **The audio transcription is slow the first time:** the speech model downloads once. Later uses are faster.
- **Text is read oddly:** turn off Clean text in Settings to read the text exactly as it is.
- **The site shows an old version:** hard-refresh the page (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows).

## Run it on GitHub

You don't need to install anything to try Text2Speech:

1. **Use the live app** at the link above.
2. **Open a Codespace.** Click the badge at the top, then run `npm start` in the terminal. Click the forwarded port 8000 to open the app.
3. **Check the tests.** The **Tests** badge shows whether the automatic tests pass. They run on every push.

## Run it on your computer

You need Node.js 18 or newer.

```bash
npm test     # run the automatic tests
npm start    # serves the app at http://localhost:8000
```

Open `http://localhost:8000` in your browser. Do not open `index.html` by double-clicking it. Browsers block the app's modules when a file is opened directly.

## Deploy your own copy (free)

1. Push the project to your GitHub account.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then click **Save**.

Your site will be at `https://<your-username>.github.io/text2speech/`. It can take a minute or two to appear.

## Tech stack

- Plain HTML, CSS, and JavaScript (ES modules). No build step.
- Web Speech API for speech output and dictation.
- PDF.js for reading PDF text.
- Transformers.js with Whisper (`whisper-tiny.en`) for audio transcription.
- Node's built-in test runner, and GitHub Actions for automatic tests.

## Limitations

- **Dictation** does not work in Firefox.
- **Transcription** works only for English and runs slowly on older devices.
- **Scanned PDFs** cannot be read, because they have no text. OCR is not included.
- **Clean text** uses simple rules. It can remove a line that has only symbols, such as a lone `+`.
- **Sentence splitting** is rule-based. Abbreviations such as "Dr." can split in the wrong place.
- **Speed and voice changes** apply from the next section.
- **Sleep timer** counts from when you press Play. Pausing does not stop the timer.

## Roadmap

- A larger model for better transcription accuracy.
- OCR for scanned PDFs.
- Export the speech as an audio file.

## License

MIT
