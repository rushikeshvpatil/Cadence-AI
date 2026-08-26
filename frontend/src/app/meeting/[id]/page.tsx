"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { MeetingDetails, MeetingMOM } from "@/lib/types";
import { getMeeting, renameSpeaker, updateMeetingMOM } from "@/lib/api";
import AudioPlayer from "@/components/AudioPlayer";
import TranscriptView from "@/components/TranscriptView";
import MomDashboard from "@/components/MomDashboard";
import ExportModal from "@/components/ExportModal";
import { FileText, Download, Share2, Calendar, Clock, Users, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function MeetingWorkspacePage() {
  const params = useParams();
  const meetingId = params.id as string;

  const [meeting, setMeeting] = useState<MeetingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Audio synchronization state
  const [currentTime, setCurrentTime] = useState(0);
  const [seekTrigger, setSeekTrigger] = useState<number | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    if (!meetingId) return;

    getMeeting(meetingId)
      .then((data) => setMeeting(data))
      .catch((err) => setError(err.message || "Failed to load meeting"))
      .finally(() => setLoading(false));
  }, [meetingId]);

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    setSeekTrigger(time);
  };

  const handleRenameSpeaker = async (oldName: string, newName: string) => {
    if (!meeting) return;
    try {
      const updated = await renameSpeaker(meeting.id, oldName, newName);
      setMeeting(updated);
    } catch (err) {
      console.error("Failed to rename speaker", err);
    }
  };

  const handleUpdateMOM = async (updatedMOM: MeetingMOM) => {
    if (!meeting) return;
    try {
      const updated = await updateMeetingMOM(meeting.id, updatedMOM);
      setMeeting(updated);
    } catch (err) {
      console.error("Failed to update MOM", err);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-surface rounded-xl w-1/3" />
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="h-96 bg-surface rounded-2xl" />
          <div className="h-96 bg-surface rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !meeting) {
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-rose-400 font-semibold">{error || "Meeting not found"}</p>
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Meetings</span>
        </Link>
      </div>
    );
  }

  const speakerCount = new Set(meeting.transcript?.map((s) => s.speaker)).size || 1;

  return (
    <div className="space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-surfaceBorder">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Link href="/" className="hover:text-white transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Meetings</span>
            </Link>
            <span>/</span>
            <span className="font-mono text-zinc-500">{meeting.id.slice(0, 8)}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {meeting.mom?.title || meeting.title}
          </h1>

          <div className="flex items-center gap-4 text-xs text-zinc-400 pt-1">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              {new Date(meeting.created_at).toLocaleDateString()}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-zinc-400" />
              {Math.round(meeting.duration_seconds)} seconds
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-zinc-400" />
              {speakerCount} Speaker{speakerCount > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExportOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary to-primaryHover text-white font-semibold text-xs shadow-lg shadow-primary/25 hover:scale-105 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export MOM</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: 2-Column Split */}
      <div className="grid lg:grid-cols-2 gap-8 items-start">
        {/* Left Column: Audio Player & Synced Transcript */}
        <div className="space-y-6">
          <div className="sticky top-20 z-30 space-y-4">
            <AudioPlayer
              audioUrl={meeting.audio_url}
              totalDuration={meeting.duration_seconds}
              currentTime={currentTime}
              onTimeUpdate={setCurrentTime}
              seekTime={seekTrigger}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                Diarized Transcript ({meeting.transcript?.length || 0} segments)
              </h2>
              <span className="text-xs text-zinc-500">Click any sentence to seek audio</span>
            </div>

            <TranscriptView
              segments={meeting.transcript || []}
              currentTime={currentTime}
              onSeek={handleSeek}
              onRenameSpeaker={handleRenameSpeaker}
            />
          </div>
        </div>

        {/* Right Column: Structured MOM Dashboard */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
            Synthesized Intelligence
          </h2>

          <MomDashboard
            mom={meeting.mom}
            onUpdateMOM={handleUpdateMOM}
          />
        </div>
      </div>

      {/* Export Modal */}
      <ExportModal
        meeting={meeting}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
}
