"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { MeetingDetails } from "@/lib/types";
import { listMeetings } from "@/lib/api";
import { getDisplayTitle, formatDuration, formatEditorialDate, formatTimeOfDay, getContextualAccent } from "@/lib/formatters";
import { Search, ArrowUpRight, Plus, Mic, Sparkles, Clock, Users } from "lucide-react";

export default function HomePage() {
  const [meetings, setMeetings] = useState<MeetingDetails[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "multi_speaker" | "has_actions">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listMeetings()
      .then((data) => setMeetings(data))
      .catch(() => setMeetings([]))
      .finally(() => setLoading(false));
  }, []);

  const totalDurationMin = useMemo(() => {
    const totalSec = meetings.reduce((acc, m) => acc + (m.duration_seconds || 0), 0);
    return Math.round(totalSec / 60);
  }, [meetings]);

  const totalActions = useMemo(() => {
    return meetings.reduce((acc, m) => acc + (m.mom?.action_items?.length || 0), 0);
  }, [meetings]);

  const filteredMeetings = useMemo(() => {
    return meetings.filter((m) => {
      const query = searchQuery.toLowerCase().trim();
      const displayTitle = getDisplayTitle(m).toLowerCase();
      const summaryMatch = (m.mom?.executive_summary || "").toLowerCase().includes(query);
      const transcriptMatch = (m.transcript || []).some((s) => s.text.toLowerCase().includes(query));
      const matchesSearch = !query || displayTitle.includes(query) || summaryMatch || transcriptMatch;

      if (!matchesSearch) return false;

      const speakerCount = new Set(m.transcript?.map((s) => s.speaker)).size || 1;
      const actionCount = m.mom?.action_items?.length || 0;

      if (activeFilter === "multi_speaker") return speakerCount > 1;
      if (activeFilter === "has_actions") return actionCount > 0;
      return true;
    });
  }, [meetings, searchQuery, activeFilter]);

  return (
    <div className="space-y-6 pb-20 w-full font-sans">
      {/* 1. Opening Archival Folio Header */}
      <section className="space-y-1.5 pt-1">
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-textMain font-normal tracking-tight">
          Everything worth remembering.
        </h1>
        <p className="text-xs sm:text-sm text-textMuted font-sans">
          Conversations, decisions, and moments — kept together.
        </p>

        {/* Archival Index Notation */}
        <div className="flex items-center gap-3 text-xs font-mono text-textSubtle pt-1">
          <span>{meetings.length.toString().padStart(2, "0")} ENTRIES</span>
          <span>•</span>
          <span>{totalDurationMin}M AUDIO LOGGED</span>
          <span>•</span>
          <span className="text-accentAmber font-medium">{totalActions.toString().padStart(2, "0")} ACTIONS</span>
        </div>
      </section>

      {/* 2. Proportional Search & Filter Control Bar */}
      <section className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
        {/* Search Field Growing Horizontally */}
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-textSubtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search conversations, decisions, people..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-surfaceApp border border-borderApp/60 rounded-md text-textMain placeholder-textSubtle focus:outline-none focus:border-borderHover transition-all"
          />
        </div>

        {/* Inline Compact Filters */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeFilter === "all"
                ? "bg-surfaceRaised border border-borderHover text-textMain font-semibold shadow-sm"
                : "text-textMuted hover:text-textMain"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveFilter("multi_speaker")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeFilter === "multi_speaker"
                ? "bg-surfaceRaised border border-borderHover text-textMain font-semibold shadow-sm"
                : "text-textMuted hover:text-textMain"
            }`}
          >
            Multi-speaker
          </button>
          <button
            onClick={() => setActiveFilter("has_actions")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeFilter === "has_actions"
                ? "bg-surfaceRaised border border-borderHover text-textMain font-semibold shadow-sm"
                : "text-textMuted hover:text-textMain"
            }`}
          >
            With actions
          </button>
        </div>
      </section>

      {/* 3. Archival Catalogue Entries (Quieter Borders, Spacious Editorial Breathing Room) */}
      <section className="space-y-3 pt-1">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-28 rounded-md bg-surfaceApp border border-borderApp/40 animate-pulse"
              />
            ))}
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-borderApp/50 rounded-md space-y-3 bg-surfaceApp/20">
            <Sparkles className="w-4 h-4 text-textSubtle mx-auto" />
            <p className="text-sm font-medium text-textMain">
              {searchQuery ? "No conversations match your search query." : "No recorded entries in archive."}
            </p>
            <p className="text-xs text-textMuted max-w-xs mx-auto">
              {searchQuery
                ? "Try searching for a different keyword, person, or date."
                : "Begin your personal archive by recording or importing a conversation."}
            </p>
            {!searchQuery && (
              <div className="pt-1">
                <Link
                  href="/upload"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-surfaceRaised border border-borderHover text-textMain hover:scale-[1.01] transition-all"
                >
                  <Plus className="w-3.5 h-3.5 text-accentAmber" />
                  <span>Record First Session</span>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMeetings.map((meeting, index) => {
              const displayTitle = getDisplayTitle(meeting);
              const speakerCount = new Set(meeting.transcript?.map((s) => s.speaker)).size || 1;
              const actionCount = meeting.mom?.action_items?.length || 0;
              const decisionCount = meeting.mom?.key_decisions?.length || 0;
              const accent = getContextualAccent(meeting);
              const entryIndex = (filteredMeetings.length - index).toString().padStart(2, "0");

              return (
                <Link
                  key={meeting.id}
                  href={`/meeting/${meeting.id}`}
                  className={`group block p-4 sm:p-4.5 rounded-md bg-surfaceApp border border-borderApp/50 ${accent.borderHover} hover:bg-surfaceRaised transition-all duration-150 relative overflow-hidden`}
                >
                  <div className="space-y-2">
                    {/* Top Row: Archival Index, Date, Time & Context Tag */}
                    <div className="flex items-center justify-between text-xs font-mono text-textSubtle">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-textSubtle tracking-wider font-semibold">
                          № {entryIndex}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-textMuted uppercase tracking-wider text-xs">
                          {formatEditorialDate(meeting.created_at)}
                        </span>
                        <span>•</span>
                        <span className="text-xs">{formatTimeOfDay(meeting.created_at)}</span>
                        <span>•</span>
                        <span className="text-xs font-serif italic text-textSubtle">
                          {accent.tag}
                        </span>
                      </div>

                      <div className="text-textSubtle group-hover:text-textMain transition-colors">
                        <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </div>

                    {/* Middle: Strong Editorial Title & 2-Line Synthesized Excerpt */}
                    <div className="space-y-0.5">
                      <h2 className="text-base sm:text-lg font-semibold text-textMain group-hover:text-accentAmber transition-colors tracking-tight">
                        {displayTitle}
                      </h2>

                      {meeting.mom?.executive_summary && (
                        <p className="text-xs sm:text-sm text-textMuted line-clamp-2 leading-relaxed font-sans">
                          {meeting.mom.executive_summary}
                        </p>
                      )}
                    </div>

                    {/* Bottom Hairline Rule & Archival Deliverables */}
                    <div className="pt-2 border-t border-borderApp/40 flex flex-wrap items-center justify-between gap-2 text-xs font-sans text-textSubtle">
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-textSubtle" />
                          {formatDuration(meeting.duration_seconds)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-textSubtle" />
                          {speakerCount} {speakerCount === 1 ? "speaker" : "speakers"}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-sans">
                        {decisionCount > 0 && (
                          <span className="text-accentAmber font-medium flex items-center gap-1">
                            <span>✦</span>
                            <span>{decisionCount} {decisionCount === 1 ? "decision" : "decisions"}</span>
                          </span>
                        )}

                        {actionCount > 0 && (
                          <span className="text-accentSage font-medium flex items-center gap-1">
                            <span>✓</span>
                            <span>{actionCount} {actionCount === 1 ? "action" : "actions"}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Quiet Archival Continuation */}
      <section className="pt-4 border-t border-borderApp/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <p className="font-medium text-textMain text-xs sm:text-sm">Continue the archive</p>
          <p className="text-xs text-textMuted">
            Record spoken dialogue or import existing audio recordings into your repository.
          </p>
        </div>

        <Link
          href="/upload"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md bg-surfaceRaised border border-borderHover text-xs font-medium text-textMain hover:scale-[1.01] transition-all shadow-sm whitespace-nowrap self-start sm:self-auto"
        >
          <Mic className="w-3.5 h-3.5 text-accentAmber" />
          <span>Open Studio</span>
        </Link>
      </section>
    </div>
  );
}
