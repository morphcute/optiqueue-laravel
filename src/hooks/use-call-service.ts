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
  userType: "student" | "staff"
) {
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [incomingCall, setIncomingCall] = useState<CallData | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);

  const jitsiApiRef = useRef<any>(null);
  const jitsiContainer = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const outgoingRoomRef = useRef<string | null>(null);
  const isEndingRef = useRef(false);

  /* ===================== SSE ===================== */
  useEffect(() => {
    if (!conversationId) return;

    const es = new EventSource(
      `/api/chat/conversations/${conversationId}/call-events`
    );

    eventSourceRef.current = es;

    es.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "incoming-call" && data.callerType !== userType) {
        setIncomingCall(data);
        setCallStatus("incoming");
        new Audio("/sounds/incoming-call.mp3").play().catch(() => {});
      }

      if (data.type === "call-answered" && outgoingRoomRef.current) {
        initJitsi(outgoingRoomRef.current);
        outgoingRoomRef.current = null;
      }

      if (data.type === "call-ended") {
        forceEndCall();
      }
    };

    es.onerror = () => {
      es.close();
    };

    return () => {
      es.close();
    };
  }, [conversationId, userType]);

  /* ===================== JITSI ===================== */
  const initJitsi = (roomName: string) => {
    if (!jitsiContainer.current) return;

    const api = new (window as any).JitsiMeetExternalAPI("meet.jit.si", {
      roomName,
      parentNode: jitsiContainer.current,
      width: "100%",
      height: "100%",
      configOverwrite: {
        startWithAudioMuted: false,
        startWithVideoMuted: true,
        prejoinPageEnabled: false,
      },
      interfaceConfigOverwrite: {
        TOOLBAR_BUTTONS: ["microphone", "hangup"],
      },
      userInfo: { displayName: userName },
    });

    api.addEventListener("videoConferenceLeft", () => {
      endCall(); // ALWAYS notify server
    });

    api.addEventListener("readyToClose", () => {
      endCall();
    });

    jitsiApiRef.current = api;
    setCallStatus("active");
  };

  /* ===================== ACTIONS ===================== */
  const startCall = async () => {
    setCallStatus("calling");

    const res = await fetch(
      `/api/chat/conversations/${conversationId}/call`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", callerName: userName }),
      }
    );

    const data = await res.json();
    outgoingRoomRef.current = data.roomName;
  };

  const answerCall = async () => {
    if (!incomingCall) return;

    await fetch(`/api/chat/conversations/${conversationId}/call`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "answer" }),
    });

    initJitsi(incomingCall.roomName);
    setIncomingCall(null);
  };

  const declineCall = async () => {
    await fetch(`/api/chat/conversations/${conversationId}/call`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "decline" }),
    });

    setIncomingCall(null);
    setCallStatus("idle");
  };

  const endCall = async () => {
    if (isEndingRef.current) return;
    isEndingRef.current = true;

    try {
      await fetch(`/api/chat/conversations/${conversationId}/call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "end" }),
      });
    } catch {}

    forceEndCall();
  };

  const forceEndCall = () => {
    if (jitsiApiRef.current) {
      jitsiApiRef.current.dispose();
      jitsiApiRef.current = null;
    }

    outgoingRoomRef.current = null;
    setIncomingCall(null);
    setCallStatus("ended");

    setTimeout(() => {
      setCallStatus("idle");
      isEndingRef.current = false;
    }, 500);
  };

  return {
    callStatus,
    incomingCall,
    isMuted,
    isSpeakerOn,
    jitsiContainer,
    startCall,
    answerCall,
    declineCall,
    endCall,
    toggleMute: () => jitsiApiRef.current?.executeCommand("toggleAudio"),
    toggleSpeaker: () => setIsSpeakerOn((v) => !v),
  };
}
