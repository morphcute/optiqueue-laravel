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
  layoutKey: string, // "design1" | "design2" | ...
) {
  // keep volume in sync
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = videoVolume / 100;
    }
  }, [videoVolume, videoRef]);

  // (re)wire video whenever video list, index, or layout changes
  useEffect(() => {
    if (!videoRef.current || videos.length === 0) return;

    const videoElement = videoRef.current;
    const currentVideo = videos[currentVideoIndex];
    if (!currentVideo) return;

    let videoUrl = currentVideo.url;
    if (!videoUrl.startsWith("http") && !videoUrl.startsWith("/")) {
      videoUrl = "/" + videoUrl;
    }

    videoElement.src = videoUrl;

    const savedVolume = localStorage.getItem("videoVolume");
    videoElement.volume = savedVolume
      ? parseInt(savedVolume) / 100
      : videoVolume / 100;

    const handleCanPlay = () => {
      videoElement
        .play()
        .catch(() => {
          // ignore autoplay errors
        });
    };

    const handleEnded = () => {
      if (videos.length > 1) {
        setCurrentVideoIndex((currentVideoIndex + 1) % videos.length);
      } else if (videos.length === 1 && currentVideo.isLoop === 1) {
        videoElement.currentTime = 0;
        videoElement.play().catch(() => {});
      }
    };

    videoElement.addEventListener("canplay", handleCanPlay);
    videoElement.addEventListener("ended", handleEnded);

    videoElement.load();

    return () => {
      videoElement.removeEventListener("canplay", handleCanPlay);
      videoElement.removeEventListener("ended", handleEnded);
    };
  }, [videos, currentVideoIndex, videoRef, setCurrentVideoIndex, layoutKey]);
}
