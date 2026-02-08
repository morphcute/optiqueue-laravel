"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  MessageCircle,
  Send,
  Search,
  Loader2,
  CheckCheck,
  User,
  Clock,
  CheckCircle,
  Archive,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
  Paperclip,
  Image as ImageIcon,
  Mic,
  Smile,
  X,
  File as FileIcon,
  MoreVertical,
  Play,
  Pause,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { VoiceMessage } from "@/components/ui/voice-message";
import { useChatRealtime } from "@/hooks/useChatRealtime";
import { isPusherClientEnabled } from "@/lib/pusher-client";

type Attachment = {
  type: "image" | "file" | "voice";
  url: string;
  name: string;
};

type Reaction = {
  emoji: string;
  count: number;
  users: string[];
};

type Message = {
  id: number;
  message: string;
  senderType: "student" | "staff";
  createdAt: string;
  sender: { Name: string; Role: string };
  isRead: boolean;
  attachments?: Attachment[];
  reactions?: Reaction[];
};

type Conversation = {
  id: number;
  serviceId: number;
  subject: string | null;
  status: "open" | "pending" | "resolved" | "closed";
  lastMessageAt: string;
  createdAt: string;
  service: { Name: string; Prefix: string };
  student: { Name: string; Email: string };
  messages: Message[];
  participants?: Array<{
    user: { Name: string };
    counter: { Name: string };
  }>;
  _count: { messages: number };
};

export function StaffChatPage() {
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<
    Conversation[]
  >([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeConversation, setActiveConversation] = useState<number | null>(
    null,
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Rich Media State
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [reactionPopoverId, setReactionPopoverId] = useState<number | null>(null);

  // Initial load + SSE for list when Pusher disabled (no polling)
  useEffect(() => {
    fetchConversations();
    if (isPusherClientEnabled()) return;
    const es = new EventSource("/api/chat/conversations/sse");
    es.addEventListener("conversations", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (Array.isArray(data)) setConversations(data);
      } catch (err) {
        console.error("Failed to parse conversations SSE", err);
      }
    });
    es.onerror = () => es.close();
    return () => es.close();
  }, []);

  // Load messages + SSE for messages when Pusher disabled (no polling)
  useEffect(() => {
    if (!activeConversation) return;
    fetchMessages(activeConversation);
    if (isPusherClientEnabled()) return;
    const es = new EventSource(
      `/api/chat/conversations/${activeConversation}/sse`
    );
    es.addEventListener("messages", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data?.messages) setMessages(data.messages);
      } catch (err) {
        console.error("Failed to parse messages SSE", err);
      }
    });
    es.onerror = () => es.close();
    return () => es.close();
  }, [activeConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, attachments]); // Scroll when messages or attachments change

  useEffect(() => {
    let filtered = conversations;

    if (statusFilter !== "all") {
      filtered = filtered.filter((conv) => conv.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((conv) => {
        const firstMsg = conv.messages[0]?.message ?? "";
        return (
          conv.service?.Name?.toLowerCase().includes(query) ||
          conv.student?.Name?.toLowerCase().includes(query) ||
          conv.student?.Email?.toLowerCase().includes(query) ||
          (conv.subject ?? "").toLowerCase().includes(query) ||
          firstMsg.toLowerCase().includes(query)
        );
      });
    }

    setFilteredConversations(filtered);
  }, [searchQuery, statusFilter, conversations]);

  useEffect(() => {
    if (activeConversation && typeof window !== "undefined") {
      if (window.innerWidth < 768) setShowSidebar(false);
    }
  }, [activeConversation]);

  // Voice Recording Timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const fetchConversations = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/chat/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (conversationId: number) => {
    try {
      const res = await fetch(`/api/chat/conversations/${conversationId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  useChatRealtime({
    enabled: isPusherClientEnabled(),
    activeConversationId: activeConversation,
    isStaff: true,
    onNewMessage: (payload) => {
      if (payload.conversationId === activeConversation) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === payload.id)) return prev;
          return [
            ...prev,
            {
              id: payload.id,
              message: payload.message,
              senderType: payload.senderType as "student" | "staff",
              createdAt: payload.createdAt,
              sender: payload.sender,
              isRead: payload.isRead,
              attachments: payload.attachments as Attachment[] | undefined,
              reactions: [],
            },
          ];
        });
      }
    },
    onListChanged: fetchConversations,
    onConversationUpdated: (payload) => {
      if (payload.status != null && payload.conversationId != null) {
        const status = payload.status as Conversation["status"];
        setConversations((prev) =>
          prev.map((c) =>
            c.id === payload.conversationId ? { ...c, status } : c,
          ),
        );
      }
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (e.g., 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size too large (max 10MB)");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    const toastId = toast.loading("Uploading...");

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      setAttachments((prev) => [...prev, { type: data.type, url: data.url, name: data.name }]);
      toast.success("Uploaded!", { id: toastId });
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Upload failed", { id: toastId });
    } finally {
      // Reset input
      e.target.value = "";
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: "audio/webm" });
        const file = new File([audioBlob], "voice-message.webm", { type: "audio/webm" });
        
        // Upload voice immediately or add to attachments
        const formData = new FormData();
        formData.append("file", file);
        
        const toastId = toast.loading("Processing voice clip...");
        try {
          const res = await fetch("/api/upload", { method: "POST", body: formData });
          if (res.ok) {
            const data = await res.json();
            setAttachments((prev) => [...prev, { type: "voice", url: data.url, name: "Voice Message" }]);
            toast.success("Voice clip added", { id: toastId });
          }
        } catch {
          toast.error("Failed to upload voice", { id: toastId });
        }
      };

      recorder.start();
      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      toast.error("Microphone access denied");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      mediaRecorder.stream.getTracks().forEach((track) => track.stop());
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleReaction = async (messageId: number, emoji: string) => {
    // Optimistic update
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        const reactions = msg.reactions || [];
        const existingIdx = reactions.findIndex((r) => r.emoji === emoji);
        
        let newReactions = [...reactions];
        if (existingIdx >= 0) {
          // Check if current user already reacted (simplified logic)
          // In a real app, we'd check if 'You' is in users. 
          // Here we just increment for visual feedback
           newReactions[existingIdx] = {
            ...newReactions[existingIdx],
            count: newReactions[existingIdx].count + 1
          };
        } else {
          newReactions.push({ emoji, count: 1, users: ["You"] });
        }
        return { ...msg, reactions: newReactions };
      })
    );

    try {
      await fetch(`/api/chat/messages/${messageId}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      // Re-fetch to sync
      if (activeConversation) fetchMessages(activeConversation);
    } catch (error) {
      console.error("Error toggling reaction:", error);
    }
  };

  const sendMessage = async () => {
    if ((!newMessage.trim() && attachments.length === 0) || !activeConversation || isSending) return;

    setIsSending(true);
    const messageToSend = newMessage;
    const attachmentsToSend = attachments;
    
    // Clear UI immediately (optimistic feel)
    setNewMessage("");
    setAttachments([]);

    try {
      const res = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversation,
          message: messageToSend,
          attachments: attachmentsToSend,
        }),
      });

      if (res.ok) {
        await fetchMessages(activeConversation);
        await fetchConversations();
      } else {
        const data = await res.json();
        // Restore state on failure
        setNewMessage(messageToSend);
        setAttachments(attachmentsToSend);
        toast.error(data.error || "Failed to send message");
      }
    } catch {
      setNewMessage(messageToSend);
      setAttachments(attachmentsToSend);
      toast.error("Error sending message");
    } finally {
      setIsSending(false);
    }
  };

  const updateStatus = async (
    status: "open" | "resolved" | "closed" | "pending",
  ) => {
    if (!activeConversation || isUpdatingStatus) return;

    setIsUpdatingStatus(true);
    try {
      const res = await fetch(
        `/api/chat/conversations/${activeConversation}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );

      if (res.ok) {
        await fetchConversations();
        toast.success(`Conversation marked as ${status}`);
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to update status");
      }
    } catch {
      toast.error("Error updating status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const formatTime = (date: string) => {
    try {
      const now = new Date();
      const msgDate = new Date(date);
      if (isNaN(msgDate.getTime())) return "";
      
      const diffMs = now.getTime() - msgDate.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return msgDate.toLocaleDateString();
    } catch {
      return "";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
      case "pending":
        return "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
      case "resolved":
        return "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300";
      case "closed":
        return "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
      default:
        return "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
    }
  };

  const totalUnread = conversations.reduce(
    (sum, conv) => sum + conv._count.messages,
    0,
  );
  const activeConv = conversations.find((c) => c.id === activeConversation);

  const handleBackToDashboard = () => router.push("/dashboard");
  const handleBackToList = () => {
    setActiveConversation(null);
    setShowSidebar(true);
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const emojiMap: Record<string, string> = {
    ":D": "😃",
    ":-D": "😃",
    ":)": "🙂",
    ":-)": "🙂",
    ":(": "☹️",
    ":-(": "☹️",
    ";)": "😉",
    ";-)": "😉",
    "<3": "❤️",
    ":P": "😛",
    ":-P": "😛",
    ":O": "😮",
    ":-O": "😮",
    ":thumbsup:": "👍",
    ":+1:": "👍",
    ":thumbsdown:": "👎",
    ":-1:": "👎",
    ":'(": "😢",
    ">:(": "😠",
  };

  const processTextToEmojis = (text: string) => {
    let processed = text;
    Object.entries(emojiMap).forEach(([shortcut, emoji]) => {
      const escapedShortcut = shortcut.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escapedShortcut, 'g');
      processed = processed.replace(regex, emoji);
    });
    return processed;
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    // Check for emoji shortcuts (trailing space triggers replacement to avoid interrupting typing)
    Object.entries(emojiMap).forEach(([shortcut, emoji]) => {
      // Replace if the shortcut is at the end of the string
      if (value.endsWith(shortcut)) {
        value = value.slice(0, -shortcut.length) + emoji;
      }
    });

    setNewMessage(value);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-slate-50 dark:bg-slate-900">
      {/* LEFT: Inbox / Sidebar */}
      <AnimatePresence mode="wait">
      {showSidebar && (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.3 }}
        className="flex w-full flex-col border-r border-slate-200 bg-white/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 md:w-80 lg:w-96"
      >
        {/* Top bar */}
        <div className="relative z-10 flex flex-shrink-0 items-center justify-between overflow-hidden border-b border-white/10 bg-indigo-600 px-5 py-5 text-white shadow-lg dark:bg-slate-900">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150"></div>
          <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-purple-500/30 blur-3xl"></div>
          <div className="absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-cyan-500/30 blur-3xl"></div>
          
          <div className="relative flex min-w-0 items-center gap-4">
            <Button
              onClick={handleBackToDashboard}
              variant="ghost"
              size="icon"
              className="h-10 w-10 flex-shrink-0 rounded-2xl bg-white/10 text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-105"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-white/95">
                Support Inbox
              </h1>
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-100/80">
                <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5 backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse"></span>
                  {totalUnread} unread
                </span>
                <span>•</span>
                <span>{conversations.length} total</span>
              </div>
            </div>
          </div>

          <Button
            onClick={fetchConversations}
            variant="ghost"
            size="icon"
            className="relative h-10 w-10 flex-shrink-0 rounded-2xl bg-white/10 text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-105 active:scale-95"
            disabled={isLoading}
          >
            <RefreshCw
              className={`h-5 w-5 ${isLoading ? "animate-spin" : ""}`}
            />
          </Button>
        </div>

        {/* Search + filters */}
        <div className="flex flex-shrink-0 flex-col gap-3 border-b border-slate-200/50 bg-slate-50/50 px-4 py-4 backdrop-blur-md dark:border-slate-800/50 dark:bg-slate-900/50">
          <div className="relative group">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student, email, or service"
              className="h-9 w-full rounded-2xl border-slate-200/50 bg-white/50 pl-9 text-xs transition-all focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700/50 dark:bg-slate-900/50 dark:focus:bg-slate-900"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {[
              { value: "all", label: "All", icon: MessageCircle },
              { value: "open", label: "Open", icon: AlertCircle },
              { value: "pending", label: "Pending", icon: Clock },
              { value: "resolved", label: "Resolved", icon: CheckCircle },
              { value: "closed", label: "Closed", icon: Archive },
            ].map(({ value, label, icon: Icon }) => (
              <Button
                key={value}
                onClick={() => setStatusFilter(value)}
                variant="ghost"
                size="sm"
                className={`flex-shrink-0 rounded-full px-3.5 py-1 text-[11px] font-medium transition-all ${
                  statusFilter === value
                    ? "bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 hover:shadow-lg hover:shadow-indigo-500/30"
                    : "bg-white/60 text-slate-600 shadow-sm hover:bg-white hover:text-indigo-600 dark:bg-slate-800/40 dark:text-slate-400 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="mr-1.5 h-3 w-3" />
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Quick stats */}
        <div className="flex flex-shrink-0 justify-between gap-3 border-b border-slate-200/50 bg-slate-50/30 px-4 py-3 backdrop-blur-sm dark:border-slate-800/50 dark:bg-slate-900/30">
          <div className="flex flex-1 flex-col items-center rounded-2xl bg-white/60 px-3 py-2 shadow-sm ring-1 ring-slate-100/50 dark:bg-slate-800/40 dark:ring-slate-700/30">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-100">
              {totalUnread}
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Unread
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center rounded-2xl bg-white/60 px-3 py-2 shadow-sm ring-1 ring-slate-100/50 dark:bg-slate-800/40 dark:ring-slate-700/30">
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              {conversations.filter((c) => c.status === "open").length}
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Open
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center rounded-2xl bg-white/60 px-3 py-2 shadow-sm ring-1 ring-slate-100/50 dark:bg-slate-800/40 dark:ring-slate-700/30">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-100">
              {conversations.length}
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Total
            </span>
          </div>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          {filteredConversations.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300">
                <MessageCircle className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {searchQuery || statusFilter !== "all"
                  ? "No matching conversations"
                  : "No conversations yet"}
              </p>
              <p className="mt-1 max-w-xs text-[11px]">
                {searchQuery || statusFilter !== "all"
                  ? "Try adjusting filters or search terms."
                  : "New student support chats will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
              {filteredConversations.map((conv) => (
                <motion.button
                    layout
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    key={conv.id}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveConversation(conv.id);
                    }}
                    className={`group relative w-full overflow-hidden rounded-3xl border p-4 text-left shadow-sm transition-all hover:shadow-md active:scale-[0.99] ${
                    activeConversation === conv.id
                      ? "border-indigo-500/30 bg-indigo-50/50 backdrop-blur-md dark:border-indigo-400/20 dark:bg-indigo-900/20"
                      : "border-slate-200/60 bg-white/60 hover:bg-white/80 dark:border-slate-700/60 dark:bg-slate-900/40 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl text-xs font-bold text-white shadow-lg shadow-indigo-500/20 ${
                        activeConversation === conv.id 
                          ? "bg-gradient-to-br from-indigo-500 to-purple-600" 
                          : "bg-gradient-to-br from-slate-700 to-slate-900 dark:from-slate-600 dark:to-slate-800"
                      }`}>
                        {conv.service?.Prefix || "?"}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                          {conv.student?.Name || "Unknown"}
                        </p>
                        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {conv.service?.Name || "Unknown Service"}
                        </p>
                      </div>
                    </div>
                    {conv._count.messages > 0 && (
                      <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white shadow-sm shadow-red-500/30">
                        {conv._count.messages}
                      </span>
                    )}
                  </div>

                  <div className="mb-3 space-y-1 pl-1">
                    <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {conv.subject || "No Subject"}
                    </p>
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {conv.messages[0]?.message || "No messages yet"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800/50">
                    <div className="flex items-center gap-2">
                       <div className={`h-1.5 w-1.5 rounded-full ${
                        conv.status === 'open' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' :
                        conv.status === 'pending' ? 'bg-amber-500' :
                        'bg-slate-400'
                       }`} />
                       <span className="text-[10px] font-medium capitalize text-slate-500 dark:text-slate-400">
                        {conv.status}
                       </span>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                      <Clock className="h-3 w-3" />
                      {formatTime(conv.lastMessageAt)}
                    </span>
                  </div>
                </motion.button>
              ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.div>
      )}
      </AnimatePresence>

      {/* RIGHT: Chat area */}
      <AnimatePresence mode="wait">
      {!activeConversation ? (
        <motion.div
          key="empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="hidden flex-1 items-center justify-center px-8 md:flex"
        >
          <div className="max-w-md text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300">
              <MessageCircle className="h-10 w-10" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Select a conversation
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Choose a conversation from the left to reply to a student and
              update its status.
            </p>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {conversations.filter((c) => c.status === "open").length} open
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                {totalUnread} unread
              </span>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="chat"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.3 }}
          className="flex h-full flex-1 flex-col bg-slate-50/60 dark:bg-slate-900"
        >
          {/* Chat header */}
          <div className="flex flex-shrink-0 flex-col gap-2 border-b border-slate-200 bg-white/95 px-4 py-3 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  onClick={handleBackToList}
                  variant="ghost"
                  size="icon"
                  className="mr-1 h-8 w-8 rounded-full text-slate-700 hover:bg-slate-100 md:hidden dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
                  {activeConv?.service?.Prefix || "?"}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {activeConv?.student?.Name || "Unknown"}
                  </p>
                  <p className="flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    <User className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{activeConv?.student?.Email || "No Email"}</span>
                  </p>
                </div>
              </div>
              <select
                value={activeConv?.status}
                onChange={(e) =>
                  updateStatus(e.target.value as "open" | "pending" | "resolved" | "closed")
                }
                disabled={isUpdatingStatus}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none ring-0 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {activeConv?.subject && (
              <div className="rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-[11px] dark:border-sky-900/40 dark:bg-sky-950/40">
                <p className="mb-0.5 font-semibold text-sky-700 dark:text-sky-300">
                  Subject
                </p>
                <p className="text-slate-700 dark:text-slate-200">
                  {activeConv?.subject}
                </p>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 pt-10 text-xs scroll-smooth">
            {messages.map((msg, idx) => {
              const isStaff = msg.senderType === "staff";
              const next = messages[idx + 1];
              const showTime = !next || next.senderType !== msg.senderType;
              const prev = messages[idx - 1];
              const isFirstInGroup = !prev || prev.senderType !== msg.senderType;

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`group flex w-full ${isStaff ? "justify-end" : "justify-start"}`}
                >
                  <div className={`relative max-w-[85%] md:max-w-[70%] ${isStaff ? "items-end" : "items-start"} flex flex-col`}>
                    
                    {/* Reaction Popover */}
                    <AnimatePresence>
                      {reactionPopoverId === msg.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9, y: 10 }}
                          className={`absolute bottom-full mb-2 z-50 flex gap-1 rounded-full bg-white/90 p-1.5 shadow-xl ring-1 ring-slate-200 backdrop-blur-md dark:bg-slate-800/90 dark:ring-slate-700 whitespace-nowrap ${isStaff ? "right-0" : "left-0"}`}
                        >
                          {["👍", "❤️", "😂", "😮", "😢", "😡"].map((emoji) => (
                            <button
                              key={emoji}
                              onClick={() => {
                                toggleReaction(msg.id, emoji);
                                setReactionPopoverId(null);
                              }}
                              className="h-8 w-8 text-xl hover:scale-125 transition-transform flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-700"
                            >
                              {emoji}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {isFirstInGroup && (
                      <div
                        className={`mb-1 flex items-center gap-2 px-1 ${
                          isStaff ? "justify-end" : "justify-start"
                        }`}
                      >
                        {!isStaff && (
                          <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 text-[10px] font-bold text-white shadow-sm">
                            {msg.sender?.Name?.charAt(0) || "?"}
                          </div>
                        )}
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          {msg.sender?.Name || "Unknown"}
                        </span>
                      </div>
                    )}
                    
                    <div className="relative group/bubble">
                      {/* Attachments */}
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className={`mb-1.5 flex flex-col gap-1 ${isStaff ? "items-end" : "items-start"}`}>
                          {msg.attachments.map((att, i) => (
                            <div key={i} className="overflow-hidden rounded-2xl border border-slate-100 shadow-sm dark:border-slate-700">
                              {att.type === "image" ? (
                                <img src={att.url} alt="attachment" className="max-h-60 max-w-full object-cover" />
                              ) : att.type === "voice" ? (
                                <VoiceMessage src={att.url} isSender={isStaff} />
                              ) : (
                                <a
                                  href={att.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 bg-white px-4 py-3 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-750 transition-colors"
                                >
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300">
                                    <FileIcon className="h-4 w-4" />
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{att.name || "Attachment"}</span>
                                    <span className="text-[10px] text-slate-400">Click to open</span>
                                  </div>
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div
                        className={`relative px-4 py-2.5 text-sm leading-relaxed shadow-sm transition-all ${
                          isStaff
                            ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-2xl rounded-tr-sm shadow-indigo-500/20"
                            : "bg-white/80 backdrop-blur-sm text-slate-800 border border-slate-200/50 dark:bg-slate-800/80 dark:text-slate-100 dark:border-slate-700 rounded-2xl rounded-tl-sm shadow-slate-200/50"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {processTextToEmojis(msg.message)}
                        </p>
                      </div>

                      {/* Reaction Trigger (Inside Bubble Group) */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setReactionPopoverId(reactionPopoverId === msg.id ? null : msg.id);
                        }}
                        className={`absolute -top-2 h-6 w-6 items-center justify-center rounded-full bg-white text-slate-400 shadow-md ring-1 ring-slate-100 transition-all hover:scale-110 hover:text-indigo-600 dark:bg-slate-800 dark:ring-slate-700 opacity-0 group-hover/bubble:opacity-100 flex ${isStaff ? "-left-2" : "-right-2"}`}
                        title="Add reaction"
                      >
                        <Smile className="h-3.5 w-3.5" />
                      </button>

                      {/* Reactions Display */}
                      {msg.reactions && msg.reactions.length > 0 && (
                        <div className={`absolute -bottom-2 flex gap-1 ${isStaff ? "left-0 -translate-x-2" : "right-0 translate-x-2"}`}>
                          {msg.reactions.map((reaction, i) => (
                            <div key={i} className="flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[10px] shadow-sm ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700">
                              <span>{reaction.emoji}</span>
                              {reaction.count > 1 && <span className="font-bold text-slate-600 dark:text-slate-300">{reaction.count}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {showTime && (
                      <div
                        className={`mt-1.5 flex items-center gap-1 px-1 text-[10px] text-slate-400 dark:text-slate-500 ${
                          isStaff ? "justify-end" : "justify-start"
                        }`}
                      >
                        <span>
                          {formatTime(msg.createdAt)}
                        </span>
                        {!isStaff && (
                          <CheckCheck
                            className={`h-3 w-3 ${
                              msg.isRead ? "text-indigo-500" : "text-slate-300"
                            }`}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="flex-shrink-0 border-t border-slate-200 bg-white/95 p-4 text-xs dark:border-slate-800 dark:bg-slate-900/95">
             {/* Attachment Previews */}
            {attachments.length > 0 && (
              <div className="mb-2 flex gap-2 overflow-x-auto pb-2">
                {attachments.map((att, i) => (
                  <div key={i} className="relative flex-shrink-0">
                    {att.type === "image" ? (
                      <img src={att.url} alt="preview" className="h-16 w-16 rounded-lg object-cover border border-slate-200" />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 border border-slate-200">
                        <FileIcon className="h-6 w-6 text-slate-400" />
                      </div>
                    )}
                    <button
                      onClick={() => removeAttachment(i)}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          
            <div className="flex items-end gap-2">
              <div className="flex gap-1 pb-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={(e) => handleFileUpload(e)}
                />
                <input
                  type="file"
                  ref={imageInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e)}
                />
                
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                  title="Attach file"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => imageInputRef.current?.click()}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                  title="Upload image"
                >
                  <ImageIcon className="h-4 w-4" />
                </Button>
                <Button
                  onClick={isRecording ? stopRecording : startRecording}
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${isRecording ? "text-red-500 animate-pulse" : "text-slate-500 hover:text-indigo-600"} dark:text-slate-400 dark:hover:text-indigo-400`}
                  title={isRecording ? "Stop recording" : "Record voice"}
                >
                  <Mic className="h-4 w-4" />
                </Button>
              </div>

              <div className="relative flex-1">
                {isRecording ? (
                  <div className="flex h-[40px] w-full items-center rounded-2xl border border-red-200 bg-red-50 px-4 text-red-600">
                    <span className="animate-pulse font-medium">Recording... {formatRecordingTime(recordingTime)}</span>
                  </div>
                ) : (
                  <>
                    <Input
                        ref={inputRef}
                        value={newMessage}
                        onChange={handleMessageChange}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                      placeholder="Type your reply..."
                      disabled={isSending}
                      maxLength={500}
                      className="min-h-[40px] w-full rounded-2xl border-slate-200 bg-slate-50 py-2.5 pl-4 pr-4 text-xs focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </>
                )}
              </div>

              <Button
                onClick={sendMessage}
                disabled={isSending || (!newMessage.trim() && attachments.length === 0)}
                size="icon"
                className="h-10 w-10 flex-shrink-0 rounded-full bg-emerald-600 text-white shadow-md transition-transform hover:scale-105 hover:bg-emerald-700 hover:shadow-lg disabled:opacity-60 disabled:hover:scale-100"
              >
                {isSending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </Button>
            </div>
            <p className="mt-2 text-center text-[10px] text-slate-400 dark:text-slate-500">
              Press Enter to send • Shift + Enter for new line
            </p>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
