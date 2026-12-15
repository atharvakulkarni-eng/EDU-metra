# EduMitra AI — Personal Multilingual Learning Assistant

EduMitra AI is a full-stack AI educational web application built for Indian college students. It connects a modern React + Tailwind CSS frontend to a secure Node.js/Express backend powered exclusively by official **Sarvam AI** APIs.

---

## Sarvam AI Models Integrated (Server-Side)

| Feature | Sarvam AI Model | Official SDK / Endpoint |
|---|---|---|
| **AI Study Assistant** | `sarvam-105b` | `client.chat.completions()` (`POST /v1/chat/completions`) |
| **Voice Learning (Speech-to-Text)** | `saaras:v4` | `client.speechToText.transcribe()` (`POST /speech-to-text`) |
| **Voice Learning & Read-Aloud (TTS)** | `bulbul:v4-flash` | `client.textToSpeech.convert()` (`POST /text-to-speech`) |
| **Language Translator** | `sarvam-translate:v1` & `mayura:v1` | `client.text.translate()` (`POST /translate`) |
| **Document OCR (PDF & Images)** | `sarvam-vision-v1` | `client.docAi.parse()` (`POST /doc-ai/v1/job/parse`) |
| **Smart Notes & Quiz Generator** | `sarvam-105b` | Structured JSON outputs via `client.chat.completions()` |

---

## Project Structure

```text
├── server.ts                       # Express API server + Vite middleware (port 3000)
├── server/
│   ├── auth.ts                     # scrypt password hashing & HMAC Bearer token verification
│   ├── db.ts                       # Atomic file-backed persistent datastore (/data/edumitra-db.json)
│   └── sarvam.ts                   # Official sarvamai SDK wrappers for all 5 Sarvam AI models
├── src/
│   ├── App.tsx                     # Root router (Landing, Auth, Authenticated Workspace)
│   ├── api.ts                      # Typed frontend API client (in-memory Bearer token)
│   ├── types.ts                    # Shared TypeScript interfaces & Indian language catalog
│   ├── index.css                   # Tailwind CSS v4 + typography configuration
│   └── components/
│       ├── LandingPage.tsx         # Blue & white educational landing page
│       ├── AuthPages.tsx           # Student Login, Registration & Demo session views
│       ├── WorkspaceShell.tsx      # Responsive sidebar shell & navigation
│       ├── StudentDashboard.tsx    # Metrics, saved notes, questions, quizzes & history
│       ├── StudyAssistant.tsx      # AI Q&A tutor with audio playback
│       ├── VoiceLearning.tsx       # Mic recorder -> Saaras v4 -> Sarvam-105B -> Bulbul v4 Flash
│       ├── SmartNotes.tsx          # Document upload (Sarvam Vision) -> 5-part structured notes
│       ├── LanguageTranslator.tsx  # 16+ Indian language translator with audio playback
│       ├── QuizGenerator.tsx       # MCQ generator & scorer from saved notes or pasted text
│       └── MarkdownRenderer.tsx    # Safe React markdown formatter
├── .env.example                    # Environment variable template
├── metadata.json                   # App metadata & microphone permission declaration
└── package.json                    # Dependencies and scripts
```

---

## Environment Variables

Copy `.env.example` to `.env` (or configure secrets in AI Studio Secrets):

```env
SARVAM_API_KEY="YOUR_SARVAM_API_KEY"
APP_URL="http://localhost:3000"
```

- Obtain your Sarvam AI subscription key from `https://dashboard.sarvam.ai`.
- `SARVAM_API_KEY` is read **only on the Node.js backend** (`server/sarvam.ts`) and is never exposed to frontend code.

---

## Installation & Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set your environment variable:**
   ```bash
   cp .env.example .env
   # Add your SARVAM_API_KEY inside .env
   ```

3. **Run the full-stack development server (port 3000):**
   ```bash
   npm run dev
   ```

4. **Type-check & build for production:**
   ```bash
   npm run lint
   npm run build
   ```

---

## Production Deployment

1. Build the frontend bundle:
   ```bash
   npm run build
   ```
2. Set `NODE_ENV=production` and `SARVAM_API_KEY=<your-key>` in your hosting environment (Cloud Run, Render, Railway, or VPS).
3. Start the production Express server:
   ```bash
   npm start
   ```
   The server listens on `process.env.PORT || 3000`, serves `/api/*` endpoints securely, and serves the compiled Vite bundle from `/dist`.
