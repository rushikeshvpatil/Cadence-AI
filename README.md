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

* **Audio Ingestion & Normalization:** Supports multi-format uploads (`.mp3`, `.wav`, `.m4a`, `.webm`, `.ogg`) and live microphone streaming, auto-converting to 16kHz mono PCM WAV.
* **Low-Latency Speech Transcription:** Powered by **Faster-Whisper** and Groq cloud fallback with Silero Voice Activity Detection (VAD) for background noise filtering.
* **Speaker Diarization:** Multi-speaker acoustic clustering via **PyAnnote.audio 3.1** with temporal overlap alignment.
* **Structured MOM Extraction:** Zero-hallucination extraction of Executive Summary, Key Decisions, and Action Items via **Pydantic** & Llama-3.3-70B.
* **Interactive Media Dashboard:** Synced audio-to-transcript playback, speaker relabeling, interactive action-item checkboxes, and one-click PDF/Markdown export.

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

* **Frontend:** Next.js 14, TypeScript, Tailwind CSS, Lucide React, Web Audio API, jsPDF
* **Backend:** Python 3.10+, FastAPI, Uvicorn, Pydub, FFmpeg
* **AI / ML:** Faster-Whisper, PyAnnote.audio 3.1, Groq (Llama-3.3-70B), Pydantic
* **DevOps:** Docker, Docker Compose

---

## 🚀 Quickstart Guide

### 1. Clone the Repository
```bash
git clone https://github.com/rushikeshvpatil/Cadence-AI.git
cd Cadence-AI
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Add your GROQ_API_KEY and HF_AUTH_TOKEN in backend/.env
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Visit **`http://localhost:3000`** in your browser.

---

## 🐳 Docker Deployment

Run the full stack with a single command:
```bash
docker compose up --build
```

---

## 📡 API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/upload` | Upload audio file and dispatch background pipeline |
| `GET` | `/api/jobs/{job_id}` | Poll real-time processing status and progress percentage |
| `GET` | `/api/meetings` | List all processed meetings |
| `GET` | `/api/meetings/{id}` | Fetch meeting details, diarized transcript, and MOM |
| `POST` | `/api/meetings/{id}/rename-speaker` | Relabel a speaker across the transcript |
| `PUT` | `/api/meetings/{id}/mom` | Save user edits to the synthesized MOM |

---

## 📄 License
MIT License. Created by [Rushikesh Patil](https://github.com/rushikeshvpatil).
