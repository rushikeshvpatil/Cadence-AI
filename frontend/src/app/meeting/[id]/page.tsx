"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { MeetingDetails, MeetingMOM } from "@/lib/types";
import { getMeeting, renameSpeaker, updateMeetingMOM } from "@/lib/api";
import { getDisplayTitle, formatDuration, formatEditorialDate } from "@/lib/formatters";
import AudioPlayer from "@/components/AudioPlayer";
import TranscriptView from "@/components/TranscriptView";
import MomDashboard from "@/components/MomDashboard";
import ExportModal from "@/components/ExportModal";
import { ArrowLeft, Share2, Sparkles, Clock, Users } from "lucide-react";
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
      .catch((err) => setError(err.message || "Failed to load entry"))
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
      <div className="space-y-6 animate-pulse py-8 max-w-6xl mx-auto">
        <div className="h-6 bg-surfaceApp rounded w-1/4" />
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-[500px] bg-surfaceApp rounded-2xl" />
          <div className="lg:col-span-5 h-[500px] bg-surfaceApp rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !meeting) {
    return (
      <div className="text-center py-20 space-y-4 max-w-4xl mx-auto">
        <p className="text-textMuted text-sm font-medium">{error || "Conversation not found in archive."}</p>
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-textMain hover:underline font-mono">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Conversations</span>
        </Link>
      </div>
    );
  }

  const displayTitle = getDisplayTitle(meeting);
  const speakerCount = new Set(meeting.transcript?.map((s) => s.speaker)).size || 1;

  return (
    <div className="space-y-8 pb-24 max-w-6xl mx-auto font-sans">
      {/* 1. Header with Breadcrumb & Prominent Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-borderApp">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-mono text-textSubtle">
            <Link href="/" className="hover:text-textMain transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" />
              <span>Conversations</span>
            </Link>
            <span>/</span>
            <span>{formatEditorialDate(meeting.created_at)}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-textMain tracking-tight">
            {displayTitle}
          </h1>

          <div className="flex items-center gap-3 text-xs font-mono text-textSubtle pt-0.5">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-textSubtle" />
              {formatDuration(meeting.duration_seconds)}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3 text-textSubtle" />
              {speakerCount} {speakerCount === 1 ? "speaker" : "speakers"}
            </span>
            <span>•</span>
            <span>{meeting.transcript?.length || 0} spoken segments</span>
          </div>
        </div>

        {/* Action Button */}
        <div>
          <button
            onClick={() => setIsExportOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surfaceRaised border border-borderApp hover:border-borderHover text-xs font-semibold text-textMain transition-all shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5 text-accentAmber" />
            <span>Export & Share</span>
          </button>
        </div>
      </div>

      {/* 2. Main Split Workspace: Screenplay Transcript (Left) + Intelligence Briefing (Right) */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Audio Player & Synced Dialogue Transcript (~58% width) */}
        <div className="lg:col-span-7 space-y-6">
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
            <div className="flex items-center justify-between pb-1 text-xs font-mono text-textSubtle">
              <span className="font-semibold uppercase tracking-wider">SPOKEN TRANSCRIPT</span>
              <span>Click sentence to jump</span>
            </div>

            <TranscriptView
              segments={meeting.transcript || []}
              currentTime={currentTime}
              onSeek={handleSeek}
              onRenameSpeaker={handleRenameSpeaker}
            />
          </div>
        </div>

        {/* Right Column: Structured MOM Intelligence Briefing (~42% width) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 pb-1 text-xs font-mono text-textSubtle">
            <Sparkles className="w-3.5 h-3.5 text-accentAmber" />
            <span className="font-semibold uppercase tracking-wider">SYNTHESIZED INTELLIGENCE</span>
          </div>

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
