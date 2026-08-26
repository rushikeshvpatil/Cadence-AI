import os
import wave
import subprocess
from pathlib import Path
from typing import Dict, Any, List
import imageio_ffmpeg


class AudioProcessor:
    """
    Handles audio file validation, duration analysis, and normalization
    to 16kHz Mono 16-bit PCM WAV (the standard required by Whisper & PyAnnote).
    Uses bundled imageio-ffmpeg for robust cross-platform conversion without external dependencies.
    """

    TARGET_SAMPLE_RATE = 16000  # 16 kHz
    TARGET_CHANNELS = 1         # Mono

    @staticmethod
    def get_ffmpeg_exe() -> str:
        """
        Retrieves the bundled static FFmpeg binary path.
        """
        return imageio_ffmpeg.get_ffmpeg_exe()

    @classmethod
    def get_audio_metadata(cls, wav_path: Path) -> Dict[str, Any]:
        """
        Extracts duration (seconds), channels, sample rate, and file size from a WAV file.
        """
        try:
            with wave.open(str(wav_path), "rb") as wf:
                frames = wf.getnframes()
                rate = wf.getframerate()
                duration = frames / float(rate) if rate > 0 else 0.0
                channels = wf.getnchannels()
                sample_width = wf.getsampwidth()

            return {
                "duration_seconds": round(duration, 2),
                "channels": channels,
                "frame_rate": rate,
                "sample_width": sample_width,
                "file_size_bytes": wav_path.stat().st_size
            }
        except Exception as e:
            return {
                "duration_seconds": 0.0,
                "channels": 1,
                "frame_rate": cls.TARGET_SAMPLE_RATE,
                "file_size_bytes": wav_path.stat().st_size if wav_path.exists() else 0
            }

    @classmethod
    def normalize_to_wav(
        cls,
        input_path: Path,
        output_path: Path,
        target_sample_rate: int = TARGET_SAMPLE_RATE
    ) -> Dict[str, Any]:
        """
        Converts any audio file (.webm, .mp3, .m4a, .ogg, .wav, .flac)
        into a standardized 16kHz Mono 16-bit PCM WAV file using direct FFmpeg execution.
        """
        output_path.parent.mkdir(parents=True, exist_ok=True)
        ffmpeg_exe = cls.get_ffmpeg_exe()

        cmd = [
            ffmpeg_exe,
            "-y",                        # Overwrite output without asking
            "-i", str(input_path),       # Input audio
            "-ar", str(target_sample_rate), # Resample to 16,000 Hz
            "-ac", str(cls.TARGET_CHANNELS), # Convert to Mono (1 channel)
            "-c:a", "pcm_s16le",         # 16-bit uncompressed PCM WAV
            str(output_path)
        ]

        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        if result.returncode != 0:
            error_msg = result.stderr.decode("utf-8", errors="ignore")
            raise RuntimeError(f"FFmpeg conversion failed: {error_msg}")

        metadata = cls.get_audio_metadata(output_path)

        return {
            "normalized_path": str(output_path),
            "duration_seconds": metadata["duration_seconds"],
            "sample_rate": target_sample_rate,
            "channels": cls.TARGET_CHANNELS
        }
