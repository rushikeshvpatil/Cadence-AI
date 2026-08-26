"use client";

import React, { useState } from "react";
import { TranscriptSegment } from "@/lib/types";
import { Check, X, Edit3 } from "lucide-react";

interface TranscriptViewProps {
  segments: TranscriptSegment[];
  currentTime: number;
  onSeek: (time: number) => void;
  onRenameSpeaker: (oldName: string, newName: string) => Promise<void>;
}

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
    <div className="space-y-4">
      {segments.length === 0 ? (
        <div className="py-12 text-center text-textSubtle text-xs font-sans">
          No dialogue segments registered in this transcript.
        </div>
      ) : (
        segments.map((seg, idx) => {
          const isActive = currentTime >= seg.start && currentTime <= seg.end;

          return (
            <div
              key={idx}
              className={`p-3 rounded-lg transition-all duration-150 relative ${
                isActive
                  ? "bg-surfaceHover border-l-2 border-l-accentAmber border-borderApp shadow-sm"
                  : "hover:bg-surfaceHover/50"
              }`}
            >
              {/* Speaker Header & Timestamp */}
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  {editingSpeaker === seg.speaker ? (
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveRename();
                          if (e.key === "Escape") setEditingSpeaker(null);
                        }}
                        className="px-2 py-0.5 text-xs bg-surfaceApp border border-borderHover rounded text-textMain focus:outline-none font-sans"
                        autoFocus
                      />
                      <button
                        onClick={handleSaveRename}
                        className="p-1 hover:text-accentSage text-textSubtle"
                        title="Save (Enter)"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setEditingSpeaker(null)}
                        className="p-1 hover:text-accentRose text-textSubtle"
                        title="Cancel (Esc)"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 group">
                      <span className="text-xs font-semibold text-textMain font-sans">
                        {seg.speaker}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartRename(seg.speaker);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-textSubtle hover:text-textMain transition-opacity"
                        title="Rename speaker"
                      >
                        <Edit3 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => onSeek(seg.start)}
                  className="text-[10px] font-mono text-textSubtle hover:text-textMain transition-colors"
                  title="Jump to audio"
                >
                  {formatTimestamp(seg.start)}
                </button>
              </div>

              {/* Spoken Text */}
              <p
                onClick={() => onSeek(seg.start)}
                className={`text-xs leading-relaxed cursor-pointer transition-colors font-sans ${
                  isActive ? "text-textMain font-normal" : "text-textMuted hover:text-textMain"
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
