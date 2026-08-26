import os
from pathlib import Path
from typing import List, Dict, Any, Optional
import torch

from app.config import settings


class DiarizationService:
    """
    Handles multi-speaker diarization using PyAnnote.audio 3.1.
    Extracts temporal speaker turns: [{'speaker': 'SPEAKER_00', 'start': 0.0, 'end': 3.5}, ...]
    """

    _pipeline = None

    @classmethod
    def get_pipeline(cls):
        """
        Lazy-loads the PyAnnote speaker diarization pipeline.
        """
        if cls._pipeline is None:
            hf_token = settings.HF_AUTH_TOKEN
            if not hf_token or hf_token.startswith("PASTE_"):
                return None

            try:
                from pyannote.audio import Pipeline
                cls._pipeline = Pipeline.from_pretrained(
                    "pyannote/speaker-diarization-3.1",
                    use_auth_token=hf_token
                )
                device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
                cls._pipeline.to(device)
            except Exception as e:
                print(f"[Warning] Failed to load PyAnnote pipeline: {e}")
                return None

        return cls._pipeline

    @classmethod
    def diarize(cls, wav_path: Path, num_speakers: Optional[int] = None) -> List[Dict[str, Any]]:
        """
        Runs speaker diarization over a 16kHz Mono WAV file.
        Returns a list of speaker turns with start and end timestamps.
        """
        pipeline = cls.get_pipeline()

        if pipeline is None:
            # Heuristic single-speaker fallback if PyAnnote model is unavailable
            return [{"speaker": "Speaker 0", "start": 0.0, "end": 999999.0}]

        try:
            diarization_params = {}
            if num_speakers is not None and num_speakers > 0:
                diarization_params["num_speakers"] = num_speakers

            diarization = pipeline(str(wav_path), **diarization_params)

            speaker_turns: List[Dict[str, Any]] = []
            speaker_map: Dict[str, str] = {}
            speaker_counter = 0

            for turn, _, speaker in diarization.itertracks(yield_label=True):
                # Clean up speaker label (e.g. SPEAKER_00 -> Speaker 0)
                if speaker not in speaker_map:
                    speaker_map[speaker] = f"Speaker {speaker_counter}"
                    speaker_counter += 1

                speaker_turns.append({
                    "speaker": speaker_map[speaker],
                    "raw_speaker": speaker,
                    "start": round(turn.start, 2),
                    "end": round(turn.end, 2),
                    "duration": round(turn.end - turn.start, 2)
                })

            return speaker_turns if speaker_turns else [{"speaker": "Speaker 0", "start": 0.0, "end": 999999.0}]

        except Exception as e:
            print(f"[Warning] Diarization execution failed: {e}")
            return [{"speaker": "Speaker 0", "start": 0.0, "end": 999999.0}]
