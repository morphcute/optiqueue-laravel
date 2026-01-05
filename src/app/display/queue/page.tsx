// app/display/queue/page.tsx
"use client";

import { useRef } from "react";
import { useQueueDisplay } from "@/hooks/useQueueDisplay";
import { useVideoPlayer } from "@/hooks/useVideoPlayer";
import { useVoiceAnnouncement } from "@/hooks/useVoiceAnnouncement";
import Design1Layout from "@/components/display/layouts/Design1Layout";
import Design2Layout from "@/components/display/layouts/Design2Layout";
import Design3Layout from "@/components/display/layouts/Design3Layout";
import Design4Layout from "@/components/display/layouts/Design4Layout";

export default function QueueDisplayPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const {
    counters,
    displayData,
    videos,
    currentVideoIndex,
    setCurrentVideoIndex,
    departmentTickets,
    currentTime,
    videoVolume,
    displayLayout,
    voiceQueueRef,
    isVoicePlayingRef,
  } = useQueueDisplay();

  // key that changes when layout changes
  const layoutKey = displayLayout;

  useVideoPlayer(
    videoRef,
    videos,
    currentVideoIndex,
    setCurrentVideoIndex,
    videoVolume,
    layoutKey,          // <— new arg
  );

  useVoiceAnnouncement(audioRef, videoRef, voiceQueueRef, isVoicePlayingRef);

  const layoutProps = {
    counters,
    displayData,
    videos,
    currentVideoIndex,
    departmentTickets,
    currentTime,
    videoRef,
    audioRef,
  };

  switch (displayLayout) {
    case "design1":
      return <Design1Layout {...layoutProps} />;
    case "design2":
      return <Design2Layout {...layoutProps} />;
    case "design3":
      return <Design3Layout {...layoutProps} />;
    case "design4":
      return <Design4Layout {...layoutProps} />;
    default:
      return <Design1Layout {...layoutProps} />;
  }
}
