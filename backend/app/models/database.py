import sqlite3
import json
from pathlib import Path
from typing import List, Optional
from datetime import datetime

from app.config import settings
from app.models.schemas import (
    JobStatus,
    JobResponse,
    MeetingDetails,
    TranscriptSegment,
    MeetingMOM,
)

DB_PATH = settings.BASE_DIR / "cadence.db"


def get_db_connection():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """
    Initializes SQLite tables for persistent storage of jobs, meetings, transcripts, and MOM.
    Executes automatically on application startup.
    """
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # Meetings Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS meetings (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                audio_url TEXT,
                duration_seconds REAL DEFAULT 0.0,
                created_at TEXT NOT NULL,
                status TEXT NOT NULL,
                transcript_json TEXT DEFAULT '[]',
                mom_json TEXT DEFAULT NULL
            )
        """)

        # Jobs Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS jobs (
                job_id TEXT PRIMARY KEY,
                meeting_id TEXT,
                status TEXT NOT NULL,
                progress_percentage INTEGER DEFAULT 0,
                message TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                completed_at TEXT,
                error TEXT,
                FOREIGN KEY (meeting_id) REFERENCES meetings (id) ON DELETE CASCADE
            )
        """)
        conn.commit()


# --- Database CRUD Operations ---

def save_job(job: JobResponse):
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT OR REPLACE INTO jobs (
                job_id, meeting_id, status, progress_percentage, message, created_at, completed_at, error
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            job.job_id,
            job.meeting_id,
            job.status.value if isinstance(job.status, JobStatus) else job.status,
            job.progress_percentage,
            job.message,
            job.created_at.isoformat() if isinstance(job.created_at, datetime) else str(job.created_at),
            job.completed_at.isoformat() if isinstance(job.completed_at, datetime) else (str(job.completed_at) if job.completed_at else None),
            job.error
        ))
        conn.commit()


def get_job(job_id: str) -> Optional[JobResponse]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM jobs WHERE job_id = ?", (job_id,))
        row = cursor.fetchone()
        if not row:
            return None

        return JobResponse(
            job_id=row["job_id"],
            meeting_id=row["meeting_id"],
            status=JobStatus(row["status"]),
            progress_percentage=row["progress_percentage"],
            message=row["message"],
            created_at=datetime.fromisoformat(row["created_at"]) if row["created_at"] else datetime.utcnow(),
            completed_at=datetime.fromisoformat(row["completed_at"]) if row["completed_at"] else None,
            error=row["error"]
        )


def save_meeting(meeting: MeetingDetails):
    transcript_serialized = json.dumps([seg.model_dump() for seg in meeting.transcript])
    mom_serialized = json.dumps(meeting.mom.model_dump()) if meeting.mom else None

    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT OR REPLACE INTO meetings (
                id, title, original_filename, audio_url, duration_seconds, created_at, status, transcript_json, mom_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            meeting.id,
            meeting.title,
            meeting.original_filename,
            meeting.audio_url,
            meeting.duration_seconds,
            meeting.created_at.isoformat() if isinstance(meeting.created_at, datetime) else str(meeting.created_at),
            meeting.status.value if isinstance(meeting.status, JobStatus) else meeting.status,
            transcript_serialized,
            mom_serialized
        ))
        conn.commit()


def _row_to_meeting(row: sqlite3.Row) -> MeetingDetails:
    transcript_raw = json.loads(row["transcript_json"]) if row["transcript_json"] else []
    transcript = [TranscriptSegment(**seg) for seg in transcript_raw]

    mom = None
    if row["mom_json"]:
        mom_dict = json.loads(row["mom_json"])
        mom = MeetingMOM(**mom_dict)

    return MeetingDetails(
        id=row["id"],
        title=row["title"],
        original_filename=row["original_filename"],
        audio_url=row["audio_url"],
        duration_seconds=row["duration_seconds"],
        created_at=datetime.fromisoformat(row["created_at"]) if row["created_at"] else datetime.utcnow(),
        status=JobStatus(row["status"]),
        transcript=transcript,
        mom=mom
    )


def get_meeting(meeting_id: str) -> Optional[MeetingDetails]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM meetings WHERE id = ?", (meeting_id,))
        row = cursor.fetchone()
        if not row:
            return None
        return _row_to_meeting(row)


def list_meetings() -> List[MeetingDetails]:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM meetings ORDER BY created_at DESC")
        rows = cursor.fetchall()
        return [_row_to_meeting(row) for row in rows]


def rename_speaker_in_db(meeting_id: str, old_speaker: str, new_speaker: str) -> Optional[MeetingDetails]:
    meeting = get_meeting(meeting_id)
    if not meeting:
        return None

    for seg in meeting.transcript:
        if seg.speaker == old_speaker:
            seg.speaker = new_speaker

    save_meeting(meeting)
    return meeting


def update_mom_in_db(meeting_id: str, updated_mom: MeetingMOM) -> Optional[MeetingDetails]:
    meeting = get_meeting(meeting_id)
    if not meeting:
        return None

    meeting.mom = updated_mom
    save_meeting(meeting)
    return meeting
