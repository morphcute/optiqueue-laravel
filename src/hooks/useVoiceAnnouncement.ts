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
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesLoadedRef = useRef(false);
  const selectedVoiceUriRef = useRef<string | null>(null);

  // Initialize Web Speech API
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Load saved voice preference
    const savedVoice = localStorage.getItem("selectedVoiceURI");
    if (savedVoice) {
      selectedVoiceUriRef.current = savedVoice;
    }

    // Listen for voice changes from admin panel
    const channel = new BroadcastChannel("video-volume");
    channel.onmessage = (event) => {
      if (event.data.type === "VOICE_CHANGE" && event.data.voiceURI) {
        console.log(`[Voice] 🔄 Voice preference updated (Broadcast): ${event.data.voiceURI}`);
        selectedVoiceUriRef.current = event.data.voiceURI;
      }
    };

    // Listen for storage changes (cross-tab sync backup)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "selectedVoiceURI" && e.newValue) {
        console.log(`[Voice] 🔄 Voice preference updated (Storage): ${e.newValue}`);
        selectedVoiceUriRef.current = e.newValue;
      }
    };
    window.addEventListener("storage", handleStorageChange);

    if ('speechSynthesis' in window) {
      speechSynthRef.current = window.speechSynthesis;
      console.log("[Voice] ✅ Web Speech API available");

      // Load voices
      const loadVoices = () => {
        const voices = speechSynthRef.current?.getVoices() || [];
        if (voices.length > 0) {
          voicesLoadedRef.current = true;
          console.log(`[Voice] ✅ ${voices.length} voices loaded`);
          
          // Re-verify selected voice availability
          if (selectedVoiceUriRef.current) {
             const found = voices.find(v => v.voiceURI === selectedVoiceUriRef.current);
             if (found) {
                 console.log(`[Voice] ✅ Selected voice found available: ${found.name}`);
             } else {
                 console.warn(`[Voice] ⚠️ Selected voice URI '${selectedVoiceUriRef.current}' not found in current voices list`);
             }
          }
          
          // Log all available voices for debugging
          // console.log("[Voice] 📋 All available voices:");
          // voices.forEach((voice, idx) => {
          //   console.log(`  ${idx + 1}. ${voice.name} (${voice.lang}) ${voice.default ? '⭐ DEFAULT' : ''}`);
          // });
          
          // Highlight US English Female voices
          const usEnglishFemale = voices.filter(v => 
            v.lang === 'en-US' && 
            (v.name.toLowerCase().includes('female') || 
             v.name.toLowerCase().includes('zira') ||
             v.name.toLowerCase().includes('microsoft zira'))
          );
          
          if (usEnglishFemale.length > 0) {
            // console.log("[Voice] 🎙️ US English Female voices found:");
            // usEnglishFemale.forEach(v => console.log(`  ✓ ${v.name}`));
          } else {
            // console.warn("[Voice] ⚠️ No US English Female voices found");
            const usEnglish = voices.filter(v => v.lang === 'en-US');
            if (usEnglish.length > 0) {
              // console.log("[Voice] Available US English voices:");
              // usEnglish.forEach(v => console.log(`  • ${v.name}`));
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

    return () => {
      channel.close();
      window.removeEventListener("storage", handleStorageChange);
    };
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

  // Helper: Convert digits to English words
  const numberToEnglish = (numStr: string): string => {
    const num = parseInt(numStr, 10);
    if (isNaN(num)) return numStr;
    if (num === 0) return 'zero';

    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];

    if (num < 10) return ones[num];
    if (num < 20) return teens[num - 10];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '');
    if (num < 1000) return ones[Math.floor(num / 100)] + ' hundred ' + (num % 100 ? numberToEnglish((num % 100).toString()) : '');
    if (num < 10000) return ones[Math.floor(num / 1000)] + ' thousand ' + (num % 1000 ? numberToEnglish((num % 1000).toString()) : '');
    
    // Fallback for larger numbers (though ticket numbers usually < 10000)
    return num.toString();
  };

  const playVoiceMessage = useCallback(async (message: string): Promise<void> => {
    return new Promise((resolve) => {
      if (!speechSynthRef.current) {
        console.error("[Voice] ❌ Speech synthesis not available");
        return resolve();
      }

      // Cancel any ongoing speech
      speechSynthRef.current.cancel();

      // 🚀 PROCESS: Convert any sequences of digits in the message to English words
      // This forces the TTS engine to read "1015" as "one thousand fifteen" 
      // regardless of the selected voice's language/locale.
      
      // First, ensure space between letters and numbers
      let processedMessage = message
        .replace(/([A-Z])(\d)/g, "$1 $2")      // "A1" -> "A 1"
        .replace(/(\d)([A-Z])/g, "$1 $2")      // "1A" -> "1 A"
        .replace(/\s+/g, " ")
        .trim();

      // Find all numbers and convert them to words
      // Use \b boundary to capture full numbers (e.g. "1019")
      processedMessage = processedMessage.replace(/\b\d+\b/g, (match) => {
         // Special handling for ticket numbers starting with 0 (e.g., 05) - usually rare but safe
         if (match.length > 1 && match.startsWith('0')) {
             return match.split('').map(d => numberToEnglish(d)).join(' ');
         }
         return numberToEnglish(match);
      });
      
      console.log(`[Voice] 🔊 Speaking (Converted): "${processedMessage}"`);

      const utterance = new SpeechSynthesisUtterance(processedMessage);
      currentUtteranceRef.current = utterance;
      
      // Configure voice settings
      const voices = speechSynthRef.current.getVoices();
      
      // Priority order for voice selection:
      // 0. User selected voice (from Admin > Display Layout)
      // 1. US English Female voices (Microsoft Zira, Google US English Female, etc.)
      // 2. Any US English voice
      // 3. Any English voice
      // 4. Fallback to first available
      const preferredVoice = 
        (selectedVoiceUriRef.current ? voices.find(v => v.voiceURI === selectedVoiceUriRef.current) : null) ||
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
        // 🚀 FORCE English language to ensure numbers are read as "One thousand..." not translated
        utterance.lang = 'en-US'; 
        console.log(`[Voice] 🎙️ Using voice: ${preferredVoice.name} (${preferredVoice.lang}) - Forced Lang: en-US`);
      } else {
        console.warn("[Voice] ⚠️ No preferred voice found, using default");
      }

      // 🚀 TWEAK: Use natural pitch/rate for selected voices to prevent audio artifacts (choppiness)
      // Only adjust if it's the default/fallback voice
      if (selectedVoiceUriRef.current) {
          utterance.rate = 1.0; 
          utterance.pitch = 1.0;
      } else {
          utterance.rate = 0.9;
          utterance.pitch = 1.1;
      }
      
      utterance.volume = 1.0;

      let resolved = false;
      const safeResolve = () => {
        if (!resolved) {
          resolved = true;
          currentUtteranceRef.current = null; // 🧹 Cleanup ref to allow GC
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
      
      // 🚀 CHROME FIX: Resume loop to prevent engine suspension (more aggressive 2s interval)
      const resumeInterval = setInterval(() => {
        if (speechSynthRef.current && speechSynthRef.current.paused) {
          console.log("[Voice] ▶️ Resuming paused speech engine");
          speechSynthRef.current.resume();
        }
      }, 2000);

      utterance.onstart = () => {
        console.log("[Voice] 🎙️ Started speaking");
      };

      utterance.onend = () => {
        console.log("[Voice] ✅ Finished speaking");
        clearTimeout(timeout);
        clearInterval(resumeInterval);
        safeResolve();
      };

      utterance.onerror = (event) => {
        console.error("[Voice] ❌ Speech error:", event.error);
        clearTimeout(timeout);
        clearInterval(resumeInterval);
        safeResolve();
      };

      try {
        // Ensure engine is ready
        if (speechSynthRef.current.paused) {
           speechSynthRef.current.resume();
        }
        speechSynthRef.current.speak(utterance);
      } catch (error) {
        console.error("[Voice] ❌ Exception during speak:", error);
        clearTimeout(timeout);
        clearInterval(resumeInterval);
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