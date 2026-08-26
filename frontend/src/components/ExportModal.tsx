"use client";

import React, { useState } from "react";
import { MeetingDetails } from "@/lib/types";
import { jsPDF } from "jspdf";
import { Download, Copy, Check, X, Mail } from "lucide-react";

interface ExportModalProps {
  meeting: MeetingDetails;
  isOpen: boolean;
  onClose: () => void;
}

export default function ExportModal({ meeting, isOpen, onClose }: ExportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const generateMarkdown = () => {
    const mom = meeting.mom;
    if (!mom) return `# ${meeting.title}\n\nTranscript available in Cadence.`;

    let md = `# Minutes of Meeting: ${mom.title}\n\n`;
    md += `**Date:** ${new Date(meeting.created_at).toLocaleDateString()} | **Duration:** ${Math.round(meeting.duration_seconds)}s\n\n`;
    md += `## 📋 Executive Summary\n${mom.executive_summary}\n\n`;

    if (mom.key_decisions?.length > 0) {
      md += `## 🎯 Key Decisions\n`;
      mom.key_decisions.forEach((d) => {
        md += `- **${d.decision}**${d.context ? `: ${d.context}` : ""}\n`;
      });
      md += `\n`;
    }

    if (mom.action_items?.length > 0) {
      md += `## ✅ Action Items\n`;
      mom.action_items.forEach((a) => {
        md += `- [ ] **${a.task}** (Owner: ${a.assignee}, Due: ${a.deadline})\n`;
      });
      md += `\n`;
    }

    if (mom.open_questions?.length > 0) {
      md += `## ❓ Open Questions\n`;
      mom.open_questions.forEach((q) => {
        md += `- ${q}\n`;
      });
      md += `\n`;
    }

    return md;
  };

  const handleCopyMarkdown = () => {
    const md = generateMarkdown();
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEmailMOM = () => {
    const subject = encodeURIComponent(`Minutes: ${meeting.mom?.title || meeting.title}`);
    const body = encodeURIComponent(generateMarkdown());
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const mom = meeting.mom;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(mom?.title || meeting.title, 14, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(`Cadence Archive | ${new Date(meeting.created_at).toLocaleDateString()}`, 14, 26);

    doc.setDrawColor(220);
    doc.line(14, 30, 196, 30);

    let y = 40;

    if (mom?.executive_summary) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(0);
      doc.text("Executive Summary", 14, y);
      y += 5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(60);
      const splitSummary = doc.splitTextToSize(mom.executive_summary, 180);
      doc.text(splitSummary, 14, y);
      y += splitSummary.length * 4.5 + 6;
    }

    if (mom?.key_decisions && mom.key_decisions.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(0);
      doc.text("Key Decisions", 14, y);
      y += 5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(60);
      mom.key_decisions.forEach((d) => {
        const text = `• ${d.decision}`;
        const splitText = doc.splitTextToSize(text, 180);
        doc.text(splitText, 14, y);
        y += splitText.length * 4.5 + 2;
      });
      y += 4;
    }

    if (mom?.action_items && mom.action_items.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(0);
      doc.text("Action Items", 14, y);
      y += 5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(60);
      mom.action_items.forEach((a) => {
        const line = `[ ] ${a.task} (${a.assignee} — Due: ${a.deadline})`;
        const splitLine = doc.splitTextToSize(line, 180);
        doc.text(splitLine, 14, y);
        y += splitLine.length * 4.5 + 2;
      });
    }

    doc.save(`${meeting.title.replace(/\s+/g, "_")}_MOM.pdf`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surfaceApp border border-borderApp rounded-xl max-w-xs w-full p-5 shadow-2xl space-y-4 font-sans">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-textMain">Export conversation</h3>
          <button onClick={onClose} className="text-textSubtle hover:text-textMain">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-2 pt-1 text-xs">
          <button
            onClick={handleExportPDF}
            className="p-2.5 rounded-lg border border-borderApp bg-surfaceHover hover:border-borderHover flex items-center gap-2.5 text-textMain transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-textMuted" />
            <span>Download PDF document</span>
          </button>

          <button
            onClick={handleCopyMarkdown}
            className="p-2.5 rounded-lg border border-borderApp bg-surfaceHover hover:border-borderHover flex items-center gap-2.5 text-textMain transition-all shadow-sm"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-accentSage" /> : <Copy className="w-3.5 h-3.5 text-textMuted" />}
            <span>{copied ? "Copied to clipboard" : "Copy Markdown"}</span>
          </button>

          <button
            onClick={handleEmailMOM}
            className="p-2.5 rounded-lg border border-borderApp bg-surfaceHover hover:border-borderHover flex items-center gap-2.5 text-textMain transition-all shadow-sm"
          >
            <Mail className="w-3.5 h-3.5 text-textMuted" />
            <span>Email minutes</span>
          </button>
        </div>
      </div>
    </div>
  );
}
