"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { uploadAudioFile, getJobStatus } from "@/lib/api";
import { Upload, Mic, Square, Play, AlertCircle, Loader2, CheckCircle2, FileAudio } from "lucide-react";

export default function UploadPage() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<"upload" | "record">("upload");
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
        const recordedFile = new File([audioBlob], `live_meeting_${Date.now()}.webm`, { type: "audio/webm" });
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
      setError("Microphone access denied or not available in browser.");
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
          }, 1000);
        } else if (job.status === "FAILED") {
          clearInterval(interval);
          setIsUploading(false);
          setError(job.error || "Audio processing pipeline failed.");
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
      setJobMessage("Uploading audio file to server...");

      const response = await uploadAudioFile(selectedFile);
      pollJobStatus(response.job_id, response.meeting_id);
    } catch (err: any) {
      setIsUploading(false);
      setError(err.message || "Upload failed");
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Process New Meeting</h1>
        <p className="text-sm text-zinc-400">
          Upload an existing audio recording or record a live discussion directly.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 p-1 bg-surface border border-surfaceBorder rounded-2xl">
        <button
          onClick={() => { setActiveMode("upload"); setSelectedFile(null); }}
          className={`py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
            activeMode === "upload"
              ? "bg-primary text-white shadow-md shadow-primary/30"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>File Upload</span>
        </button>

        <button
          onClick={() => { setActiveMode("record"); setSelectedFile(null); }}
          className={`py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
            activeMode === "record"
              ? "bg-primary text-white shadow-md shadow-primary/30"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>Live Record</span>
        </button>
      </div>

      {/* Mode 1: File Upload */}
      {activeMode === "upload" && !isUploading && (
        <div className="border-2 border-dashed border-surfaceBorder hover:border-primary/50 bg-surface/40 rounded-3xl p-10 text-center space-y-4 transition-all">
          <div className="w-14 h-14 rounded-2xl bg-surfaceBorder flex items-center justify-center mx-auto text-primary">
            <FileAudio className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">
              {selectedFile ? selectedFile.name : "Drag and drop your audio recording"}
            </p>
            <p className="text-xs text-zinc-500">
              Supports .mp3, .wav, .m4a, .webm, .ogg (up to 100MB)
            </p>
          </div>

          <label className="inline-block px-5 py-2.5 rounded-xl bg-surfaceBorder hover:bg-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer transition-colors">
            <span>Browse Files</span>
            <input
              type="file"
              accept=".mp3,.wav,.m4a,.webm,.ogg,.flac"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      )}

      {/* Mode 2: Live Recording */}
      {activeMode === "record" && !isUploading && (
        <div className="bg-surface border border-surfaceBorder rounded-3xl p-10 text-center space-y-6">
          <div className="space-y-2">
            <div className="text-3xl font-mono font-bold text-white">
              {formatSeconds(recordDuration)}
            </div>
            <p className="text-xs text-zinc-400">
              {isRecording ? "Recording in progress..." : "Press record to capture meeting audio"}
            </p>
          </div>

          <div className="flex justify-center">
            {isRecording ? (
              <button
                onClick={stopLiveRecording}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm shadow-xl shadow-rose-600/30 transition-all hover:scale-105"
              >
                <Square className="w-4 h-4" />
                <span>Stop Recording</span>
              </button>
            ) : (
              <button
                onClick={startLiveRecording}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-primary hover:bg-primaryHover text-white font-semibold text-sm shadow-xl shadow-primary/30 transition-all hover:scale-105"
              >
                <Mic className="w-4 h-4" />
                <span>Start Recording</span>
              </button>
            )}
          </div>

          {selectedFile && !isRecording && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Recording captured ({selectedFile.name})</span>
            </div>
          )}
        </div>
      )}

      {/* Progress & Submit Button */}
      {isUploading ? (
        <div className="bg-surface border border-surfaceBorder rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-zinc-300 flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-primary animate-spin" />
              {jobMessage || "Processing audio..."}
            </span>
            <span className="font-mono text-primary">{jobProgress}%</span>
          </div>

          <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500 rounded-full"
              style={{ width: `${jobProgress}%` }}
            />
          </div>
        </div>
      ) : (
        selectedFile && (
          <button
            onClick={handleSubmit}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-primary to-primaryHover text-white font-bold text-sm shadow-xl shadow-primary/30 hover:scale-[1.02] transition-all"
          >
            Start Meeting Analysis & MOM Generation
          </button>
        )
      )}
    </div>
  );
}
