from enum import Enum
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


class JobStatus(str, Enum):
    QUEUED = "QUEUED"
    NORMALIZING = "NORMALIZING"
    TRANSCRIBING = "TRANSCRIBING"
    DIARIZING = "DIARIZING"
    GENERATING_MOM = "GENERATING_MOM"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


# --- Audio & Job Models ---

class AudioMetadata(BaseModel):
    duration_seconds: float
    channels: int
    sample_rate: int
    file_size_bytes: int


class JobResponse(BaseModel):
    job_id: str
    status: JobStatus
    progress_percentage: int = 0
    message: str = "Job is queued"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    error: Optional[str] = None
    meeting_id: Optional[str] = None


class MeetingUploadResponse(BaseModel):
    meeting_id: str
    job_id: str
    original_filename: str
    status: JobStatus
    message: str = "Audio uploaded successfully and processing started"


# --- Transcript & MOM Models ---

class TranscriptSegment(BaseModel):
    speaker: str = "Speaker 0"
    start: float
    end: float
    text: str
    confidence: Optional[float] = None


class ActionItem(BaseModel):
    task: str = Field(description="The specific action to be performed")
    assignee: str = Field(default="Unassigned", description="Name of the person responsible, or 'Unassigned'")
    deadline: str = Field(default="Not specified", description="Deadline mentioned, or 'Not specified'")
    priority: str = Field(default="Medium", description="Priority level: High / Medium / Low")


class KeyDecision(BaseModel):
    decision: str = Field(description="The specific decision agreed upon")
    context: Optional[str] = Field(default=None, description="Brief background or rationale behind the decision")


class DiscussionTopic(BaseModel):
    topic: str = Field(description="Key agenda or discussion point")
    summary: str = Field(description="Summary of the discussion for this topic")
    speaker_contributions: Optional[List[str]] = Field(default_factory=list, description="Notable opinions or comments by speakers")


class MeetingMOM(BaseModel):
    title: str = Field(description="Professional, descriptive title for the meeting")
    executive_summary: str = Field(description="High-level 3 to 4 sentence executive overview of the meeting")
    topics: List[DiscussionTopic] = Field(default_factory=list, description="Key discussion topics covered")
    key_decisions: List[KeyDecision] = Field(default_factory=list, description="List of decisions finalized in the meeting")
    action_items: List[ActionItem] = Field(default_factory=list, description="Action items with assigned owners and deadlines")
    open_questions: List[str] = Field(default_factory=list, description="Unresolved questions, blockers, or next steps to follow up")


class MeetingDetails(BaseModel):
    id: str
    title: str
    original_filename: str
    audio_url: Optional[str] = None
    duration_seconds: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    status: JobStatus = JobStatus.QUEUED
    transcript: List[TranscriptSegment] = Field(default_factory=list)
    mom: Optional[MeetingMOM] = None
