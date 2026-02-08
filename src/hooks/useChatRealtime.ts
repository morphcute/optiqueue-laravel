"use client";

import { useEffect, useRef } from "react";
import { getPusherClient, isPusherClientEnabled } from "@/lib/pusher-client";
import {
  CHAT_CHANNEL_CONVERSATION,
  CHAT_CHANNEL_USER,
  CHAT_CHANNEL_STAFF,
  CHAT_EVENT_NEW_MESSAGE,
  CHAT_EVENT_LIST_CHANGED,
  CHAT_EVENT_CONVERSATION_UPDATED,
} from "@/lib/chat-realtime";

export type RealtimeMessagePayload = {
  id: number;
  message: string;
  senderType: string;
  createdAt: string;
  sender: { Name: string; Role: string };
  isRead: boolean;
  attachments?: { url: string; name: string; type: string }[];
  conversationId: number;
};

/**
 * Subscribe to Pusher chat channels and call callbacks for new messages and list changes.
 * When Pusher is not configured, callbacks are never called (polling can remain as fallback).
 */
export function useChatRealtime(options: {
  enabled: boolean;
  activeConversationId: number | null;
  isStaff: boolean;
  onNewMessage: (payload: RealtimeMessagePayload) => void;
  onListChanged: () => void;
  onConversationUpdated?: (payload: { status?: string; conversationId?: number }) => void;
}) {
  const {
    enabled,
    activeConversationId,
    isStaff,
    onNewMessage,
    onListChanged,
    onConversationUpdated,
  } = options;

  const onNewMessageRef = useRef(onNewMessage);
  const onListChangedRef = useRef(onListChanged);
  const onConversationUpdatedRef = useRef(onConversationUpdated);
  onNewMessageRef.current = onNewMessage;
  onListChangedRef.current = onListChanged;
  onConversationUpdatedRef.current = onConversationUpdated;

  useEffect(() => {
    if (!enabled || !isPusherClientEnabled()) return;

    let userChannel: ReturnType<ReturnType<typeof getPusherClient>["subscribe"]> | null = null;
    let staffChannel: ReturnType<ReturnType<typeof getPusherClient>["subscribe"]> | null = null;

    const setup = async () => {
      const res = await fetch("/api/chat/me");
      if (!res.ok) return;
      const data = await res.json();
      const userId = data.userId as number;

      const pusher = getPusherClient();
      if (!pusher) return;

      const handleListChanged = () => onListChangedRef.current();

      userChannel = pusher.subscribe(CHAT_CHANNEL_USER(userId));
      userChannel.bind(CHAT_EVENT_LIST_CHANGED, handleListChanged);

      if (isStaff) {
        staffChannel = pusher.subscribe(CHAT_CHANNEL_STAFF);
        staffChannel.bind(CHAT_EVENT_LIST_CHANGED, handleListChanged);
      }

      return () => {
        userChannel?.unbind(CHAT_EVENT_LIST_CHANGED, handleListChanged);
        userChannel = null;
        if (staffChannel) {
          staffChannel.unbind(CHAT_EVENT_LIST_CHANGED, handleListChanged);
          staffChannel = null;
        }
      };
    };

    let teardown: (() => void) | void;
    setup().then((t) => {
      teardown = t;
    });

    return () => {
      if (typeof teardown === "function") teardown();
    };
  }, [enabled, isStaff]);

  useEffect(() => {
    if (!enabled || !activeConversationId || !isPusherClientEnabled()) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = CHAT_CHANNEL_CONVERSATION(activeConversationId);
    const channel = pusher.subscribe(channelName);

    const handleNewMessage = (payload: RealtimeMessagePayload) => {
      if (payload.conversationId === activeConversationId) {
        onNewMessageRef.current(payload);
      }
    };
    const handleConversationUpdated = (payload: { status?: string; conversationId?: number }) => {
      onConversationUpdatedRef.current?.(payload);
    };

    channel.bind(CHAT_EVENT_NEW_MESSAGE, handleNewMessage);
    channel.bind(CHAT_EVENT_CONVERSATION_UPDATED, handleConversationUpdated);

    return () => {
      channel.unbind(CHAT_EVENT_NEW_MESSAGE, handleNewMessage);
      channel.unbind(CHAT_EVENT_CONVERSATION_UPDATED, handleConversationUpdated);
      pusher.unsubscribe(channelName);
    };
  }, [enabled, activeConversationId]);
}
