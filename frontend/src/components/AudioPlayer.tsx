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

  useEffect(() => {
    if (totalDuration > 0) {
      setDuration(totalDuration);
    }
  }, [totalDuration]);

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
    <div className="bg-surfaceApp border border-borderApp rounded-xl p-3.5 flex flex-col gap-2.5 shadow-sm">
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

      {/* Progress Track & Timecode */}
      <div className="flex items-center gap-3">
        <span className="text-[10px] text-textSubtle font-mono w-9 text-right">
          {formatTime(currentTime)}
        </span>

        <input
          type="range"
          min={0}
          max={displayDuration || 100}
          step={0.1}
          value={currentTime}
          onChange={handleSeek}
          className="flex-1 h-1 bg-surfaceHover rounded-full appearance-none cursor-pointer accent-accentAmber"
        />

        <span className="text-[10px] text-textSubtle font-mono w-9">
          {formatTime(displayDuration)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between pt-0.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => skipSeconds(-5)}
            className="p-1.5 rounded text-textSubtle hover:text-textMain transition-colors"
            title="Rewind 5s"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={togglePlay}
            className="w-7 h-7 rounded-full bg-surfaceHover border border-borderApp hover:border-borderHover text-textMain flex items-center justify-center transition-all shadow-sm"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5 fill-current" />}
          </button>

          <button
            onClick={() => skipSeconds(5)}
            className="p-1.5 rounded text-textSubtle hover:text-textMain transition-colors"
            title="Forward 5s"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={cycleSpeed}
          className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-surfaceHover border border-borderApp text-textMuted hover:text-textMain transition-colors"
        >
          {playbackRate}x
        </button>
      </div>
    </div>
  );
}
