"use client";

import React, { useState } from "react";
import { MeetingMOM, ActionItem } from "@/lib/types";
import { Check, Square, CheckSquare } from "lucide-react";

interface MomDashboardProps {
  mom?: MeetingMOM;
  onUpdateMOM?: (updatedMom: MeetingMOM) => void;
}

export default function MomDashboard({ mom, onUpdateMOM }: MomDashboardProps) {
  const [activeTab, setActiveTab] = useState<"summary" | "decisions" | "actions" | "topics" | "questions">("summary");
  const [actionItems, setActionItems] = useState<ActionItem[]>(mom?.action_items || []);

  if (!mom) {
    return (
      <div className="bg-surfaceApp border border-borderApp rounded-lg p-6 text-center text-textSubtle text-xs font-sans">
        Synthesizing conversation minutes...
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

  return (
    <div className="bg-surfaceApp border border-borderApp rounded-xl overflow-hidden flex flex-col font-sans shadow-sm">
      {/* Editorial Navigation Tabs */}
      <div className="flex border-b border-borderApp bg-surfaceHover/40 overflow-x-auto px-3 pt-2 gap-4 text-xs">
        <button
          onClick={() => setActiveTab("summary")}
          className={`pb-2 transition-all whitespace-nowrap ${
            activeTab === "summary"
              ? "text-textMain font-medium border-b-2 border-textMain"
              : "text-textMuted hover:text-textMain"
          }`}
        >
          Summary
        </button>

        <button
          onClick={() => setActiveTab("decisions")}
          className={`pb-2 transition-all whitespace-nowrap ${
            activeTab === "decisions"
              ? "text-textMain font-medium border-b-2 border-textMain"
              : "text-textMuted hover:text-textMain"
          }`}
        >
          Decisions ({mom.key_decisions?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab("actions")}
          className={`pb-2 transition-all whitespace-nowrap ${
            activeTab === "actions"
              ? "text-textMain font-medium border-b-2 border-textMain"
              : "text-textMuted hover:text-textMain"
          }`}
        >
          Actions ({mom.action_items?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab("topics")}
          className={`pb-2 transition-all whitespace-nowrap ${
            activeTab === "topics"
              ? "text-textMain font-medium border-b-2 border-textMain"
              : "text-textMuted hover:text-textMain"
          }`}
        >
          Topics
        </button>

        <button
          onClick={() => setActiveTab("questions")}
          className={`pb-2 transition-all whitespace-nowrap ${
            activeTab === "questions"
              ? "text-textMain font-medium border-b-2 border-textMain"
              : "text-textMuted hover:text-textMain"
          }`}
        >
          Questions
        </button>
      </div>

      {/* Tab Panels */}
      <div className="p-5">
        {/* Executive Summary */}
        {activeTab === "summary" && (
          <div className="space-y-3">
            <h3 className="font-serif text-base text-textMain font-normal tracking-tight">
              {mom.title}
            </h3>
            <p className="text-xs text-textMuted leading-relaxed">
              {mom.executive_summary}
            </p>
          </div>
        )}

        {/* Key Decisions */}
        {activeTab === "decisions" && (
          <div className="space-y-4">
            {mom.key_decisions?.length === 0 ? (
              <p className="text-xs text-textSubtle py-4">No formal decisions recorded.</p>
            ) : (
              mom.key_decisions?.map((dec, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-accentAmber shrink-0">
                      Decision
                    </span>
                    <p className="text-xs font-medium text-textMain leading-snug">
                      {dec.decision}
                    </p>
                  </div>
                  {dec.context && (
                    <p className="text-xs text-textMuted pl-14 leading-relaxed">
                      {dec.context}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Action Items */}
        {activeTab === "actions" && (
          <div className="space-y-3">
            {actionItems.length === 0 ? (
              <p className="text-xs text-textSubtle py-4">No action items extracted.</p>
            ) : (
              actionItems.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => toggleActionItem(idx)}
                  className={`flex items-start gap-2.5 cursor-pointer py-1.5 transition-all ${
                    item.completed ? "opacity-40 line-through" : ""
                  }`}
                >
                  <button className="mt-0.5 text-textSubtle hover:text-textMain">
                    {item.completed ? (
                      <CheckSquare className="w-3.5 h-3.5 text-accentSage" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-textSubtle" />
                    )}
                  </button>

                  <div className="flex-1 space-y-0.5">
                    <p className="text-xs text-textMain leading-snug">
                      {item.task}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] font-mono text-textSubtle">
                      <span>Owner: {item.assignee}</span>
                      <span>•</span>
                      <span>Due: {item.deadline}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Topics */}
        {activeTab === "topics" && (
          <div className="space-y-4">
            {mom.topics?.length === 0 ? (
              <p className="text-xs text-textSubtle py-4">No topic breakdown available.</p>
            ) : (
              mom.topics?.map((top, idx) => (
                <div key={idx} className="space-y-1">
                  <h4 className="text-xs font-semibold text-textMain">
                    {top.topic}
                  </h4>
                  <p className="text-xs text-textMuted leading-relaxed">{top.summary}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Questions */}
        {activeTab === "questions" && (
          <div className="space-y-2.5">
            {mom.open_questions?.length === 0 ? (
              <p className="text-xs text-textSubtle py-4">No unresolved questions.</p>
            ) : (
              mom.open_questions?.map((q, idx) => (
                <div key={idx} className="text-xs text-textMuted flex items-start gap-2">
                  <span className="text-accentAmber">•</span>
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
