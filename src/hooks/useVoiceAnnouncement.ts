"use client";

import { useEffect, RefObject, MutableRefObject, useCallback, useRef } from "react";

export function useVoiceAnnouncement(
  audioRef: RefObject<HTMLAudioElement | null>,
  videoRef: RefObject<HTMLVideoElement | null>,
  voiceQueueRef: MutableRefObject<string[]>,
  isVoicePlayingRef: MutableRefObject<boolean>
) {
  const processingRef = useRef(false);
  const speechSynthRef = useRef<SpeechSynthesis | null>(null);
  const voicesLoadedRef = useRef(false);

  // Initialize Web Speech API
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ('speechSynthesis' in window) {
      speechSynthRef.current = window.speechSynthesis;
      console.log("[Voice] ✅ Web Speech API available");

      // Load voices
      const loadVoices = () => {
        const voices = speechSynthRef.current?.getVoices() || [];
        if (voices.length > 0) {
          voicesLoadedRef.current = true;
          console.log(`[Voice] ✅ ${voices.length} voices loaded`);
          
          // Log all available voices for debugging
          console.log("[Voice] 📋 All available voices:");
          voices.forEach((voice, idx) => {
            console.log(`  ${idx + 1}. ${voice.name} (${voice.lang}) ${voice.default ? '⭐ DEFAULT' : ''}`);
          });
          
          // Highlight US English Female voices
          const usEnglishFemale = voices.filter(v => 
            v.lang === 'en-US' && 
            (v.name.toLowerCase().includes('female') || 
             v.name.toLowerCase().includes('zira') ||
             v.name.toLowerCase().includes('woman'))
          );
          
          if (usEnglishFemale.length > 0) {
            console.log("[Voice] 🎙️ US English Female voices found:");
            usEnglishFemale.forEach(v => console.log(`  ✓ ${v.name}`));
          } else {
            console.warn("[Voice] ⚠️ No US English Female voices found");
            const usEnglish = voices.filter(v => v.lang === 'en-US');
            if (usEnglish.length > 0) {
              console.log("[Voice] Available US English voices:");
              usEnglish.forEach(v => console.log(`  • ${v.name}`));
            }
          }
        }
      };

      loadVoices();
      
      if (speechSynthRef.current) {
        speechSynthRef.current.onvoiceschanged = loadVoices;
      }
    } else {
      console.error("[Voice] ❌ Web Speech API not supported in this browser");
    }
  }, []);

  // Audio Loading
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.load();
      console.log("[Voice] Audio element loaded");
    }
  }, [audioRef]);

  const playDingSound = useCallback(async (): Promise<void> => {
    return new Promise((resolve) => {
      if (videoRef.current) {
        videoRef.current.muted = true;
      }

      if (!audioRef.current || !audioRef.current.src || audioRef.current.error) {
        console.log("[Voice] Skipping ding (no audio file)");
        setTimeout(resolve, 300);
        return;
      }

      console.log("[Voice] 🔔 Starting ding sound...");
      audioRef.current.currentTime = 0;
      audioRef.current.volume = 1.0;
      
      const playPromise = audioRef.current.play();
      
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            console.log("[Voice] 🔔 Ding playing...");
          })
          .catch((err) => {
            console.warn("[Voice] Audio play failed:", err.message);
            resolve();
          });
      }

      // Extended timeout to ensure ding completes
      const timeoutId = setTimeout(() => {
        console.log("[Voice] 🔔 Ding timeout (max duration reached)");
        resolve();
      }, 3000);

      const handleEnded = () => {
        console.log("[Voice] 🔔 Ding sound completed");
        clearTimeout(timeoutId);
        // Add delay after ding before voice starts
        setTimeout(resolve, 500);
      };

      audioRef.current.addEventListener("ended", handleEnded, { once: true });
    });
  }, [audioRef, videoRef]);

  const playVoiceMessage = useCallback(async (message: string): Promise<void> => {
    return new Promise((resolve) => {
      if (!speechSynthRef.current) {
        console.error("[Voice] ❌ Speech synthesis not available");
        return resolve();
      }

      // Cancel any ongoing speech
      speechSynthRef.current.cancel();

      // Process message for clear pronunciation
      const clearerMessage = message
        .replace(/([A-Z])(\d)/g, "$1 $2")      // "A1" -> "A 1"
        .replace(/(\d)([A-Z])/g, "$1 $2")      // "1A" -> "1 A"
        .replace(/(\d)/g, "$1 ")               // Space between digits
        .replace(/\s+/g, " ")
        .trim();
      
      console.log(`[Voice] 🔊 Speaking: "${clearerMessage}"`);

      const utterance = new SpeechSynthesisUtterance(clearerMessage);
      
      // Configure voice settings
      const voices = speechSynthRef.current.getVoices();
      
      // Priority order for voice selection:
      // 1. US English Female voices (Microsoft Zira, Google US English Female, etc.)
      // 2. Any US English voice
      // 3. Any English voice
      // 4. Fallback to first available
      const preferredVoice = 
        voices.find(v => 
          v.lang === 'en-US' && 
          (v.name.toLowerCase().includes('female') || 
           v.name.toLowerCase().includes('zira') ||
           v.name.toLowerCase().includes('microsoft zira'))
        ) ||
        voices.find(v => 
          v.lang === 'en-US' && 
          (v.name.toLowerCase().includes('woman') || 
           v.name.toLowerCase().includes('google us english'))
        ) ||
        voices.find(v => 
          v.lang === 'en-US' && !v.name.toLowerCase().includes('male')
        ) ||
        voices.find(v => v.lang === 'en-US') ||
        voices.find(v => v.lang.startsWith('en-')) ||
        voices[0];

      if (preferredVoice) {
        utterance.voice = preferredVoice;
        console.log(`[Voice] 🎙️ Using voice: ${preferredVoice.name} (${preferredVoice.lang})`);
      } else {
        console.warn("[Voice] ⚠️ No preferred voice found, using default");
      }

      utterance.rate = 0.9;  // Slightly slower for clarity
      utterance.pitch = 1.1; // Slightly higher pitch for female voice
      utterance.volume = 1.0;

      let resolved = false;
      const safeResolve = () => {
        if (!resolved) {
          resolved = true;
          console.log("[Voice] ✅ Voice completed");
          resolve();
        }
      };

      const timeout = setTimeout(() => {
        console.warn("[Voice] ⏱️ Voice timeout");
        if (speechSynthRef.current) {
          speechSynthRef.current.cancel();
        }
        safeResolve();
      }, 15000);

      utterance.onstart = () => {
        console.log("[Voice] 🎙️ Started speaking");
      };

      utterance.onend = () => {
        console.log("[Voice] ✅ Finished speaking");
        clearTimeout(timeout);
        safeResolve();
      };

      utterance.onerror = (event) => {
        console.error("[Voice] ❌ Speech error:", event.error);
        clearTimeout(timeout);
        safeResolve();
      };

      try {
        speechSynthRef.current.speak(utterance);
      } catch (error) {
        console.error("[Voice] ❌ Exception during speak:", error);
        clearTimeout(timeout);
        safeResolve();
      }
    });
  }, []);

  const processQueue = useCallback(async () => {
    if (processingRef.current || isVoicePlayingRef.current) {
      console.log("[Voice] ⏸️ Already processing");
      return;
    }

    if (voiceQueueRef.current.length === 0) {
      console.log("[Voice] 📭 Queue empty, unmuting video");
      isVoicePlayingRef.current = false;
      processingRef.current = false;
      if (videoRef.current) {
        videoRef.current.muted = false;
      }
      return;
    }

    if (!speechSynthRef.current) {
      console.error("[Voice] ❌ Cannot process queue - Speech API not available");
      return;
    }

    processingRef.current = true;
    isVoicePlayingRef.current = true;

    const queueLength = voiceQueueRef.current.length;
    console.log(`[Voice] 📋 Processing queue (${queueLength} messages)`);

    const message = voiceQueueRef.current.shift();
    if (!message) {
      processingRef.current = false;
      isVoicePlayingRef.current = false;
      return;
    }

    try {
      console.log(`[Voice] 🎯 Processing: "${message}"`);
      
      if (videoRef.current) {
        videoRef.current.muted = true;
      }
      
      // ALWAYS play ding first (if available)
      if (audioRef.current && audioRef.current.src && !audioRef.current.error) {
        console.log("[Voice] 🔔 Playing ding sound first...");
        await playDingSound();
        console.log("[Voice] 🔔 Ding completed, starting voice announcement");
      } else {
        console.log("[Voice] ⚠️ No ding sound available, proceeding to voice");
        await new Promise(resolve => setTimeout(resolve, 300));
      }
      
      // Play voice message after ding
      await playVoiceMessage(message);
      console.log("[Voice] ✅ Voice announcement completed");
      
      // Pause after announcement before next ticket
      await new Promise(resolve => setTimeout(resolve, 800));
      
    } catch (error) {
      console.error("[Voice] ❌ Playback error:", error);
    }

    processingRef.current = false;
    isVoicePlayingRef.current = false;

    // Process next message
    if (voiceQueueRef.current.length > 0) {
      console.log(`[Voice] ➡️ Next message (${voiceQueueRef.current.length} remaining)`);
      setTimeout(() => processQueue(), 200);
    } else {
      console.log("[Voice] ✅ Queue finished, unmuting video");
      if (videoRef.current) {
        videoRef.current.muted = false;
      }
    }
  }, [playDingSound, playVoiceMessage, isVoicePlayingRef, voiceQueueRef, videoRef, audioRef]);

  // Global Listener
  useEffect(() => {
    const handlePlayVoice = () => {
      console.log("[Voice] 🎬 playVoice event received");
      console.log(`[Voice] 📊 Queue: ${voiceQueueRef.current.length} messages`);
      
      setTimeout(() => {
        processQueue();
      }, 100);
    };

    window.addEventListener("playVoice", handlePlayVoice);
    console.log("[Voice] 👂 Listener registered");
    
    return () => {
      window.removeEventListener("playVoice", handlePlayVoice);
    };
  }, [processQueue, voiceQueueRef]);
}