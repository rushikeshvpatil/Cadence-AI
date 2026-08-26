"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MeetingDetails } from "@/lib/types";
import { listMeetings } from "@/lib/api";
import { Mic, ArrowRight, Clock, Users, Calendar, Sparkles, Search, Filter } from "lucide-react";

export default function HomePage() {
  const [meetings, setMeetings] = useState<MeetingDetails[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listMeetings()
      .then((data) => setMeetings(data))
      .catch(() => setMeetings([]))
      .finally(() => setLoading(false));
  }, []);

  const filteredMeetings = meetings.filter((m) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = (m.mom?.title || m.title).toLowerCase().includes(query);
    const summaryMatch = (m.mom?.executive_summary || "").toLowerCase().includes(query);
    const transcriptMatch = (m.transcript || []).some((s) => s.text.toLowerCase().includes(query));
    return titleMatch || summaryMatch || transcriptMatch;
  });

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-surface to-background border border-surfaceBorder p-8 sm:p-12 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-xs font-semibold text-primary mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Multimodal Meeting Intelligence Engine</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl mx-auto leading-tight">
          Turn Speech into Actionable <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Meeting Intelligence</span>
        </h1>

        <p className="text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          Upload multi-speaker recordings or capture live microphone streams. Cadence AI transcribes, separates speakers, and synthesizes structured Minutes of Meeting with designated action items.
        </p>

        <div className="pt-2 flex items-center justify-center gap-4">
          <Link
            href="/upload"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-primary to-primaryHover text-white font-semibold text-sm shadow-xl shadow-primary/25 hover:shadow-primary/40 hover:scale-105 transition-all"
          >
            <Mic className="w-4 h-4" />
            <span>Process New Meeting</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      </section>

      {/* Recent Meetings Section with Search */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Meeting Vault</h2>
            <p className="text-xs text-zinc-400">Search and review past transcripts and synthesized minutes</p>
          </div>

          {/* Search Input */}
          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search transcripts, topics, tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-surface border border-surfaceBorder rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-surface/50 border border-surfaceBorder animate-pulse" />
            ))}
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="text-center py-16 bg-surface/30 border border-surfaceBorder rounded-2xl space-y-3">
            <Mic className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm text-zinc-400">
              {searchQuery ? "No meetings match your search query." : "No meetings processed yet."}
            </p>
            <Link
              href="/upload"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Upload your first recording →
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMeetings.map((meeting) => {
              const speakerCount = new Set(meeting.transcript?.map((s) => s.speaker)).size || 1;
              const actionItemCount = meeting.mom?.action_items?.length || 0;

              return (
                <Link
                  key={meeting.id}
                  href={`/meeting/${meeting.id}`}
                  className="group block p-5 rounded-2xl bg-surface border border-surfaceBorder hover:border-primary/50 shadow-lg hover:shadow-primary/5 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(meeting.created_at).toLocaleDateString()}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {meeting.status}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-primary transition-colors line-clamp-1">
                      {meeting.mom?.title || meeting.title}
                    </h3>

                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {meeting.mom?.executive_summary || "Audio transcript processed."}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-surfaceBorder/50 flex items-center justify-between text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {Math.round(meeting.duration_seconds)}s
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {speakerCount} Speaker{speakerCount > 1 ? "s" : ""}
                    </span>
                    <span className="font-semibold text-primary">
                      {actionItemCount} Action{actionItemCount === 1 ? "" : "s"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
