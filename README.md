# 🎙️ Cadence AI

> **Real-Time Voice Intelligence & Automated Meeting Minutes (MOM) Engine**

Cadence AI is an end-to-end meeting intelligence platform that turns multi-speaker audio recordings and live microphone streams into structured, actionable intelligence — complete with timestamped speaker diarization, executive summaries, key decisions, and owner-assigned action items.

---

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Whisper](https://img.shields.io/badge/Faster--Whisper-412991?style=flat-square&logo=openai&logoColor=white)](https://github.com/SYSTRAN/faster-whisper)
[![PyAnnote](https://img.shields.io/badge/PyAnnote_Audio-orange?style=flat-square)](https://github.com/pyannote/pyannote-audio)
[![Pydantic](https://img.shields.io/badge/Pydantic-Structured_Outputs-e92063?style=flat-square)](https://docs.pydantic.dev)

---

## 🌟 Key Features

* **Audio Ingestion & Normalization:** Supports multi-format uploads (`.mp3`, `.wav`, `.m4a`, `.webm`) and live streaming, auto-converting to 16kHz mono audio.
* **Low-Latency Speech Transcription:** Powered by **Faster-Whisper** with Silero Voice Activity Detection (VAD) for background noise filtering.
* **Speaker Diarization:** Multi-speaker attribution using **PyAnnote.audio** with timestamp alignment.
* **Structured MOM Extraction:** Zero-hallucination extraction of Executive Summary, Key Decisions, and Action Items via **Pydantic** & LLM function calling.
* **Interactive Dashboard:** Synced audio-to-transcript playback, speaker relabeling, and one-click PDF/Markdown export.

---

## 🏗️ Architecture

```
   [User Audio: Upload / Live Mic Stream]
                     │
                     ▼
          [Next.js Frontend (Port 3000)]
                     │
       (HTTP Multipart / WebSockets)
                     ▼
          [FastAPI Backend (Port 8000)]
                     │
       ┌─────────────┴─────────────┐
       ▼                           ▼
[Faster-Whisper STT]      [PyAnnote Diarization]
 (Timestamped Text)        (Speaker Clustering)
       │                           │
       └─────────────┬─────────────┘
                     ▼
       [Timestamp Alignment Engine]
      (Speaker 0: "...", Speaker 1: "...")
                     │
                     ▼
    [LLM Structured Extraction (Pydantic)]
     (Executive Summary, Decisions, Action Items)
                     │
                     ▼
   [Interactive MOM Dashboard + PDF Export]
```

---

## 🛠️ Tech Stack

* **Frontend:** Next.js 14/15, TypeScript, Tailwind CSS, Lucide React, Web Audio API
* **Backend:** Python 3.10+, FastAPI, Uvicorn, WebSockets, Pydub, FFmpeg
* **AI / ML:** Faster-Whisper, PyAnnote.audio 3.1, Groq / Gemini, Pydantic
* **Export:** jsPDF, html2canvas

---

## 🚀 Getting Started

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 📄 License
MIT License. Created by [Rushikesh Patil](https://github.com/rushikeshvpatil).
