"use client";

import { useEffect, RefObject, MutableRefObject } from "react";

export function useVoiceAnnouncement(
  audioRef: RefObject<HTMLAudioElement | null>,
  videoRef: RefObject<HTMLVideoElement | null>,
  voiceQueueRef: MutableRefObject<string[]>,
  isVoicePlayingRef: MutableRefObject<boolean>
) {
  // Load ResponsiveVoice script
  useEffect(() => {
    if ((window as any).responsiveVoice) return;
    const script = document.createElement("script");
    script.src =
      "https://code.responsivevoice.org/responsivevoice.js?key=z39BXOJ0";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, []);

  // Load audio element
  useEffect(() => {
    if (audioRef.current) audioRef.current.load();
  }, [audioRef]);

  const playDingSound = async (): Promise<void> =>
    new Promise((resolve) => {
      if (videoRef.current) videoRef.current.muted = true;

      if (!audioRef.current) {
        resolve();
        return;
      }

      audioRef.current.currentTime = 0;
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => resolve());
      }

      const timeoutId = setTimeout(resolve, 3000);

      const handleEnded = () => {
        clearTimeout(timeoutId);
        audioRef.current?.removeEventListener("ended", handleEnded);
        resolve();
      };

      audioRef.current.addEventListener("ended", handleEnded, {
        once: true,
      });
    });

  const playVoiceMessage = async (message: string): Promise<void> =>
    new Promise((resolve) => {
      const responsiveVoice = (window as any).responsiveVoice;
      if (!responsiveVoice) {
        resolve();
        return;
      }

      responsiveVoice.speak(message, "US English Female", {
        rate: 0.9,
        onend: resolve,
        onerror: () => resolve(),
      });
    });

  const playNextVoice = async () => {
    if (voiceQueueRef.current.length === 0) {
      isVoicePlayingRef.current = false;
      if (videoRef.current) {
        const savedVolume = localStorage.getItem("videoVolume");
        videoRef.current.muted = false;
        videoRef.current.volume = savedVolume ? parseInt(savedVolume) / 100 : 0.7;
      }
      return;
    }

    const message = voiceQueueRef.current.shift() || "";
    isVoicePlayingRef.current = true;

    try {
      await playDingSound();
      await playVoiceMessage(message);
      isVoicePlayingRef.current = false;
      playNextVoice();
    } catch {
      isVoicePlayingRef.current = false;
      if (videoRef.current) {
        const savedVolume = localStorage.getItem("videoVolume");
        videoRef.current.muted = false;
        videoRef.current.volume = savedVolume ? parseInt(savedVolume) / 100 : 0.7;
      }
      playNextVoice();
    }
  };

  // Listen for voice play events
  useEffect(() => {
    const handlePlayVoice = () => {
      if (!isVoicePlayingRef.current) playNextVoice();
    };

    window.addEventListener("playVoice", handlePlayVoice);
    return () => window.removeEventListener("playVoice", handlePlayVoice);
  }, []);
}
