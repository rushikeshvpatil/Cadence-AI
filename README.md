# Cadence AI

> **A voice intelligence and conversation memory system that turns spoken conversations into structured, searchable knowledge.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Persistence-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Faster-Whisper](https://img.shields.io/badge/Faster--Whisper-Speech_Recognition-412991?style=flat-square)](https://github.com/SYSTRAN/faster-whisper)
[![PyAnnote](https://img.shields.io/badge/PyAnnote-Community--1_Diarization-FFA500?style=flat-square)](https://huggingface.co/pyannote/speaker-diarization-community-1)
[![Groq](https://img.shields.io/badge/Groq-Structured_Inference-F55036?style=flat-square)](https://groq.com/)

---

Cadence AI is a local-first speech intelligence platform engineered to bridge the gap between ephemeral spoken dialogue and persistent human memory. Rather than treating voice recordings as monolithic media files, Cadence processes spoken audio through a multi-stage ML pipeline that normalizes audio, transcribes speech with sub-word precision, isolates individual speaker identities, and synthesizes actionable intelligence.

Built on the foundation of **"Everything worth remembering,"** Cadence provides an intimate personal archive where team synchronizations, creative brainstorms, executive reviews, and spontaneous discussions are preserved as structured, searchable knowledge entries rather than lost in discarded audio logs.

---

## 📸 Screenshots

### Archive — Dark Mode (Midnight Cinema)
![Cadence Archive — Dark Mode](docs/screenshots/archive-dark.png)

### Archive — Light Mode (Sunlit Paper)
![Cadence Archive — Light Mode](docs/screenshots/archive-light.png)

### Conversation Workspace & Synchronized Playback
![Cadence Conversation Workspace](docs/screenshots/workspace.png)

### Recording Studio & Live Microphone Capture
![Cadence Recording Studio](docs/screenshots/studio.png)

### Spoken Transcript & Structured Synthesis
![Cadence Transcript View](docs/screenshots/transcript.png)

---

## 🌟 Key Features

* **🎙️ Studio Recording & Multi-Format Ingestion:** Live browser microphone capture with real-time waveform pulse meters, alongside file drag-and-drop supporting `.mp3`, `.wav`, `.m4a`, `.webm`, and `.ogg` (up to 100MB).
* **⚡ High-Throughput Speech Transcription:** Fast speech-to-text inference powered by **Faster-Whisper** with Silero Voice Activity Detection (VAD) for background noise rejection.
* **👥 Multi-Speaker Diarization:** Precise acoustic speaker clustering and segment isolation via **PyAnnote Community-1** (`pyannote/speaker-diarization-community-1`).
* **🧠 Structured Intelligence Synthesis:** Zero-hallucination extraction of Executive Summaries, Key Decisions, Action Items (with assignees and deadlines), Discussion Topics, and Unresolved Questions using **Groq** high-speed LLM inference.
* **📝 Screenplay Dialogue Workspace:** Interactive click-to-seek transcript where clicking any sentence instantly jumps the audio player to that exact timestamp.
* **🏷️ In-Place Speaker Attribution:** Seamlessly relabel detected voices (e.g., changing `SPEAKER_00` to `Alex`) with instant propagation across the entire transcript and synthesis layer.
* **🗂️ Searchable Conversation Archive:** Broad, responsive ledger featuring full-text search across meeting titles, executive summaries, and raw spoken transcripts, complete with instant category filters (`All`, `Multi-speaker`, `With actions`).
* **🌓 Dual Atmospheric Theme Engine:**
  * **Sunlight & Paper (Light):** Warm ivory vellum paper (`#faf8f5`), crisp linen card surfaces, warm espresso ink, and bookbinder hairlines.
  * **Midnight Cinema (Dark):** Warm midnight charcoal (`#0a0b10`), deep slate surfaces, soft off-white typography, and candlelight amber accents.
* **📤 Multi-Format Export:** Export comprehensive Minutes of Meeting (MOM) as formatted PDF documents, raw Markdown, or pre-composed email drafts.
* **💾 Local SQLite Persistence:** Fully automated SQLite database (`cadence.db`) ensuring all jobs, transcripts, speaker mappings, and synthesized minutes persist across restarts.

---

## 🏗️ Architecture & Pipeline

```
  [Live Microphone Stream / Audio File Upload]
                       │
                       ▼
          [Next.js 14 App Router (Port 3000)]
                       │
             (HTTP Multipart / REST API)
                       ▼
          [FastAPI Processing Server (Port 8000)]
                       │
                       ▼
          [FFmpeg & Pydub Audio Normalization]
              (16 kHz Mono 16-bit PCM WAV)
                       │
         ┌─────────────┴─────────────┐
         ▼                           ▼
  [Faster-Whisper STT]   [PyAnnote Community-1]
  (Timestamped Tokens)    (Speaker Clustering)
         │                           │
         └─────────────┬─────────────┘
                       ▼
         [Temporal Alignment Engine]
      (Speaker 0: "...", Speaker 1: "...")
                       │
                       ▼
     [Groq Structured LLM Synthesis (Pydantic)]
    (Executive Summary, Decisions, Action Items)
                       │
                       ▼
     [SQLite Database Engine (cadence.db)]
                       │
                       ▼
    [Cadence Archival Ledger & Listening Room]
```

### Core Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons |
| **Backend API** | FastAPI, Uvicorn, Python 3.10+, SQLite, Pydantic v2 |
| **Audio Processing** | FFmpeg, Pydub, SoundFile |
| **Speech-to-Text** | Faster-Whisper (CTranslate2 backend, Silero VAD) |
| **Speaker Diarization** | PyAnnote.audio (`pyannote/speaker-diarization-community-1`) |
| **LLM Inference** | Groq Cloud API (`llama-3.3-70b-versatile`, fallback chains) |
| **Document Generation**| jsPDF, Native Web Audio API |

---

## 🔄 How It Works

1. **Ingestion & Normalization:** Audio is ingested via the Recording Studio or file upload. The backend uses FFmpeg/Pydub to resample audio into standard 16 kHz single-channel 16-bit PCM format.
2. **Transcription:** Faster-Whisper generates timestamped text segments with start and end markers.
3. **Speaker Diarization:** PyAnnote Community-1 extracts acoustic embeddings, partitions the audio into speaker turns, and resolves overlapping voice boundaries.
4. **Alignment:** The alignment engine maps each transcript segment to the dominant speaker turn based on temporal overlap.
5. **Synthesis:** The aligned dialogue is formatted into a structured prompt and passed to Groq, which parses the conversation into a validated Pydantic schema (Executive Summary, Key Decisions, Action Items with assignees and deadlines, Topics, and Open Questions).
6. **Persistence & Archival:** The resulting conversation object is saved in `cadence.db` and rendered in the Archival Ledger.
7. **Exploration & Playback:** Users can search entries, inspect the synchronized dialogue, relabel speakers, check off action items, and export reports.

---

## 🎨 UI & Product Design Philosophy

Cadence deliberately breaks away from the aesthetic of generic SaaS dashboards. Instead, it is designed with the restraint and warmth of a **personal archival notebook**:

* **Typographic Hierarchy:** Refined modern sans-serif (`Plus Jakarta Sans`) for dominant titles, summaries, and functional controls, paired with an editorial serif (`Instrument Serif`) for major statements, and clean monospace (`JetBrains Mono`) for archival notations.
* **Archival Indexing:** Each session receives an archival folio mark (e.g. `№ 01 · AUG 26, 2026 · 14:32 · Sync & Planning`).
* **Continuous Visual Rhythm:** Spatially balanced editorial desktop grid (`max-w-7xl`) where margins feel intentional, content breathes, and cards read through typography and hairline dividers rather than heavy borders or floating shadows.
* **Zero Visual Clutter:** No neon purple glows, gradient blobs, or artificial gamification badges.

---

## 🚀 Getting Started

### Prerequisites

* **Node.js:** v18.17+ or v20+
* **npm:** v9+
* **Python:** v3.10+
* **FFmpeg:** Installed and available in your system `PATH`
* **Groq API Key:** For high-speed LLM synthesis ([Get API Key](https://console.groq.com))
* **Hugging Face Token:** For downloading PyAnnote Community-1 models ([Hugging Face Tokens](https://huggingface.co/settings/tokens))

---

### Installation & Setup

#### 1. Clone the Repository
```bash
git clone https://github.com/rushikeshvpatil/Cadence-AI.git
cd Cadence-AI
```

#### 2. Backend Setup
```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
```

Edit `backend/.env` with your API keys:
```env
PORT=8000
HOST=0.0.0.0
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]

WHISPER_MODEL=base
WHISPER_DEVICE=cpu
WHISPER_COMPUTE_TYPE=int8

GROQ_API_KEY=your_groq_api_key_here
HF_AUTH_TOKEN=your_huggingface_token_here

UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=100
```

Start the FastAPI backend:
```bash
uvicorn app.main:app --reload --port 8000
```
*The backend will automatically initialize `cadence.db` on startup and listen on `http://127.0.0.1:8000`.*

---

#### 3. Frontend Setup
Open a new terminal window:
```bash
cd frontend

# Install Node dependencies
npm install

# Configure environment variables
cp .env.example .env.local
```

Edit `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Start the Next.js development server:
```bash
npm run dev
```

Visit **`http://localhost:3000`** in your browser.

---

## 📁 Project Structure

```
Cadence-AI/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes.py         # REST endpoints (upload, jobs, meetings, export)
│   │   ├── services/
│   │   │   ├── audio_service.py  # Audio validation & FFmpeg 16kHz conversion
│   │   │   ├── whisper_service.py# Faster-Whisper transcription engine
│   │   │   ├── diarization_service.py # PyAnnote Community-1 speaker clustering
│   │   │   ├── llm_service.py    # Groq structured MOM extraction & fallbacks
│   │   │   └── pipeline.py       # Asynchronous background job orchestrator
│   │   ├── config.py             # Settings, directories, and environment loader
│   │   ├── database.py           # SQLite persistence layer (cadence.db)
│   │   ├── models.py             # Pydantic schemas for dialogue, MOM, and jobs
│   │   └── main.py               # FastAPI application lifecycle & CORS config
│   ├── requirements.txt          # Python dependencies
│   └── .env.example              # Backend environment template
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css       # Semantic dual theme variables (dark/light)
│   │   │   ├── layout.tsx        # Archival layout wrapper & navbar
│   │   │   ├── page.tsx          # Conversation Archive ledger & search
│   │   │   ├── upload/page.tsx   # Live recording studio & file upload
│   │   │   └── meeting/[id]/page.tsx # Listening room & screenplay transcript
│   │   ├── components/
│   │   │   ├── Navbar.tsx        # Archival header & theme toggle
│   │   │   ├── AudioPlayer.tsx   # Synchronized audio scrubber with speed control
│   │   │   ├── TranscriptView.tsx# Click-to-seek dialogue with speaker renaming
│   │   │   ├── MomDashboard.tsx  # Executive summary, key decisions, action items
│   │   │   └── ExportModal.tsx   # PDF, Markdown, and Email export modal
│   │   └── lib/
│   │       ├── api.ts            # Typed client API integration
│   │       ├── formatters.ts     # Human display titles, timestamps, and accents
│   │       └── types.ts          # TypeScript interfaces
│   ├── package.json              # Frontend dependencies
│   ├── tailwind.config.ts        # Semantic design tokens configuration
│   └── .env.example              # Frontend environment template
├── docs/
│   └── screenshots/              # Documentation UI screenshots
└── README.md
```

---

## ⚙️ Engineering Highlights

### 1. Dual Speech Pipeline & Temporal Overlap Alignment
Audio is processed simultaneously through Faster-Whisper (for sub-word timestamped tokens) and PyAnnote Community-1 (for multi-speaker turn segmentation). The temporal alignment engine computes time-intersection ratios between transcribed tokens and speaker intervals, resolving rapid conversational interruptions with high attribution confidence.

### 2. Zero-Hallucination Structured Extraction
Instead of prompting LLMs with open-ended generation, Cadence leverages Groq's high-speed inference engine with strictly enforced Pydantic schemas. The LLM extracts discrete key decisions and assignees with explicit source-context grounding.

### 3. Synchronized Interactive Dialogue
The frontend maintains bi-directional synchronization between the HTML5 Audio playback head and the rendered transcript. Clicking any dialogue segment seeks the audio playback head, while audio playback highlights active dialogue with a subtle candlelight accent indicator.

### 4. Local-First SQLite Persistence
All meeting metadata, processed audio paths, diarized turns, and synthesized meeting minutes are stored directly in `cadence.db`. The system handles database migration and table initialization automatically upon application startup.

---

## 🎯 Design Principles

* **Memory Over Metrics:** Focus on capturing the essence, nuance, and human decisions of a conversation rather than generating noisy dashboard analytics.
* **Clarity Over Decoration:** Clean typography and purposeful spacing communicate hierarchy without resorting to heavy containers or floating cards.
* **Editorial Typesetting:** Distinct typography roles—editorial serif for major openings, clean modern sans for dialogue, and monospace for archival notations.
* **Atmospheric Dualism:** Light mode feels like morning sunlight on paper; dark mode feels like a late-night listening room.
* **Actionable Longevity:** Conversations remain searchable, revisitable, and useful long after the meeting concludes.

---

## 🔒 Security & Privacy

* **Local-First Architecture:** Audio files and conversation records are stored locally on your machine in `cadence.db` and `./uploads/`.
* **Zero Secret Leakage:** All API keys and authentication tokens are kept strictly in `.env` files and excluded via `.gitignore`. No private credentials are ever committed to the repository.

---

## 🗺️ Roadmap & Future Enhancements

- [ ] Support for live multi-track audio input channels.
- [ ] Export directly to Notion and Obsidian via webhooks.
- [ ] Semantic vector search across all conversation transcripts using local embeddings.
- [ ] Automated custom speaker voiceprint matching across different meetings.

---

## 👤 Author & Maintainer

**Rushikesh Patil**
* GitHub: [@rushikeshvpatil](https://github.com/rushikeshvpatil)
* Repository: [https://github.com/rushikeshvpatil/Cadence-AI](https://github.com/rushikeshvpatil/Cadence-AI)

---

## 📄 License

This project is licensed under the MIT License.
