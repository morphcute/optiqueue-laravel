// hooks/useVideoPlayer.ts
"use client";

import { useEffect, RefObject } from "react";
import { Video } from "@/types/queue";

export function useVideoPlayer(
  videoRef: RefObject<HTMLVideoElement | null>,
  videos: Video[],
  currentVideoIndex: number,
  setCurrentVideoIndex: (index: number) => void,
  videoVolume: number,
  layoutKey: string,
) {
  // Keep volume in sync
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = videoVolume / 100;
    }
  }, [videoVolume, videoRef]);

  // Main video player logic
  useEffect(() => {
    if (!videoRef.current || videos.length === 0) {
      console.log("[VideoPlayer] ⚠️ No video element or no videos available");
      return;
    }

    const videoElement = videoRef.current;
    const currentVideo = videos[currentVideoIndex];
    
    if (!currentVideo) {
      console.log("[VideoPlayer] ⚠️ No current video at index", currentVideoIndex);
      return;
    }

    // Prepare video URL
    let videoUrl = currentVideo.url;
    if (!videoUrl.startsWith("http") && !videoUrl.startsWith("/")) {
      videoUrl = "/" + videoUrl;
    }

    console.log(`[VideoPlayer] 🎬 Loading video ${currentVideoIndex + 1}/${videos.length}: ${currentVideo.title}`);
    console.log(`[VideoPlayer] 📹 URL: ${videoUrl}`);

    videoElement.src = videoUrl;

    // Set volume
    const savedVolume = localStorage.getItem("videoVolume");
    videoElement.volume = savedVolume
      ? parseInt(savedVolume) / 100
      : videoVolume / 100;

    const handleCanPlay = () => {
      console.log("[VideoPlayer] ✅ Video can play, starting playback");
      videoElement.play().catch((err) => {
        console.error("[VideoPlayer] ❌ Autoplay error:", err);
      });
    };

    const handleEnded = () => {
      console.log("[VideoPlayer] 🏁 Video ended");
      
      if (videos.length > 1) {
        // Multiple videos - loop through playlist
        const nextIndex = (currentVideoIndex + 1) % videos.length;
        console.log(`[VideoPlayer] ⏭️ Moving to next video: ${nextIndex + 1}/${videos.length}`);
        setCurrentVideoIndex(nextIndex);
      } else if (videos.length === 1) {
        // Single video - loop it
        console.log("[VideoPlayer] 🔁 Looping single video");
        videoElement.currentTime = 0;
        videoElement.play().catch((err) => {
          console.error("[VideoPlayer] ❌ Loop playback error:", err);
        });
      }
    };

    const handleError = (e: Event) => {
      console.error("[VideoPlayer] ❌ Video error:", e);
    };

    videoElement.addEventListener("canplay", handleCanPlay);
    videoElement.addEventListener("ended", handleEnded);
    videoElement.addEventListener("error", handleError);

    videoElement.load();

    return () => {
      videoElement.removeEventListener("canplay", handleCanPlay);
      videoElement.removeEventListener("ended", handleEnded);
      videoElement.removeEventListener("error", handleError);
    };
  }, [videos, currentVideoIndex, videoRef, setCurrentVideoIndex, layoutKey]);
}