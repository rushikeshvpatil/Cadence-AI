import os
from pathlib import Path
from typing import List, Dict, Any, Optional
import torch
import soundfile as sf

from app.config import settings


class DiarizationService:
    """
    Handles multi-speaker diarization using PyAnnote Community-1 (pyannote/speaker-diarization-community-1).
    Extracts exclusive, non-overlapping temporal speaker turns:
    [{'speaker': 'Speaker 0', 'start': 0.0, 'end': 3.5}, ...]
    Leverages Community-1's exclusive_speaker_diarization output for precise alignment with Faster-Whisper.
    """

    _pipeline = None

    @classmethod
    def get_pipeline(cls):
        """
        Lazy-loads the PyAnnote Community-1 speaker diarization pipeline.
        """
        if cls._pipeline is None:
            hf_token = settings.HF_AUTH_TOKEN
            if not hf_token or hf_token.startswith("PASTE_"):
                return None

            try:
                from pyannote.audio import Pipeline
                cls._pipeline = Pipeline.from_pretrained(
                    "pyannote/speaker-diarization-community-1",
                    token=hf_token
                )
                device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
                cls._pipeline.to(device)
            except Exception as e:
                print(f"[Warning] Failed to load PyAnnote Community-1 pipeline: {e}")
                return None

        return cls._pipeline

    @classmethod
    def diarize(cls, wav_path: Path, num_speakers: Optional[int] = None) -> List[Dict[str, Any]]:
        """
        Runs speaker diarization over a 16kHz Mono WAV file using in-memory waveform passing.
        Returns exclusive speaker turns with start and end timestamps.
        """
        pipeline = cls.get_pipeline()

        if pipeline is None:
            return [{"speaker": "Speaker 0", "start": 0.0, "end": 999999.0}]

        try:
            # Read 16kHz WAV into tensor (bypasses torchcodec system library dependency)
            data, samplerate = sf.read(str(wav_path))
            waveform = torch.from_numpy(data).float()
            if waveform.ndim == 1:
                waveform = waveform.unsqueeze(0)  # Shape: (1, time)
            elif waveform.ndim == 2:
                waveform = waveform.t()           # Shape: (channels, time)

            audio_input = {
                "waveform": waveform,
                "sample_rate": samplerate
            }

            diarization_params = {}
            if num_speakers is not None and num_speakers > 0:
                diarization_params["num_speakers"] = num_speakers

            raw_output = pipeline(audio_input, **diarization_params)

            # Community-1 DiarizeOutput extraction
            if hasattr(raw_output, "exclusive_speaker_diarization") and raw_output.exclusive_speaker_diarization is not None:
                annotation = raw_output.exclusive_speaker_diarization
            elif hasattr(raw_output, "speaker_diarization") and raw_output.speaker_diarization is not None:
                annotation = raw_output.speaker_diarization
            else:
                annotation = raw_output

            speaker_turns: List[Dict[str, Any]] = []
            speaker_map: Dict[str, str] = {}
            speaker_counter = 0

            for turn, _, speaker in annotation.itertracks(yield_label=True):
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
            print(f"[Warning] Diarization execution error: {e}")
            return [{"speaker": "Speaker 0", "start": 0.0, "end": 999999.0}]
