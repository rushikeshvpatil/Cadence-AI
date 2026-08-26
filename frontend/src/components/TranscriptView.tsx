"use client";

import React, { useState } from "react";
import { TranscriptSegment } from "@/lib/types";
import { Edit2, Check, X, PlayCircle } from "lucide-react";

interface TranscriptViewProps {
  segments: TranscriptSegment[];
  currentTime: number;
  onSeek: (time: number) => void;
  onRenameSpeaker: (oldName: string, newName: string) => Promise<void>;
}

// Consistent speaker color palette
const SPEAKER_COLORS: { [key: string]: { bg: string; text: string; border: string } } = {
  "Speaker 0": { bg: "bg-indigo-500/10", text: "text-indigo-400", border: "border-indigo-500/30" },
  "Speaker 1": { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/30" },
  "Speaker 2": { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/30" },
  "Speaker 3": { bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/30" },
};

export default function TranscriptView({
  segments,
  currentTime,
  onSeek,
  onRenameSpeaker,
}: TranscriptViewProps) {
  const [editingSpeaker, setEditingSpeaker] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  const formatTimestamp = (timeInSec: number) => {
    const mins = Math.floor(timeInSec / 60);
    const secs = Math.floor(timeInSec % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStartRename = (speaker: string) => {
    setEditingSpeaker(speaker);
    setNewName(speaker);
  };

  const handleSaveRename = async () => {
    if (editingSpeaker && newName.trim() && newName !== editingSpeaker) {
      await onRenameSpeaker(editingSpeaker, newName.trim());
    }
    setEditingSpeaker(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {segments.length === 0 ? (
        <div className="text-center py-12 text-zinc-500 text-sm">
          No transcript available yet.
        </div>
      ) : (
        segments.map((seg, idx) => {
          const isActive = currentTime >= seg.start && currentTime <= seg.end;
          const colors = SPEAKER_COLORS[seg.speaker] || {
            bg: "bg-purple-500/10",
            text: "text-purple-400",
            border: "border-purple-500/30",
          };

          return (
            <div
              key={idx}
              className={`p-4 rounded-xl border transition-all duration-200 ${
                isActive
                  ? "bg-surfaceBorder/60 border-primary/60 shadow-md shadow-primary/5 translate-x-1"
                  : "bg-surface/50 border-surfaceBorder hover:border-zinc-700"
              }`}
            >
              {/* Speaker Header & Timestamp */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {editingSpeaker === seg.speaker ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="px-2 py-0.5 text-xs bg-zinc-800 border border-primary rounded text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        onClick={handleSaveRename}
                        className="p-1 hover:text-emerald-400 text-zinc-400"
                        title="Save"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingSpeaker(null)}
                        className="p-1 hover:text-rose-400 text-zinc-400"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 group">
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${colors.bg} ${colors.text} ${colors.border}`}
                      >
                        {seg.speaker}
                      </span>
                      <button
                        onClick={() => handleStartRename(seg.speaker)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-white transition-opacity"
                        title="Rename Speaker"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => onSeek(seg.start)}
                  className="flex items-center gap-1 text-xs font-mono text-zinc-400 hover:text-primary transition-colors"
                  title="Jump to audio"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>{formatTimestamp(seg.start)} - {formatTimestamp(seg.end)}</span>
                </button>
              </div>

              {/* Spoken Text */}
              <p
                onClick={() => onSeek(seg.start)}
                className={`text-sm leading-relaxed cursor-pointer transition-colors ${
                  isActive ? "text-white font-medium" : "text-zinc-300 hover:text-white"
                }`}
              >
                {seg.text}
              </p>
            </div>
          );
        })
      )}
    </div>
  );
}
