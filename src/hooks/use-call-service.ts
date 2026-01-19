// src/hooks/use-call-service.ts
"use client";

import { useState, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";

type CallStatus = "idle" | "calling" | "incoming" | "active" | "ended";

interface CallData {
  conversationId: number;
  callLogId: number;
  callerId: number;
  callerName: string;
  callerType: "student" | "staff";
  roomName: string;
  status: string;
}

export function useCallService(
  conversationId: number,
  userName: string,
  userType: "student" | "staff",
  otherPartyName: string = "User"
) {
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [incomingCall, setIncomingCall] = useState<CallData | null>(null);
  const [currentCallPartyName, setCurrentCallPartyName] = useState<string>("");
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [jitsiApi, setJitsiApi] = useState<any>(null);
  const jitsiContainer = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const outgoingCallRoomNameRef = useRef<string | null>(null);
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const callStartTimeRef = useRef<number | null>(null);
  const hasJoinedConferenceRef = useRef(false); // NEW: Track if we've actually joined

  // Check for stale calls on mount and cleanup old calls
  useEffect(() => {
    const checkAndCleanupStaleCalls = async () => {
      if (!conversationId) return;

      try {
        const res = await fetch(`/api/chat/conversations/${conversationId}/call`);
        if (res.ok) {
          const data = await res.json();
          
          if (data.active && data.callInfo) {
            const callAge = Date.now() - new Date(data.callInfo.startedAt).getTime();
            const MAX_CALL_AGE = 60000;
            
            if (callAge > MAX_CALL_AGE && data.callInfo.status === "calling") {
              console.log("Found stale call, cleaning up...");
              await fetch(`/api/chat/conversations/${conversationId}/call`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "end" }),
              });
            }
          }
        }
      } catch (error) {
        console.error("Error checking for stale calls:", error);
      }
    };

    checkAndCleanupStaleCalls();
  }, [conversationId]);

  // Listen for incoming calls
  useEffect(() => {
    if (!conversationId) return;

    console.log(`Setting up call events for conversation ${conversationId}`);
    
    const connectEventSource = () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }

      const url = `/api/chat/conversations/${conversationId}/call-events`;
      console.log("Connecting to:", url);
      
      const eventSource = new EventSource(url);
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        console.log("✓ Call events connected successfully");
        reconnectAttemptsRef.current = 0;
      };

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("Call event received:", data);

          if (data.type === "connected") {
            console.log("✓ Server confirmed connection");
            return;
          }

          if (data.type === "error") {
            console.error("Server error:", data.message);
            if (data.message === "Unauthorized") {
              toast.error("Authentication required. Please refresh the page.");
            }
            return;
          }

          if (data.type === "incoming-call" && data.callerType !== userType) {
            const callAge = Date.now() - new Date(data.startedAt || Date.now()).getTime();
            if (callAge > 60000) {
              console.log("Ignoring stale incoming call");
              return;
            }

            setIncomingCall({
              conversationId: data.conversationId,
              callLogId: data.callLogId,
              callerId: data.callerId,
              callerName: data.callerName,
              callerType: data.callerType,
              roomName: data.roomName,
              status: data.status,
            });
            setCurrentCallPartyName(data.callerName);
            setCallStatus("incoming");

            if (typeof window !== "undefined") {
              const audio = new Audio("/sounds/incoming-call.mp3");
              audio.play().catch(() => {});
            }
          }

          if (data.type === "call-ended") {
            console.log("Call ended by other party");
            // ONLY end if we're actually in a call
            if (callStatus === "active" || callStatus === "calling") {
              endCall(false);
            }
          }

          if (data.type === "call-declined") {
            console.log("Call declined by other party");
            toast.error("Call declined");
            endCall(false);
          }

          if (data.type === "call-answered") {
            console.log("Call was answered, joining room");
            
            if (callTimerRef.current) {
              clearTimeout(callTimerRef.current);
              callTimerRef.current = null;
            }
            
            const roomName = data.roomName || outgoingCallRoomNameRef.current;
            if (roomName) {
              console.log("Initiating Jitsi with room:", roomName);
              initJitsi(roomName);
              outgoingCallRoomNameRef.current = null;
            } else {
              console.error("No room name available to join!");
              toast.error("Failed to connect call");
              setCallStatus("idle");
            }
          }
        } catch (error) {
          console.error("Error parsing call event:", error);
        }
      };

      eventSource.onerror = (error) => {
        console.error("EventSource error:", error);
        eventSource.close();
        
        const maxAttempts = 5;
        if (reconnectAttemptsRef.current < maxAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          reconnectAttemptsRef.current++;
          
          console.log(`Attempting to reconnect in ${delay}ms (attempt ${reconnectAttemptsRef.current}/${maxAttempts})...`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            if (conversationId) {
              connectEventSource();
            }
          }, delay);
        } else {
          console.error("Max reconnection attempts reached. Please refresh the page.");
          toast.error("Call connection lost. Please refresh the page.");
        }
      };
    };

    connectEventSource();

    return () => {
      console.log("Cleaning up call events connection");
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (callTimerRef.current) {
        clearTimeout(callTimerRef.current);
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [conversationId, userType]); // REMOVED callStatus from deps to avoid loop

  // Monitor call duration and auto-end if no answer after 60 seconds
  useEffect(() => {
    if (callStatus === "calling" && callStartTimeRef.current) {
      const checkInterval = setInterval(() => {
        const elapsed = Date.now() - (callStartTimeRef.current || 0);
        if (elapsed > 60000) {
          console.log("Call timeout - 60 seconds with no answer");
          toast.error("No answer");
          endCall(true);
        }
      }, 1000);

      return () => clearInterval(checkInterval);
    }
  }, [callStatus]);

  // Initialize Jitsi
  const initJitsi = (roomName: string) => {
    console.log("initJitsi called with room:", roomName);
    
    // Reset the joined flag
    hasJoinedConferenceRef.current = false;
    
    if (!jitsiContainer.current) {
      console.error("Jitsi container ref is null");
      toast.error("Unable to initialize call");
      setCallStatus("idle");
      return;
    }

    if (typeof window === "undefined" || !(window as any).JitsiMeetExternalAPI) {
      console.error("JitsiMeetExternalAPI not available");
      toast.error("Call system not ready. Please refresh the page.");
      setCallStatus("idle");
      return;
    }

    try {
      console.log("Creating Jitsi instance...");
      const domain = "meet.jit.si";
      const options = {
        roomName: roomName,
        width: "100%",
        height: "100%",
        parentNode: jitsiContainer.current,
        configOverwrite: {
          startWithAudioMuted: false,
          startWithVideoMuted: true,
          enableWelcomePage: false,
          prejoinPageEnabled: false,
          disableDeepLinking: true,
          disableAudioLevels: false,
          enableNoAudioDetection: true,
          constraints: {
            audio: true,
            video: false,
          },
        },
        interfaceConfigOverwrite: {
          TOOLBAR_BUTTONS: [
            "microphone",
            "hangup",
            "chat",
            "settings",
            "filmstrip",
          ],
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          DEFAULT_BACKGROUND: "#000000",
        },
        userInfo: {
          displayName: userName,
        },
      };

      const api = new (window as any).JitsiMeetExternalAPI(domain, options);
      console.log("Jitsi instance created successfully");

      api.addEventListener("videoConferenceJoined", () => {
        console.log("✓ Joined video conference");
        hasJoinedConferenceRef.current = true; // Mark as joined
        setCallStatus("active");
        callStartTimeRef.current = null;
        
        setTimeout(() => {
          api.isAudioMuted().then((muted: boolean) => {
            console.log("Initial audio mute state:", muted);
            
            if (muted) {
              console.log("Unmuting microphone...");
              api.executeCommand("toggleAudio");
              setIsMuted(false);
            }
          }).catch((error: any) => {
            console.error("Error checking audio mute state:", error);
          });
          
          console.log("Checking audio output...");
          api.getAvailableDevices().then((devices: any) => {
            console.log("Available devices:", devices);
            
            if (devices.audioOutput && devices.audioOutput.length > 0) {
              console.log("Audio output devices available:", devices.audioOutput.length);
              setIsSpeakerOn(true);
            }
          }).catch((error: any) => {
            console.error("Error getting devices:", error);
          });
        }, 1000);
      });

      // CRITICAL FIX: Only end call if we've actually joined
      api.addEventListener("videoConferenceLeft", () => {
        console.log("videoConferenceLeft event fired, hasJoined:", hasJoinedConferenceRef.current);
        
        // Only end the call if we had actually joined the conference
        if (hasJoinedConferenceRef.current) {
          console.log("User left video conference after joining");
          endCall(true);
        } else {
          console.log("Ignoring videoConferenceLeft - never joined conference");
        }
      });

      api.addEventListener("audioMuteStatusChanged", (event: any) => {
        console.log("Audio mute status changed:", event.muted);
        setIsMuted(event.muted);
      });

      api.addEventListener("readyToClose", () => {
        console.log("Jitsi ready to close, hasJoined:", hasJoinedConferenceRef.current);
        // Only end if we've joined
        if (hasJoinedConferenceRef.current) {
          endCall(true);
        }
      });

      api.addEventListener("participantJoined", (participant: any) => {
        console.log("Participant joined:", participant);
      });

      api.addEventListener("audioAvailabilityChanged", (event: any) => {
        console.log("Audio availability changed:", event);
      });

      setJitsiApi(api);
      console.log("Jitsi API stored, waiting for conference join event...");
    } catch (error) {
      console.error("Error initializing Jitsi:", error);
      toast.error("Failed to start call");
      setCallStatus("idle");
      hasJoinedConferenceRef.current = false;
    }
  };

  // Start a call
  const startCall = async () => {
    if (!conversationId) {
      toast.error("No active conversation");
      return;
    }

    try {
      setCallStatus("calling");
      setCurrentCallPartyName(otherPartyName);
      callStartTimeRef.current = Date.now();
      hasJoinedConferenceRef.current = false;

      const response = await fetch(
        `/api/chat/conversations/${conversationId}/call`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "start",
            callerName: userName,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        console.error("Call API error:", response.status, errorData);
        throw new Error(errorData.error || "Failed to start call");
      }

      const data = await response.json();
      console.log("Call started successfully:", data);
      
      outgoingCallRoomNameRef.current = data.roomName;
      toast.success("Calling...", { duration: 2000 });

      callTimerRef.current = setTimeout(() => {
        if (callStatus === "calling") {
          console.log("Call timeout - no answer");
          toast.error("No answer");
          endCall(true);
        }
      }, 60000);

    } catch (error) {
      console.error("Error starting call:", error);
      toast.error(error instanceof Error ? error.message : "Failed to start call");
      setCallStatus("idle");
      setCurrentCallPartyName("");
      callStartTimeRef.current = null;
      outgoingCallRoomNameRef.current = null;
      hasJoinedConferenceRef.current = false;
    }
  };

  // Answer incoming call
  const answerCall = async () => {
    if (!incomingCall) return;

    console.log("Answering call, room:", incomingCall.roomName);
    hasJoinedConferenceRef.current = false; // Reset before joining

    try {
      const response = await fetch(`/api/chat/conversations/${conversationId}/call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "answer",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to answer call");
      }

      console.log("Server notified, joining Jitsi room");
      initJitsi(incomingCall.roomName);
      setIncomingCall(null);
      toast.success("Connecting...");
    } catch (error) {
      console.error("Error answering call:", error);
      toast.error("Failed to answer call");
      setCallStatus("idle");
      hasJoinedConferenceRef.current = false;
    }
  };

  // Decline incoming call
  const declineCall = async () => {
    if (!incomingCall) return;

    try {
      await fetch(`/api/chat/conversations/${conversationId}/call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "decline",
        }),
      });

      setIncomingCall(null);
      setCurrentCallPartyName("");
      setCallStatus("idle");
      hasJoinedConferenceRef.current = false;
      toast("Call declined");
    } catch (error) {
      console.error("Error declining call:", error);
      setIncomingCall(null);
      setCurrentCallPartyName("");
      setCallStatus("idle");
      hasJoinedConferenceRef.current = false;
    }
  };

  // End call
  const endCall = async (notifyServer = true) => {
    console.log("endCall called, notifyServer:", notifyServer);
    
    outgoingCallRoomNameRef.current = null;
    callStartTimeRef.current = null;
    hasJoinedConferenceRef.current = false;
    
    if (callTimerRef.current) {
      clearTimeout(callTimerRef.current);
      callTimerRef.current = null;
    }
    
    if (jitsiApi) {
      try {
        console.log("Disposing Jitsi API");
        jitsiApi.dispose();
      } catch (error) {
        console.error("Error disposing Jitsi:", error);
      }
      setJitsiApi(null);
    }

    if (notifyServer && conversationId) {
      try {
        console.log("Notifying server of call end");
        await fetch(`/api/chat/conversations/${conversationId}/call`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "end",
          }),
        });
      } catch (error) {
        console.error("Error notifying server of call end:", error);
      }
    }

    setCallStatus("ended");
    setIncomingCall(null);
    setTimeout(() => {
      console.log("Resetting call status to idle");
      setCallStatus("idle");
      setCurrentCallPartyName("");
    }, 1000);
  };

  // Toggle mute
  const toggleMute = () => {
    if (jitsiApi) {
      jitsiApi.executeCommand("toggleAudio");
    }
  };

  // Toggle speaker
  const toggleSpeaker = () => {
    if (!jitsiApi) {
      toast.error("Call not active");
      return;
    }

    try {
      if (typeof jitsiApi.getAudioOutputVolume === 'function') {
        jitsiApi.getAudioOutputVolume().then((currentVolume: number) => {
          console.log("Current audio volume:", currentVolume);
          
          if (isSpeakerOn) {
            jitsiApi.setAudioOutputVolume(0);
            setIsSpeakerOn(false);
            toast("Speaker off", { duration: 1000 });
          } else {
            jitsiApi.setAudioOutputVolume(1);
            setIsSpeakerOn(true);
            toast("Speaker on", { duration: 1000 });
          }
        }).catch((error: any) => {
          console.error("Error getting volume:", error);
          setIsSpeakerOn((prev) => !prev);
          toast(isSpeakerOn ? "Speaker off" : "Speaker on", { duration: 1000 });
        });
      } else {
        setIsSpeakerOn((prev) => !prev);
        toast(isSpeakerOn ? "Speaker off" : "Speaker on", { duration: 1000 });
      }
    } catch (error) {
      console.error("Error toggling speaker:", error);
      setIsSpeakerOn((prev) => !prev);
      toast(isSpeakerOn ? "Speaker off" : "Speaker on", { duration: 1000 });
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log("Component unmounting, cleaning up");
      if (jitsiApi) {
        try {
          jitsiApi.dispose();
        } catch (error) {
          console.error("Error disposing Jitsi on unmount:", error);
        }
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (callTimerRef.current) {
        clearTimeout(callTimerRef.current);
      }
    };
  }, []);

  return {
    callStatus,
    incomingCall,
    currentCallPartyName,
    isMuted,
    isSpeakerOn,
    jitsiContainer,
    startCall,
    answerCall,
    declineCall,
    endCall: () => endCall(true),
    toggleMute,
    toggleSpeaker,
  };
}