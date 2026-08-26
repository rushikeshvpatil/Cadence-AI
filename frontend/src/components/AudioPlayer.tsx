"use client";

import React, { useRef, useState, useEffect } from "react";
import { Play, Pause, RotateCcw, RotateCw } from "lucide-react";

interface AudioPlayerProps {
  audioUrl?: string;
  totalDuration?: number;
  currentTime: number;
  onTimeUpdate: (time: number) => void;
  seekTime: number | null;
}

export default function AudioPlayer({
  audioUrl,
  totalDuration = 0,
  currentTime,
  onTimeUpdate,
  seekTime,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(totalDuration);
  const [playbackRate, setPlaybackRate] = useState(1);

  // Sync total duration from props
  useEffect(() => {
    if (totalDuration > 0) {
      setDuration(totalDuration);
    }
  }, [totalDuration]);

  // Handle external seek triggers (e.g. clicking transcript sentence)
  useEffect(() => {
    if (seekTime !== null && audioRef.current) {
      audioRef.current.currentTime = seekTime;
      if (!isPlaying) {
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    }
  }, [seekTime]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      onTimeUpdate(time);
    }
  };

  const skipSeconds = (seconds: number) => {
    if (audioRef.current) {
      const maxDur = duration || totalDuration || 100;
      audioRef.current.currentTime = Math.max(0, Math.min(maxDur, audioRef.current.currentTime + seconds));
    }
  };

  const cycleSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const nextSpeed = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const formatTime = (timeInSec: number) => {
    if (isNaN(timeInSec) || !isFinite(timeInSec)) return "00:00";
    const mins = Math.floor(timeInSec / 60);
    const secs = Math.floor(timeInSec % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const displayDuration = isFinite(duration) && duration > 0 ? duration : (totalDuration || 0);

  return (
    <div className="bg-surface border border-surfaceBorder rounded-2xl p-4 shadow-xl flex flex-col gap-3">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={() => {
            if (audioRef.current) {
              onTimeUpdate(audioRef.current.currentTime);
            }
          }}
          onLoadedMetadata={() => {
            if (audioRef.current && isFinite(audioRef.current.duration) && audioRef.current.duration > 0) {
              setDuration(audioRef.current.duration);
            }
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Progress Bar Slider */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-zinc-400 font-mono w-10 text-right">
          {formatTime(currentTime)}
        </span>
        <input
          type="range"
          min={0}
          max={displayDuration || 100}
          step={0.1}
          value={currentTime}
          onChange={handleSeek}
          className="flex-1 h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-primary hover:accent-primaryHover"
        />
        <span className="text-xs text-zinc-400 font-mono w-10">
          {formatTime(displayDuration)}
        </span>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <button
            onClick={() => skipSeconds(-5)}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-surfaceBorder/50 transition-colors"
            title="Rewind 5s"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-primary hover:bg-primaryHover text-white flex items-center justify-center shadow-lg shadow-primary/30 transition-all hover:scale-105"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            onClick={() => skipSeconds(5)}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-surfaceBorder/50 transition-colors"
            title="Fast Forward 5s"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={cycleSpeed}
          className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-surfaceBorder text-zinc-300 hover:text-white hover:bg-zinc-700 transition-colors"
        >
          {playbackRate}x
        </button>
      </div>
    </div>
  );
}
