"use client";

import React, { useState } from "react";
import { MeetingMOM, ActionItem } from "@/lib/types";
import { CheckCircle2, Circle, Clock, User, AlertCircle, FileText, CheckSquare, Target, HelpCircle } from "lucide-react";

interface MomDashboardProps {
  mom?: MeetingMOM;
  onUpdateMOM?: (updatedMom: MeetingMOM) => void;
}

export default function MomDashboard({ mom, onUpdateMOM }: MomDashboardProps) {
  const [activeTab, setActiveTab] = useState<"summary" | "actions" | "decisions" | "topics" | "questions">("summary");
  const [actionItems, setActionItems] = useState<ActionItem[]>(mom?.action_items || []);

  if (!mom) {
    return (
      <div className="bg-surface border border-surfaceBorder rounded-2xl p-8 text-center text-zinc-500">
        Minutes of Meeting (MOM) are currently being synthesized...
      </div>
    );
  }

  const toggleActionItem = (index: number) => {
    const updated = [...actionItems];
    updated[index].completed = !updated[index].completed;
    setActionItems(updated);

    if (onUpdateMOM && mom) {
      onUpdateMOM({ ...mom, action_items: updated });
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "high":
        return <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">High</span>;
      case "medium":
        return <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">Medium</span>;
      default:
        return <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">Low</span>;
    }
  };

  return (
    <div className="bg-surface border border-surfaceBorder rounded-2xl shadow-xl overflow-hidden flex flex-col">
      {/* Navigation Tabs */}
      <div className="flex border-b border-surfaceBorder bg-background/50 overflow-x-auto">
        <button
          onClick={() => setActiveTab("summary")}
          className={`flex items-center gap-2 px-5 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "summary"
              ? "border-primary text-white bg-surface/80"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Executive Summary</span>
        </button>

        <button
          onClick={() => setActiveTab("actions")}
          className={`flex items-center gap-2 px-5 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "actions"
              ? "border-primary text-white bg-surface/80"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>Action Items ({mom.action_items?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab("decisions")}
          className={`flex items-center gap-2 px-5 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "decisions"
              ? "border-primary text-white bg-surface/80"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Target className="w-4 h-4" />
          <span>Key Decisions ({mom.key_decisions?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab("topics")}
          className={`flex items-center gap-2 px-5 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "topics"
              ? "border-primary text-white bg-surface/80"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <AlertCircle className="w-4 h-4" />
          <span>Topics ({mom.topics?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab("questions")}
          className={`flex items-center gap-2 px-5 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === "questions"
              ? "border-primary text-white bg-surface/80"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Open Questions</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {/* Executive Summary Tab */}
        {activeTab === "summary" && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white tracking-tight">{mom.title}</h3>
            <p className="text-sm text-zinc-300 leading-relaxed bg-background/40 p-4 rounded-xl border border-surfaceBorder/50">
              {mom.executive_summary}
            </p>
          </div>
        )}

        {/* Action Items Matrix Tab */}
        {activeTab === "actions" && (
          <div className="space-y-3">
            {actionItems.length === 0 ? (
              <p className="text-sm text-zinc-500 italic">No explicit action items extracted.</p>
            ) : (
              actionItems.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => toggleActionItem(idx)}
                  className={`p-3.5 rounded-xl border flex items-start gap-3.5 cursor-pointer transition-all ${
                    item.completed
                      ? "bg-surface/30 border-surfaceBorder opacity-60 line-through"
                      : "bg-background/40 border-surfaceBorder hover:border-zinc-700"
                  }`}
                >
                  <button className="mt-0.5 text-zinc-400 hover:text-primary">
                    {item.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>

                  <div className="flex-1">
                    <p className="text-sm font-medium text-zinc-200">{item.task}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-zinc-400">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-primary" />
                        <span>{item.assignee}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{item.deadline}</span>
                      </span>
                      {getPriorityBadge(item.priority)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Key Decisions Tab */}
        {activeTab === "decisions" && (
          <div className="space-y-3">
            {mom.key_decisions?.length === 0 ? (
              <p className="text-sm text-zinc-500 italic">No explicit decisions recorded.</p>
            ) : (
              mom.key_decisions?.map((dec, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-background/40 border border-surfaceBorder"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      ✓
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{dec.decision}</p>
                      {dec.context && (
                        <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{dec.context}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Discussion Topics Tab */}
        {activeTab === "topics" && (
          <div className="space-y-4">
            {mom.topics?.length === 0 ? (
              <p className="text-sm text-zinc-500 italic">No topic breakdown available.</p>
            ) : (
              mom.topics?.map((top, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-background/40 border border-surfaceBorder space-y-2"
                >
                  <h4 className="text-sm font-bold text-primary">{top.topic}</h4>
                  <p className="text-xs text-zinc-300 leading-relaxed">{top.summary}</p>
                  {top.speaker_contributions && top.speaker_contributions.length > 0 && (
                    <ul className="list-disc list-inside text-xs text-zinc-400 pl-2 space-y-1">
                      {top.speaker_contributions.map((c, cIdx) => (
                        <li key={cIdx}>{c}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Open Questions Tab */}
        {activeTab === "questions" && (
          <div className="space-y-2.5">
            {mom.open_questions?.length === 0 ? (
              <p className="text-sm text-zinc-500 italic">No open questions or unresolved blockers.</p>
            ) : (
              mom.open_questions?.map((q, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-background/40 border border-surfaceBorder flex items-center gap-2.5 text-xs text-zinc-300"
                >
                  <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{q}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
