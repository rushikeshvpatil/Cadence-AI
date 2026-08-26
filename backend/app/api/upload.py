import uuid
import shutil
from pathlib import Path
from datetime import datetime
from typing import Dict, Optional
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException, status

from app.config import settings
from app.models.schemas import (
    JobStatus,
    JobResponse,
    MeetingUploadResponse,
    MeetingDetails,
)
from app.services.audio_processor import AudioProcessor
from app.services.transcription import TranscriptionService

router = APIRouter(prefix="/api", tags=["Audio & Jobs"])

# In-memory stores (persisted to SQLite/JSON in Phase 4/5)
jobs_db: Dict[str, JobResponse] = {}
meetings_db: Dict[str, MeetingDetails] = {}

ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".webm", ".ogg", ".flac"}


def process_audio_pipeline(job_id: str, meeting_id: str, raw_audio_path: Path):
    """
    Background worker function executing the full audio pipeline.
    Step 1: Normalization to 16kHz Mono WAV.
    Step 2: Speech-to-Text Transcription with Faster-Whisper / Groq.
    Step 3: PyAnnote Diarization & Alignment (Phase 3).
    Step 4: LLM Structured MOM Extraction (Phase 4).
    """
    job = jobs_db.get(job_id)
    meeting = meetings_db.get(meeting_id)
    if not job or not meeting:
        return

    try:
        # Step 1: Normalization
        job.status = JobStatus.NORMALIZING
        job.progress_percentage = 15
        job.message = "Normalizing audio format to 16kHz Mono WAV..."

        normalized_wav_path = settings.TEMP_DIR / f"{meeting_id}_16k.wav"
        norm_result = AudioProcessor.normalize_to_wav(raw_audio_path, normalized_wav_path)

        meeting.duration_seconds = norm_result["duration_seconds"]
        job.progress_percentage = 35
        job.message = "Audio normalized. Starting speech transcription..."

        # Step 2: Speech Transcription (Phase 2)
        job.status = JobStatus.TRANSCRIBING
        job.progress_percentage = 40

        transcription_result = TranscriptionService.transcribe(normalized_wav_path)
        meeting.transcript = transcription_result["segments"]
        
        job.progress_percentage = 70
        job.message = f"Transcribed {len(meeting.transcript)} segments ({transcription_result.get('language', 'en')})."

        # Phase 3 & 4 will plug in here (Diarization & MOM Generation)
        # Mark as COMPLETED for current milestone
        job.status = JobStatus.COMPLETED
        job.progress_percentage = 100
        job.message = "Audio transcribed successfully."
        job.completed_at = datetime.utcnow()
        meeting.status = JobStatus.COMPLETED

    except Exception as e:
        job.status = JobStatus.FAILED
        job.progress_percentage = 0
        job.error = str(e)
        job.message = f"Processing failed: {str(e)}"
        meeting.status = JobStatus.FAILED


@router.post("/upload", response_model=MeetingUploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_audio(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """
    Upload an audio file (.mp3, .wav, .m4a, .webm, .ogg) for asynchronous processing.
    """
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{file_ext}'. Allowed formats: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # Generate unique IDs
    meeting_id = str(uuid.uuid4())
    job_id = str(uuid.uuid4())

    # Save uploaded raw file
    saved_filename = f"{meeting_id}{file_ext}"
    saved_filepath = settings.UPLOAD_DIR / saved_filename

    try:
        with open(saved_filepath, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save audio file: {str(e)}"
        )

    # Create Job & Meeting records
    job = JobResponse(
        job_id=job_id,
        meeting_id=meeting_id,
        status=JobStatus.QUEUED,
        progress_percentage=5,
        message="Audio received. Queued for normalization."
    )
    jobs_db[job_id] = job

    clean_title = Path(file.filename).stem.replace("_", " ").replace("-", " ").title()
    meeting = MeetingDetails(
        id=meeting_id,
        title=f"Meeting: {clean_title}",
        original_filename=file.filename,
        audio_url=f"/uploads/{saved_filename}",
        status=JobStatus.QUEUED
    )
    meetings_db[meeting_id] = meeting

    # Dispatch background worker task
    background_tasks.add_task(process_audio_pipeline, job_id, meeting_id, saved_filepath)

    return MeetingUploadResponse(
        meeting_id=meeting_id,
        job_id=job_id,
        original_filename=file.filename,
        status=JobStatus.QUEUED,
        message="Audio uploaded successfully and background processing initiated"
    )


@router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job_status(job_id: str):
    """
    Poll the current processing status and progress percentage of an audio job.
    """
    job = jobs_db.get(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job with ID '{job_id}' not found"
        )
    return job


@router.get("/meetings/{meeting_id}", response_model=MeetingDetails)
async def get_meeting(meeting_id: str):
    """
    Fetch meeting details, transcript, and generated MOM.
    """
    meeting = meetings_db.get(meeting_id)
    if not meeting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meeting with ID '{meeting_id}' not found"
        )
    return meeting


@router.get("/meetings", response_model=list[MeetingDetails])
async def list_meetings():
    """
    List all uploaded meetings.
    """
    return list(meetings_db.values())
