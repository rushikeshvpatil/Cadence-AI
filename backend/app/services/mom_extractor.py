import json
from typing import List, Optional
from groq import Groq

from app.config import settings
from app.models.schemas import TranscriptSegment, MeetingMOM, ActionItem, KeyDecision, DiscussionTopic


class MOMExtractorService:
    """
    Extracts structured, hallucination-free Minutes of Meeting (MOM),
    key decisions, discussion topics, and action-item matrices using Groq LLM.
    """

    SYSTEM_PROMPT = """You are an expert executive meeting secretary and technical project manager.
Your task is to analyze a multi-speaker meeting transcript and extract structured, actionable Minutes of Meeting (MOM).

CRITICAL EXTRACTION GUIDELINES:
1. Grounded & Fact-Based: Only extract information explicitly stated or firmly agreed upon. Do NOT hallucinate names, dates, or tasks.
2. Action Items: Extract concrete deliverables. Identify the explicit owner/assignee, deadline (e.g. 'by Friday', 'by end of week', or 'Not specified'), and priority ('High', 'Medium', 'Low').
3. Key Decisions: Extract firm decisions made during the discussion, along with brief context.
4. Executive Summary: Provide a 3-4 sentence high-level executive overview summarizing the primary purpose and outcome.
5. Structure: You MUST return a strictly valid JSON object adhering precisely to the specified schema.
"""

    # Primary and fallback model candidates on Groq
    GROQ_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.6-27b", "groq/compound-mini"]

    @staticmethod
    def format_transcript_text(segments: List[TranscriptSegment]) -> str:
        """
        Formats transcript segments into a clean, timestamped dialogue script.
        """
        formatted_lines = []
        for seg in segments:
            start_min = int(seg.start // 60)
            start_sec = int(seg.start % 60)
            end_min = int(seg.end // 60)
            end_sec = int(seg.end % 60)
            timestamp = f"[{start_min:02d}:{start_sec:02d} - {end_min:02d}:{end_sec:02d}]"
            formatted_lines.append(f"{timestamp} {seg.speaker}: {seg.text}")
        return "\n".join(formatted_lines)

    @classmethod
    def extract_mom(cls, segments: List[TranscriptSegment], meeting_title: Optional[str] = None) -> MeetingMOM:
        """
        Extracts structured MeetingMOM from transcript segments using Groq API.
        """
        if not segments:
            return MeetingMOM(
                title=meeting_title or "Untitled Meeting",
                executive_summary="No speech detected in this recording.",
                topics=[],
                key_decisions=[],
                action_items=[],
                open_questions=[]
            )

        transcript_text = cls.format_transcript_text(segments)

        # If Groq API key is present, run LLM structured extraction
        if settings.GROQ_API_KEY and settings.GROQ_API_KEY.startswith("gsk_"):
            client = Groq(api_key=settings.GROQ_API_KEY)

            prompt = f"""Here is the meeting transcript:
----------------------------------------
{transcript_text}
----------------------------------------

Return a strict JSON object matching this exact structure:
{{
  "title": "{meeting_title or 'Descriptive Meeting Title'}",
  "executive_summary": "Comprehensive 3-4 sentence executive overview of what occurred.",
  "topics": [
    {{
      "topic": "Topic Name",
      "summary": "Summary of discussion",
      "speaker_contributions": ["Speaker 0 pointed out X", "Speaker 1 proposed Y"]
    }}
  ],
  "key_decisions": [
    {{
      "decision": "Explicit decision agreed upon",
      "context": "Context or reason"
    }}
  ],
  "action_items": [
    {{
      "task": "Specific task description",
      "assignee": "Name or Speaker label, or 'Unassigned'",
      "deadline": "Mentioned due date or 'Not specified'",
      "priority": "High/Medium/Low"
    }}
  ],
  "open_questions": [
    "Unresolved question or blocker"
  ]
}}
"""
            for model_name in cls.GROQ_MODELS:
                try:
                    response = client.chat.completions.create(
                        model=model_name,
                        messages=[
                            {"role": "system", "content": cls.SYSTEM_PROMPT},
                            {"role": "user", "content": prompt}
                        ],
                        response_format={"type": "json_object"},
                        temperature=0.2,
                        max_tokens=4096
                    )

                    raw_json_str = response.choices[0].message.content
                    data = json.loads(raw_json_str)

                    return MeetingMOM(
                        title=data.get("title", meeting_title or "Team Discussion"),
                        executive_summary=data.get("executive_summary", "Meeting discussion completed."),
                        topics=[
                            DiscussionTopic(
                                topic=t.get("topic", "General Discussion"),
                                summary=t.get("summary", ""),
                                speaker_contributions=t.get("speaker_contributions", [])
                            )
                            for t in data.get("topics", [])
                        ],
                        key_decisions=[
                            KeyDecision(
                                decision=d.get("decision", ""),
                                context=d.get("context", None)
                            )
                            for d in data.get("key_decisions", [])
                        ],
                        action_items=[
                            ActionItem(
                                task=a.get("task", ""),
                                assignee=a.get("assignee", "Unassigned"),
                                deadline=a.get("deadline", "Not specified"),
                                priority=a.get("priority", "Medium")
                            )
                            for a in data.get("action_items", [])
                        ],
                        open_questions=data.get("open_questions", [])
                    )

                except Exception as e:
                    print(f"[Warning] Failed MOM extraction with {model_name}: {e}")
                    continue

        # Heuristic fallback if LLM is unavailable
        return cls._heuristic_fallback_mom(segments, meeting_title)

    @staticmethod
    def _heuristic_fallback_mom(segments: List[TranscriptSegment], meeting_title: Optional[str]) -> MeetingMOM:
        """
        Rule-based fallback generating summary if LLM service is offline.
        """
        total_speakers = len(set(s.speaker for s in segments))
        all_text = " ".join(s.text for s in segments)
        snippet = all_text[:250] + ("..." if len(all_text) > 250 else "")

        return MeetingMOM(
            title=meeting_title or "Meeting Summary",
            executive_summary=f"Discussion involving {total_speakers} speaker(s). Preview: {snippet}",
            topics=[
                DiscussionTopic(
                    topic="Meeting Highlights",
                    summary="Full transcript recorded and synchronized.",
                    speaker_contributions=[]
                )
            ],
            key_decisions=[],
            action_items=[],
            open_questions=[]
        )
