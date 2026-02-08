import { getPusherServer } from "@/lib/pusher-server";

export const CHAT_CHANNEL_CONVERSATION = (id: number) =>
  `private-chat-c-${id}`;
export const CHAT_CHANNEL_USER = (userId: number) => `private-chat-u-${userId}`;
export const CHAT_CHANNEL_STAFF = "private-chat-staff";

export const CHAT_EVENT_NEW_MESSAGE = "new-message";
export const CHAT_EVENT_LIST_CHANGED = "conversation-list-changed";
export const CHAT_EVENT_CONVERSATION_UPDATED = "conversation-updated";

type MessagePayload = {
  id: number;
  message: string;
  senderType: string;
  createdAt: string;
  sender: { Name: string; Role: string };
  isRead: boolean;
  attachments?: unknown[];
  conversationId: number;
};

/**
 * Notify a conversation's channel (new message). Subscribers get the message.
 */
export function triggerNewMessage(
  conversationId: number,
  message: MessagePayload,
  studentId: number
): void {
  const pusher = getPusherServer();
  if (!pusher) return;
  const channel = CHAT_CHANNEL_CONVERSATION(conversationId);
  pusher.trigger(channel, CHAT_EVENT_NEW_MESSAGE, message).catch((err) => {
    console.error("[chat-realtime] triggerNewMessage:", err);
  });
  pusher
    .trigger(CHAT_CHANNEL_USER(studentId), CHAT_EVENT_LIST_CHANGED, {})
    .catch((err) => {
      console.error("[chat-realtime] trigger list (student):", err);
    });
  pusher.trigger(CHAT_CHANNEL_STAFF, CHAT_EVENT_LIST_CHANGED, {}).catch((err) => {
    console.error("[chat-realtime] trigger list (staff):", err);
  });
}

/**
 * Notify that conversation list or a conversation changed (new convo, status, etc.).
 */
export function triggerConversationListChanged(studentId?: number): void {
  const pusher = getPusherServer();
  if (!pusher) return;
  if (studentId) {
    pusher
      .trigger(CHAT_CHANNEL_USER(studentId), CHAT_EVENT_LIST_CHANGED, {})
      .catch((err) => {
        console.error("[chat-realtime] trigger list (student):", err);
      });
  }
  pusher.trigger(CHAT_CHANNEL_STAFF, CHAT_EVENT_LIST_CHANGED, {}).catch((err) => {
    console.error("[chat-realtime] trigger list (staff):", err);
  });
}

/**
 * Notify a conversation's channel that the conversation was updated (e.g. status).
 */
export function triggerConversationUpdated(
  conversationId: number,
  payload: { status?: string; conversationId?: number }
): void {
  const pusher = getPusherServer();
  if (!pusher) return;
  const data = { ...payload, conversationId };
  pusher
    .trigger(
      CHAT_CHANNEL_CONVERSATION(conversationId),
      CHAT_EVENT_CONVERSATION_UPDATED,
      data
    )
    .catch((err) => {
      console.error("[chat-realtime] triggerConversationUpdated:", err);
    });
}
