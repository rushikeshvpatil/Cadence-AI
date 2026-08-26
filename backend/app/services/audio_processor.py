import os
import shutil
import wave
from pathlib import Path
from typing import Dict, Any, List
from pydub import AudioSegment

# Auto-configure ffmpeg path via imageio_ffmpeg if not present in system PATH
try:
    import imageio_ffmpeg
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    AudioSegment.converter = ffmpeg_exe
except Exception:
    pass


class AudioProcessor:
    """
    Handles audio file validation, duration analysis, and normalization
    to 16kHz Mono 16-bit PCM WAV (the format required by Whisper & PyAnnote).
    """

    TARGET_SAMPLE_RATE = 16000  # 16 kHz
    TARGET_CHANNELS = 1         # Mono
    TARGET_SAMPLE_WIDTH = 2     # 16-bit PCM (2 bytes)

    @staticmethod
    def get_audio_metadata(file_path: Path) -> Dict[str, Any]:
        """
        Extracts duration (seconds), channels, sample rate, and file size.
        """
        try:
            audio = AudioSegment.from_file(str(file_path))
            return {
                "duration_seconds": round(len(audio) / 1000.0, 2),
                "channels": audio.channels,
                "frame_rate": audio.frame_rate,
                "sample_width": audio.sample_width,
                "file_size_bytes": file_path.stat().st_size
            }
        except Exception as e:
            raise ValueError(f"Failed to read audio metadata from {file_path.name}: {str(e)}")

    @classmethod
    def normalize_to_wav(
        cls,
        input_path: Path,
        output_path: Path,
        target_sample_rate: int = TARGET_SAMPLE_RATE
    ) -> Dict[str, Any]:
        """
        Converts any audio file (.mp3, .m4a, .webm, .ogg, .wav)
        into a standardized 16kHz Mono 16-bit PCM WAV file.
        """
        try:
            # Load audio file (pydub auto-detects format via ffmpeg)
            audio = AudioSegment.from_file(str(input_path))

            # Normalize to Mono (1 channel)
            if audio.channels > 1:
                audio = audio.set_channels(cls.TARGET_CHANNELS)

            # Normalize to 16kHz frame rate
            if audio.frame_rate != target_sample_rate:
                audio = audio.set_frame_rate(target_sample_rate)

            # Normalize to 16-bit PCM
            if audio.sample_width != cls.TARGET_SAMPLE_WIDTH:
                audio = audio.set_sample_width(cls.TARGET_SAMPLE_WIDTH)

            # Export to output WAV file
            output_path.parent.mkdir(parents=True, exist_ok=True)
            audio.export(str(output_path), format="wav")

            return {
                "normalized_path": str(output_path),
                "duration_seconds": round(len(audio) / 1000.0, 2),
                "sample_rate": target_sample_rate,
                "channels": cls.TARGET_CHANNELS
            }
        except Exception as e:
            raise RuntimeError(f"Audio normalization failed for {input_path.name}: {str(e)}")

    @staticmethod
    def split_into_chunks(
        wav_path: Path,
        output_dir: Path,
        chunk_duration_sec: int = 600  # 10 minutes default
    ) -> List[Dict[str, Any]]:
        """
        Splits a long audio file into sequential chunks for batch processing if needed.
        """
        audio = AudioSegment.from_wav(str(wav_path))
        chunk_len_ms = chunk_duration_sec * 1000
        total_duration_ms = len(audio)

        chunks_info = []
        output_dir.mkdir(parents=True, exist_ok=True)

        for i, start_ms in enumerate(range(0, total_duration_ms, chunk_len_ms)):
            end_ms = min(start_ms + chunk_len_ms, total_duration_ms)
            chunk = audio[start_ms:end_ms]

            chunk_filename = f"chunk_{i:03d}_{start_ms // 1000}s_{end_ms // 1000}s.wav"
            chunk_filepath = output_dir / chunk_filename
            chunk.export(str(chunk_filepath), format="wav")

            chunks_info.append({
                "chunk_index": i,
                "file_path": str(chunk_filepath),
                "start_seconds": start_ms / 1000.0,
                "end_seconds": end_ms / 1000.0,
                "duration_seconds": len(chunk) / 1000.0
            })

        return chunks_info
