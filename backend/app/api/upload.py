import uuid
import shutil
from pathlib import Path
from datetime import datetime
from typing import Dict, Optional, List
from pydantic import BaseModel
from fastapi import APIRouter, UploadFile, File, BackgroundTasks, HTTPException, status

from app.config import settings
from app.models.schemas import (
    JobStatus,
    JobResponse,
    MeetingUploadResponse,
    MeetingDetails,
    MeetingMOM,
)
from app.models.database import (
    save_job,
    get_job,
    save_meeting,
    get_meeting as db_get_meeting,
    list_meetings as db_list_meetings,
    rename_speaker_in_db,
    update_mom_in_db,
)
from app.services.audio_processor import AudioProcessor
from app.services.transcription import TranscriptionService
from app.services.diarization import DiarizationService
from app.services.alignment import AlignmentEngine
from app.services.mom_extractor import MOMExtractorService

router = APIRouter(prefix="/api", tags=["Audio, Diarization & MOM"])

ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".webm", ".ogg", ".flac"}


def process_audio_pipeline(job_id: str, meeting_id: str, raw_audio_path: Path):
    """
    End-to-End Background Pipeline with Persistent SQLite State:
    1. Normalization -> 16kHz Mono WAV
    2. Transcription -> Faster-Whisper
    3. Diarization -> PyAnnote Community-1
    4. Alignment -> Temporal Overlap Alignment
    5. Extraction -> LLM Structured MOM (Groq / Pydantic)
    """
    job = get_job(job_id)
    meeting = db_get_meeting(meeting_id)
    if not job or not meeting:
        return

    try:
        # Step 1: Normalization
        job.status = JobStatus.NORMALIZING
        job.progress_percentage = 15
        job.message = "Normalizing audio format to 16kHz Mono WAV..."
        save_job(job)

        normalized_wav_path = settings.TEMP_DIR / f"{meeting_id}_16k.wav"
        norm_result = AudioProcessor.normalize_to_wav(raw_audio_path, normalized_wav_path)
        meeting.duration_seconds = norm_result["duration_seconds"]
        save_meeting(meeting)

        # Step 2: Speech-to-Text Transcription (Faster-Whisper)
        job.status = JobStatus.TRANSCRIBING
        job.progress_percentage = 35
        job.message = "Transcribing speech with millisecond timestamps..."
        save_job(job)

        transcription_result = TranscriptionService.transcribe(normalized_wav_path)
        raw_segments = transcription_result["segments"]

        # Step 3: Speaker Diarization (PyAnnote Community-1)
        job.status = JobStatus.DIARIZING
        job.progress_percentage = 60
        job.message = "Running PyAnnote Community-1 speaker diarization..."
        save_job(job)

        speaker_turns = DiarizationService.diarize(normalized_wav_path)

        # Step 4: Timestamp Alignment
        aligned_segments = AlignmentEngine.align_segments(raw_segments, speaker_turns)
        meeting.transcript = aligned_segments
        save_meeting(meeting)

        # Step 5: LLM Structured MOM Extraction (Groq)
        job.status = JobStatus.GENERATING_MOM
        job.progress_percentage = 80
        job.message = "Synthesizing structured Minutes of Meeting (MOM)..."
        save_job(job)

        mom_output = MOMExtractorService.extract_mom(aligned_segments, meeting.title)
        meeting.mom = mom_output

        # Pipeline Complete!
        job.status = JobStatus.COMPLETED
        job.progress_percentage = 100
        job.message = "Meeting analyzed, diarized, and MOM generated successfully."
        job.completed_at = datetime.utcnow()
        meeting.status = JobStatus.COMPLETED

        save_job(job)
        save_meeting(meeting)

    except Exception as e:
        job.status = JobStatus.FAILED
        job.progress_percentage = 0
        job.error = str(e)
        job.message = f"Pipeline execution failed: {str(e)}"
        save_job(job)

        meeting.status = JobStatus.FAILED
        save_meeting(meeting)


@router.post("/upload", response_model=MeetingUploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_audio(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """
    Upload an audio file (.mp3, .wav, .m4a, .webm, .ogg) for asynchronous processing with SQLite persistence.
    """
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{file_ext}'. Allowed formats: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    meeting_id = str(uuid.uuid4())
    job_id = str(uuid.uuid4())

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

    job = JobResponse(
        job_id=job_id,
        meeting_id=meeting_id,
        status=JobStatus.QUEUED,
        progress_percentage=5,
        message="Audio received. Queued for processing."
    )
    save_job(job)

    clean_title = Path(file.filename).stem.replace("_", " ").replace("-", " ").title()
    meeting = MeetingDetails(
        id=meeting_id,
        title=f"{clean_title}",
        original_filename=file.filename,
        audio_url=f"/uploads/{saved_filename}",
        status=JobStatus.QUEUED
    )
    save_meeting(meeting)

    # Dispatch background worker
    background_tasks.add_task(process_audio_pipeline, job_id, meeting_id, saved_filepath)

    return MeetingUploadResponse(
        meeting_id=meeting_id,
        job_id=job_id,
        original_filename=file.filename,
        status=JobStatus.QUEUED,
        message="Audio uploaded and full intelligence pipeline started."
    )


@router.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job_status(job_id: str):
    """
    Poll the current processing status and progress percentage from SQLite.
    """
    job = get_job(job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Job '{job_id}' not found"
        )
    return job


@router.get("/meetings/{meeting_id}", response_model=MeetingDetails)
async def get_meeting_endpoint(meeting_id: str):
    """
    Fetch meeting details, diarized transcript, and generated MOM from SQLite.
    """
    meeting = db_get_meeting(meeting_id)
    if not meeting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meeting '{meeting_id}' not found"
        )
    return meeting


@router.get("/meetings", response_model=List[MeetingDetails])
async def list_meetings_endpoint():
    """
    List all processed meetings from SQLite in reverse chronological order.
    """
    return db_list_meetings()


class RenameSpeakerRequest(BaseModel):
    old_speaker: str
    new_speaker: str


@router.post("/meetings/{meeting_id}/rename-speaker", response_model=MeetingDetails)
async def rename_speaker_endpoint(meeting_id: str, request: RenameSpeakerRequest):
    """
    Relabel a speaker across the transcript and persist in SQLite.
    """
    updated_meeting = rename_speaker_in_db(meeting_id, request.old_speaker, request.new_speaker)
    if not updated_meeting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meeting '{meeting_id}' not found"
        )
    return updated_meeting


@router.put("/meetings/{meeting_id}/mom", response_model=MeetingDetails)
async def update_meeting_mom_endpoint(meeting_id: str, updated_mom: MeetingMOM):
    """
    Save user edits to the Meeting MOM in SQLite.
    """
    updated_meeting = update_mom_in_db(meeting_id, updated_mom)
    if not updated_meeting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Meeting '{meeting_id}' not found"
        )
    return updated_meeting
