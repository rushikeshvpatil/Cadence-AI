from typing import List, Dict, Any
from app.models.schemas import TranscriptSegment


class AlignmentEngine:
    """
    Algorithmic engine that merges Whisper speech timestamps with PyAnnote speaker intervals.
    Calculates temporal overlap matrices and stitches word-level / segment-level
    transcripts into unified, speaker-attributed dialogue blocks.
    """

    @staticmethod
    def calculate_overlap(start1: float, end1: float, start2: float, end2: float) -> float:
        """
        Calculates the duration of temporal overlap between two intervals in seconds.
        """
        overlap_start = max(start1, start2)
        overlap_end = min(end1, end2)
        return max(0.0, overlap_end - overlap_start)

    @classmethod
    def align_segments(
        cls,
        whisper_segments: List[TranscriptSegment],
        speaker_turns: List[Dict[str, Any]],
        merge_consecutive: bool = True
    ) -> List[TranscriptSegment]:
        """
        Aligns each Whisper transcript segment to the speaker turn with maximum overlap.
        Optionally merges consecutive segments by the same speaker.
        """
        if not whisper_segments:
            return []

        if not speaker_turns:
            return whisper_segments

        aligned_segments: List[TranscriptSegment] = []

        for seg in whisper_segments:
            best_speaker = "Speaker 0"
            max_overlap = 0.0
            min_distance = float("inf")
            closest_speaker = "Speaker 0"

            # 1. Find speaker turn with highest temporal overlap
            for turn in speaker_turns:
                t_start = turn["start"]
                t_end = turn["end"]
                t_speaker = turn["speaker"]

                overlap = cls.calculate_overlap(seg.start, seg.end, t_start, t_end)
                if overlap > max_overlap:
                    max_overlap = overlap
                    best_speaker = t_speaker

                # Track closest speaker if no direct overlap exists
                distance = min(abs(seg.start - t_end), abs(seg.end - t_start))
                if distance < min_distance:
                    min_distance = distance
                    closest_speaker = t_speaker

            # If overlap was found, use best speaker; otherwise fallback to closest in time
            assigned_speaker = best_speaker if max_overlap > 0.0 else closest_speaker

            aligned_segments.append(
                TranscriptSegment(
                    speaker=assigned_speaker,
                    start=seg.start,
                    end=seg.end,
                    text=seg.text,
                    confidence=seg.confidence
                )
            )

        if not merge_consecutive:
            return aligned_segments

        # 2. Merge consecutive segments from the same speaker if pause is short (< 2.5s)
        merged_segments: List[TranscriptSegment] = []
        for seg in aligned_segments:
            if not merged_segments:
                merged_segments.append(seg)
                continue

            prev = merged_segments[-1]
            pause_duration = seg.start - prev.end

            if prev.speaker == seg.speaker and pause_duration < 2.5:
                # Merge into previous segment
                prev.end = seg.end
                prev.text = f"{prev.text} {seg.text}".strip()
            else:
                merged_segments.append(seg)

        return merged_segments
