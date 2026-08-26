import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from faster_whisper import WhisperModel
import requests

from app.config import settings
from app.models.schemas import TranscriptSegment


class TranscriptionService:
    """
    Handles speech transcription with timestamped word/segment generation.
    Supports both local Faster-Whisper (CPU/GPU) and Groq Cloud Whisper API.
    """

    _model: Optional[WhisperModel] = None

    @classmethod
    def get_local_model(cls) -> WhisperModel:
        """
        Lazy-loads the Faster-Whisper model in memory (CPU INT8 / GPU FP16).
        """
        if cls._model is None:
            cls._model = WhisperModel(
                model_size_or_path=settings.WHISPER_MODEL,
                device=settings.WHISPER_DEVICE,
                compute_type=settings.WHISPER_COMPUTE_TYPE,
                cpu_threads=4
            )
        return cls._model

    @classmethod
    def transcribe_local(
        cls,
        wav_path: Path,
        language: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Transcribes a 16kHz WAV file using local Faster-Whisper.
        Uses Silero VAD (Voice Activity Detection) to filter background silence.
        """
        model = cls.get_local_model()

        # Run transcription
        segments_gen, info = model.transcribe(
            str(wav_path),
            language=language,             # None = auto-detect language (99+ languages)
            vad_filter=True,               # Filter silence/noise with Silero VAD
            vad_parameters=dict(min_silence_duration_ms=500),
            beam_size=5,
            word_timestamps=True           # Word-level timestamps for precise diarization alignment
        )

        transcript_segments: List[TranscriptSegment] = []
        raw_segments: List[Dict[str, Any]] = []

        for seg in segments_gen:
            segment_data = {
                "start": round(seg.start, 2),
                "end": round(seg.end, 2),
                "text": seg.text.strip(),
                "words": [
                    {
                        "word": w.word,
                        "start": round(w.start, 2),
                        "end": round(w.end, 2),
                        "probability": round(w.probability, 2)
                    }
                    for w in (seg.words or [])
                ]
            }
            raw_segments.append(segment_data)

            transcript_segments.append(
                TranscriptSegment(
                    speaker="Speaker 0",  # Will be attributed in Phase 3 by PyAnnote
                    start=round(seg.start, 2),
                    end=round(seg.end, 2),
                    text=seg.text.strip(),
                    confidence=round(seg.avg_logprob, 2)
                )
            )

        return {
            "segments": transcript_segments,
            "raw_segments": raw_segments,
            "language": info.language,
            "language_probability": round(info.language_probability, 2),
            "duration": round(info.duration, 2)
        }

    @classmethod
    def transcribe_groq_cloud(
        cls,
        wav_path: Path,
        api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Ultra-fast cloud transcription via Groq Whisper API (whisper-large-v3).
        Falls back to local transcription if Groq API key is not present.
        """
        groq_key = api_key or settings.GROQ_API_KEY
        if not groq_key:
            return cls.transcribe_local(wav_path)

        url = "https://api.groq.com/openai/v1/audio/transcriptions"
        headers = {"Authorization": f"Bearer {groq_key}"}

        with open(wav_path, "rb") as audio_file:
            files = {"file": (wav_path.name, audio_file, "audio/wav")}
            data = {
                "model": "whisper-large-v3",
                "response_format": "verbose_json",
                "temperature": "0.0"
            }

            response = requests.post(url, headers=headers, files=files, data=data)
            if response.status_code != 200:
                # If cloud request fails, fall back to local transcription
                return cls.transcribe_local(wav_path)

            result = response.json()

        segments: List[TranscriptSegment] = []
        for seg in result.get("segments", []):
            segments.append(
                TranscriptSegment(
                    speaker="Speaker 0",
                    start=round(seg.get("start", 0.0), 2),
                    end=round(seg.get("end", 0.0), 2),
                    text=seg.get("text", "").strip()
                )
            )

        return {
            "segments": segments,
            "raw_segments": result.get("segments", []),
            "language": result.get("language", "en"),
            "language_probability": 1.0,
            "duration": round(result.get("duration", 0.0), 2)
        }

    @classmethod
    def transcribe(cls, wav_path: Path) -> Dict[str, Any]:
        """
        Main entry point: uses Groq cloud if key is available, else local Faster-Whisper.
        """
        if settings.GROQ_API_KEY and settings.GROQ_API_KEY.startswith("gsk_"):
            try:
                return cls.transcribe_groq_cloud(wav_path)
            except Exception:
                return cls.transcribe_local(wav_path)
        return cls.transcribe_local(wav_path)
