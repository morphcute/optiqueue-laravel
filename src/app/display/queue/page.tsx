// app/display/queue/page.tsx
"use client";

import { useRef, useEffect, useState } from "react";
import { useQueueDisplay } from "@/hooks/useQueueDisplay";
import { useVideoPlayer } from "@/hooks/useVideoPlayer";
import { useVoiceAnnouncement } from "@/hooks/useVoiceAnnouncement";
import { useCounterBreaks } from "@/hooks/useCounterBreaks";
import { useWeather } from "@/hooks/useWeather";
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
    playbackMode,
    newsItems,
    newsEnabled,
    voiceQueueRef,
    isVoicePlayingRef,
    refreshDisplayData,
  } = useQueueDisplay();

  const {
    isCounterOnBreak,
    getCounterBreakInfo,
    getBreakTimeRemaining,
  } = useCounterBreaks();

  const weather = useWeather();

  // 🚀 NEW: Track last called ticket for blinking (even on recalls)
  const [lastCalledParams, setLastCalledParams] = useState<{
    counterId: number;
    ticketNumber: string;
    timestamp: number;
  } | null>(null);

  useVideoPlayer(
    videoRef,
    videos,
    currentVideoIndex,
    setCurrentVideoIndex,
    videoVolume,
    displayLayout,
  );

  useVoiceAnnouncement(audioRef, videoRef, voiceQueueRef, isVoicePlayingRef);

  // 🚀 REAL-TIME LISTENER: Additional direct listener in page (backup/redundancy)
  useEffect(() => {
    let channel: BroadcastChannel;
    let isSubscribed = true;

    const handleTicketCalled = (event: MessageEvent) => {
      if (!isSubscribed) return;
      
      if (event.data.type === 'TICKET_CALLED') {
        const latency = Date.now() - (event.data.timestamp || Date.now());
        console.log(`[Page] 🔥 INSTANT UPDATE - Ticket called (latency: ${latency}ms)`);
        console.log('[Page] Ticket data:', event.data);
        
        // 🚀 Update last called params to trigger blink
        if (event.data.counterID) {
          setLastCalledParams({
            counterId: Number(event.data.counterID),
            ticketNumber: event.data.ticketNumber || "",
            timestamp: Date.now(),
          });
        }

        // 🚀 INSTANT REFRESH via hook's exposed function
        if (refreshDisplayData) {
          refreshDisplayData();
        }
      }
    };

    try {
      channel = new BroadcastChannel('ticket-called');
      channel.onmessage = handleTicketCalled;
      console.log('[Page] 🎯 Page-level real-time listener activated');
    } catch (err) {
      console.warn('[Page] BroadcastChannel not supported:', err);
    }

    return () => {
      isSubscribed = false;
      if (channel) {
        channel.close();
        console.log('[Page] Page-level listener deactivated');
      }
    };
  }, [refreshDisplayData]);

  // Debug: Log playback mode and videos
  useEffect(() => {
    console.log("[Page] 🎬 Playback Mode:", playbackMode);
    console.log("[Page] 📹 Videos:", videos.length, videos);
  }, [playbackMode, videos]);

  // Debug: Log when queue changes
  useEffect(() => {
    if (voiceQueueRef.current.length > 0) {
      console.log("[Page] 🔊 Voice queue updated:", voiceQueueRef.current);
    }
  }, [voiceQueueRef.current.length]);

  // Debug: Log when displayData changes
  useEffect(() => {
    console.log("[Page] 📊 Display data updated:", displayData);
  }, [displayData]);

  const layoutProps = {
    counters,
    displayData,
    videos,
    currentVideoIndex,
    departmentTickets,
    currentTime,
    videoRef,
    audioRef,
    isCounterOnBreak,
    getCounterBreakInfo,
    getBreakTimeRemaining,
    lastCalledParams,
    weather,
    newsItems,
    newsEnabled,
  };

  return (
    <div className="relative w-full h-full">
      {(() => {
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
      })()}
    </div>
  );
}
