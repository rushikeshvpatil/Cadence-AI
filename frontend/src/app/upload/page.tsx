"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { uploadAudioFile, getJobStatus } from "@/lib/api";
import { Mic, Square, Upload, FileAudio, AlertCircle, ArrowLeft, Check, Sparkles } from "lucide-react";
import Link from "next/link";

export default function UploadPage() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<"record" | "upload">("record");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobMessage, setJobMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Live recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setError(null);
    }
  };

  const startLiveRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const recordedFile = new File([audioBlob], `recorded_conversation_${Date.now()}.webm`, { type: "audio/webm" });
        setSelectedFile(recordedFile);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordDuration(0);

      timerRef.current = setInterval(() => {
        setRecordDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      setError("Microphone permission was not granted in your browser.");
    }
  };

  const stopLiveRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const pollJobStatus = async (jobId: string, meetingId: string) => {
    const interval = setInterval(async () => {
      try {
        const job = await getJobStatus(jobId);
        setJobProgress(job.progress_percentage);
        setJobMessage(job.message);

        if (job.status === "COMPLETED") {
          clearInterval(interval);
          setTimeout(() => {
            router.push(`/meeting/${meetingId}`);
          }, 600);
        } else if (job.status === "FAILED") {
          clearInterval(interval);
          setIsUploading(false);
          setError(job.error || "Audio processing pipeline encountered an issue.");
        }
      } catch (err) {
        clearInterval(interval);
        setIsUploading(false);
        setError("Lost connection to processing server.");
      }
    }, 1500);
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;

    try {
      setIsUploading(true);
      setError(null);
      setJobProgress(5);
      setJobMessage("Uploading audio to processing server...");

      const response = await uploadAudioFile(selectedFile);
      pollJobStatus(response.job_id, response.meeting_id);
    } catch (err: any) {
      setIsUploading(false);
      setError(err.message || "Upload failed.");
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="max-w-lg mx-auto space-y-8 py-6 font-sans">
      {/* Back Link & Header */}
      <div className="space-y-1.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs text-textSubtle hover:text-textMain transition-colors font-mono"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Conversations</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-textMain">
          Record a conversation
        </h1>
        <p className="text-xs sm:text-sm text-textMuted font-sans">
          Capture live audio through your microphone or import an existing audio file.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-accentRose/10 border border-accentRose/20 text-accentRose text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="flex p-1 bg-surfaceApp border border-borderApp rounded-xl text-xs font-sans shadow-sm">
        <button
          onClick={() => { setActiveMode("record"); setSelectedFile(null); }}
          className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeMode === "record"
              ? "bg-surfaceRaised text-textMain font-semibold shadow-sm"
              : "text-textMuted hover:text-textMain"
          }`}
        >
          <Mic className="w-3.5 h-3.5 text-accentRose" />
          <span>Live Studio</span>
        </button>

        <button
          onClick={() => { setActiveMode("upload"); setSelectedFile(null); }}
          className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeMode === "upload"
              ? "bg-surfaceRaised text-textMain font-semibold shadow-sm"
              : "text-textMuted hover:text-textMain"
          }`}
        >
          <Upload className="w-3.5 h-3.5 text-accentAmber" />
          <span>File Import</span>
        </button>
      </div>

      {/* Studio Mode: Live Recording */}
      {activeMode === "record" && !isUploading && (
        <div className="p-8 sm:p-10 rounded-2xl bg-surfaceApp border border-borderApp space-y-8 text-center shadow-sm">
          {/* Status */}
          <div className="flex items-center justify-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isRecording ? "bg-accentRose animate-ping" : "bg-textSubtle"
              }`}
            />
            <span className="text-[10px] font-mono uppercase tracking-widest text-textSubtle">
              {isRecording ? "Capturing Spoken Dialogue" : "Studio Standby"}
            </span>
          </div>

          {/* Timecode */}
          <div className="space-y-1">
            <div className="font-mono text-5xl sm:text-6xl font-light text-textMain tracking-tight">
              {formatSeconds(recordDuration)}
            </div>
            <p className="text-xs text-textMuted font-sans">
              {isRecording ? "Microphone active. Speak naturally..." : "Press record when your discussion begins."}
            </p>
          </div>

          {/* Animated soundwave bars when recording */}
          {isRecording && (
            <div className="flex items-center justify-center gap-1.5 h-8">
              {[40, 75, 95, 60, 30, 85, 100, 50, 80, 45, 90, 65, 35, 70, 50].map((h, i) => (
                <span
                  key={i}
                  className="w-1 bg-accentRose rounded-full animate-pulse"
                  style={{
                    height: `${h}%`,
                    animationDelay: `${(i * 0.08).toFixed(2)}s`,
                    animationDuration: "0.7s",
                  }}
                />
              ))}
            </div>
          )}

          {/* Action Button */}
          <div className="flex justify-center">
            {isRecording ? (
              <button
                onClick={stopLiveRecording}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-accentRose hover:bg-rose-700 text-white font-semibold text-xs shadow-sm transition-all hover:scale-105"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Finish & Synthesize</span>
              </button>
            ) : (
              <button
                onClick={startLiveRecording}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-surfaceRaised border border-borderApp hover:border-borderHover text-textMain font-semibold text-xs transition-all shadow-sm hover:scale-105"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-accentRose" />
                <span>Start Recording</span>
              </button>
            )}
          </div>

          {selectedFile && !isRecording && (
            <div className="p-3 rounded-xl bg-accentSage/10 border border-accentSage/20 text-xs text-accentSage flex items-center justify-center gap-2 font-mono">
              <Check className="w-3.5 h-3.5" />
              <span>Captured ({formatSeconds(recordDuration)})</span>
            </div>
          )}
        </div>
      )}

      {/* Ingestion Mode: File Upload */}
      {activeMode === "upload" && !isUploading && (
        <div className="p-8 sm:p-10 rounded-2xl bg-surfaceApp border border-dashed border-borderApp text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-surfaceRaised border border-borderApp flex items-center justify-center mx-auto text-accentAmber">
            <FileAudio className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-textMain">
              {selectedFile ? selectedFile.name : "Select an audio recording"}
            </p>
            <p className="text-xs text-textSubtle font-mono">
              Supports .mp3, .wav, .m4a, .webm, .ogg (up to 100MB)
            </p>
          </div>

          <label className="inline-block px-4 py-2 rounded-xl bg-surfaceRaised border border-borderApp hover:border-borderHover text-xs font-semibold text-textMain cursor-pointer transition-all shadow-sm">
            <span>Browse Audio File</span>
            <input
              type="file"
              accept=".mp3,.wav,.m4a,.webm,.ogg,.flac"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      )}

      {/* Processing Pipeline Narrative Stepper */}
      {isUploading ? (
        <div className="p-6 rounded-2xl bg-surfaceApp border border-borderApp space-y-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-textSubtle uppercase tracking-widest text-[10px]">
              Processing Narrative
            </span>
            <span className="text-textMain font-semibold">{jobProgress}%</span>
          </div>

          <div className="w-full h-1.5 bg-surfaceHover rounded-full overflow-hidden">
            <div
              className="h-full bg-accentAmber transition-all duration-500 rounded-full"
              style={{ width: `${jobProgress}%` }}
            />
          </div>

          <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-mono text-textSubtle">
            <div className={jobProgress >= 15 ? "text-accentAmber font-semibold" : ""}>
              1. Normalize
            </div>
            <div className={jobProgress >= 35 ? "text-accentAmber font-semibold" : ""}>
              2. Transcribe
            </div>
            <div className={jobProgress >= 60 ? "text-accentAmber font-semibold" : ""}>
              3. Diarize
            </div>
            <div className={jobProgress >= 80 ? "text-accentAmber font-semibold" : ""}>
              4. Synthesize
            </div>
          </div>
        </div>
      ) : (
        selectedFile && (
          <button
            onClick={handleSubmit}
            className="w-full py-3 rounded-xl bg-surfaceRaised border border-borderHover text-textMain font-semibold text-xs transition-all shadow-sm hover:scale-[1.01]"
          >
            Process & Understand Conversation →
          </button>
        )
      )}
    </div>
  );
}
