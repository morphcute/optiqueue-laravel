// src/components/call/call-modal.tsx
"use client";

import { useState, useEffect } from "react";
import { Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX } from "lucide-react";

type CallStatus = "idle" | "calling" | "incoming" | "active" | "ended";

type CallModalProps = {
  isOpen: boolean;
  callStatus: CallStatus;
  callerName: string;
  callerInitial: string;
  onAnswer: () => void;
  onDecline: () => void;
  onEnd: () => void;
  onMuteToggle: () => void;
  onSpeakerToggle: () => void;
  isMuted: boolean;
  isSpeakerOn: boolean;
};

export function CallModal({
  isOpen,
  callStatus,
  callerName,
  callerInitial,
  onAnswer,
  onDecline,
  onEnd,
  onMuteToggle,
  onSpeakerToggle,
  isMuted,
  isSpeakerOn,
}: CallModalProps) {
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (callStatus === "active") {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  if (!isOpen) return null;

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Incoming Call UI
  if (callStatus === "incoming") {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-800 to-slate-900 p-8 shadow-2xl">
          <div className="flex flex-col items-center">
            {/* Green phone icon */}
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-600/20 ring-4 ring-emerald-600/30 animate-pulse">
              <Phone className="h-10 w-10 text-emerald-500" />
            </div>

            {/* Title and caller info */}
            <h2 className="mb-2 text-2xl font-bold text-white">Incoming Call</h2>
            <p className="text-slate-400">{callerName} is calling</p>

            {/* Action buttons */}
            <div className="mt-10 flex gap-6">
              {/* Decline button */}
              <button
                onClick={onDecline}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-all hover:scale-105 hover:bg-red-700 active:scale-95"
                aria-label="Decline call"
              >
                <PhoneOff className="h-7 w-7" />
              </button>

              {/* Answer button */}
              <button
                onClick={onAnswer}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition-all hover:scale-105 hover:bg-emerald-700 active:scale-95"
                aria-label="Answer call"
              >
                <Phone className="h-7 w-7" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Calling/Active Call UI
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black backdrop-blur-sm">
      <div className="flex h-full w-full flex-col items-center justify-between px-8 py-16">
        {/* Top section with avatar and name */}
        <div className="flex flex-col items-center">
          <div className="mb-6 flex h-32 w-32 items-center justify-center rounded-full bg-blue-600 text-5xl font-bold text-white shadow-2xl ring-8 ring-blue-600/30">
            {callerInitial}
          </div>
          <h2 className="mb-2 text-3xl font-bold text-white">{callerName}</h2>
          <p className="text-lg text-slate-300">
            {callStatus === "calling" ? "Calling..." : formatDuration(callDuration)}
          </p>
        </div>

        {/* Bottom controls */}
        <div className="flex gap-8">
          {/* Mute button */}
          <button
            onClick={onMuteToggle}
            className="flex flex-col items-center gap-2"
            aria-label={isMuted ? "Unmute" : "Mute"}
          >
            <div className={`flex h-16 w-16 items-center justify-center rounded-full transition-all hover:scale-105 ${
              isMuted ? "bg-red-600" : "bg-slate-800 hover:bg-slate-700"
            } text-white`}>
              {isMuted ? (
                <MicOff className="h-6 w-6" />
              ) : (
                <Mic className="h-6 w-6" />
              )}
            </div>
            <span className="text-sm text-white">Mute</span>
          </button>

          {/* End call button */}
          <button
            onClick={onEnd}
            className="flex flex-col items-center gap-2"
            aria-label="End call"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-all hover:scale-105 hover:bg-red-700 active:scale-95">
              <PhoneOff className="h-6 w-6" />
            </div>
            <span className="text-sm text-white">End</span>
          </button>

          {/* Speaker button */}
          <button
            onClick={onSpeakerToggle}
            className="flex flex-col items-center gap-2"
            aria-label={isSpeakerOn ? "Speaker off" : "Speaker on"}
          >
            <div className={`flex h-16 w-16 items-center justify-center rounded-full transition-all hover:scale-105 ${
              isSpeakerOn ? "bg-blue-600" : "bg-slate-800 hover:bg-slate-700"
            } text-white`}>
              {isSpeakerOn ? (
                <Volume2 className="h-6 w-6" />
              ) : (
                <VolumeX className="h-6 w-6" />
              )}
            </div>
            <span className="text-sm text-white">Speaker</span>
          </button>
        </div>
      </div>
    </div>
  );
}