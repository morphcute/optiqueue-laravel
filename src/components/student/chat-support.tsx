// src/components/student/chat-support.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  MessageCircle,
  Send,
  X,
  Plus,
  Loader2,
  Minimize2,
  Maximize2,
  CheckCheck,
  ArrowLeft,
  Search,
  Clock,
  Archive,
  Paperclip,
  Image as ImageIcon,
  Mic,
  Smile,
  FileIcon,
  Trash2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { VoiceMessage } from "@/components/ui/voice-message";
import { useChatRealtime } from "@/hooks/useChatRealtime";
import { isPusherClientEnabled } from "@/lib/pusher-client";

type Message = {
  id: number;
  message: string;
  senderType: "student" | "staff";
  createdAt: string;
  sender: { Name: string; Role: string };
  isRead: boolean;
  attachments?: { url: string; name: string; type: string }[];
  reactions?: { emoji: string; count: number; users: string[] }[];
};

type Conversation = {
  id: number;
  serviceId: number;
  subject: string | null;
  status: string;
  lastMessageAt: string;
  service: { Name: string; Prefix: string };
  messages: Message[];
  _count: { messages: number };
};

type Service = {
  ServiceID: number;
  Name: string;
  Prefix: string;
  status: string;
};

type Department = {
  departmentId: number;
  name: string;
  description: string | null;
};

export function ChatSupport() {
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeConversation, setActiveConversation] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [showNewChat, setShowNewChat] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  const [attachments, setAttachments] = useState<{ url: string; name: string; type: string }[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [reactionPopoverId, setReactionPopoverId] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Check for URL params to open chat
  useEffect(() => {
    if (searchParams?.get("chat") === "open") {
      setIsOpen(true);
      // Optional: Clean up URL without reload
      const url = new URL(window.location.href);
      url.searchParams.delete("chat");
      window.history.replaceState({}, "", url);
    }
  }, [searchParams]);

  // Initial load + SSE for list when Pusher disabled (no polling)
  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen]);

  // Load messages + SSE for messages when Pusher disabled (no polling)
  useEffect(() => {
    if (!activeConversation) return;
    fetchMessages(activeConversation);
    markAsRead(activeConversation);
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

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, attachments]); // Scroll when attachments change too (preview)

  // Focus input
  useEffect(() => {
    if (isOpen && activeConversation && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, activeConversation]);

  // Filter conversations
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredConversations(conversations);
    } else {
      const q = searchQuery.toLowerCase();
      const filtered = conversations.filter((conv) => {
        const firstMsg = conv.messages[0]?.message ?? "";
        return (
          conv.service.Name.toLowerCase().includes(q) ||
          (conv.subject ?? "").toLowerCase().includes(q) ||
          firstMsg.toLowerCase().includes(q)
        );
      });
      setFilteredConversations(filtered);
    }
  }, [searchQuery, conversations]);

  // Fetch departments when starting new chat
  useEffect(() => {
    if (showNewChat) {
      fetchDepartments();
    }
  }, [showNewChat]);

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/chat/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (error) {
      console.error("Error fetching conversations:", error);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await fetch("/api/departments");
      if (res.ok) {
        const data = await res.json();
        if (data.departments && Array.isArray(data.departments)) {
          setDepartments(data.departments);
        }
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  };

  const fetchServices = async (departmentId: number) => {
    try {
      const res = await fetch(
        `/api/services?departmentId=${departmentId}&activeOnly=true`
      );
      if (res.ok) {
        const data = await res.json();
        const servicesData = Array.isArray(data) ? data : data.services || [];
        const activeServices = servicesData.filter(
          (s: Service) => s.status === "Active"
        );
        setServices(activeServices);
      }
    } catch (error) {
      console.error("Error fetching services:", error);
      setServices([]);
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

  // Realtime (Pusher) – must be after fetchConversations/fetchMessages
  useChatRealtime({
    enabled: isOpen && isPusherClientEnabled(),
    activeConversationId: activeConversation,
    isStaff: false,
    onNewMessage: (payload) => {
      if (payload.conversationId === activeConversation) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === payload.id)) return prev;
          const msg: Message = {
            id: payload.id,
            message: payload.message,
            senderType: payload.senderType as "student" | "staff",
            createdAt: payload.createdAt,
            sender: payload.sender,
            isRead: payload.isRead,
            attachments: payload.attachments as Message["attachments"],
            reactions: [],
          };
          return [...prev, msg];
        });
      }
    },
    onListChanged: fetchConversations,
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "file" | "image") => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be selected again
    e.target.value = "";

    const formData = new FormData();
    formData.append("file", file);

    const toastId = toast.loading("Uploading...");

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setAttachments((prev) => [...prev, { url: data.url, name: data.name, type: data.type }]);
        toast.success("Uploaded!", { id: toastId });
      } else {
        toast.error("Upload failed", { id: toastId });
      }
    } catch (error) {
      toast.error("Upload error", { id: toastId });
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const chunks: BlobPart[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const file = new File([blob], "voice-message.webm", { type: "audio/webm" });
        
        const formData = new FormData();
        formData.append("file", file);
        
        const toastId = toast.loading("Uploading voice clip...");
        
        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });

          if (res.ok) {
            const data = await res.json();
            setAttachments((prev) => [...prev, { url: data.url, name: "Voice Message", type: "voice" }]);
            toast.success("Voice attached", { id: toastId });
          } else {
            toast.error("Upload failed", { id: toastId });
          }
        } catch (error) {
          toast.error("Upload error", { id: toastId });
        }
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      toast.error("Could not access microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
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
           // This logic is simplified; real logic needs current user check. 
           // For now, we'll just optimistically increment/add for immediate feedback
           // The API call below will reconcile it on next fetch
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
      // Refresh messages to get the updated reaction state
      if (activeConversation) fetchMessages(activeConversation);
    } catch (error) {
      console.error("Error toggling reaction:", error);
    }
  };

  const markAsRead = async (conversationId: number) => {
    try {
      await fetch(`/api/chat/conversations/${conversationId}/read`, {
        method: "POST",
      });
    } catch (error) {
      console.error("Error marking as read:", error);
    }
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
      // Escape special regex characters in shortcut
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

  const sendMessage = async () => {
    if ((!newMessage.trim() && attachments.length === 0) || !activeConversation || isSending) return;

    const activeConv = conversations.find((c) => c.id === activeConversation);
    if (activeConv?.status === "resolved" || activeConv?.status === "closed") {
      toast.error("This conversation has been closed. Please start a new one.");
      return;
    }

    setIsSending(true);
    const messageToSend = newMessage;
    const attachmentsToSend = [...attachments];
    
    // Optimistic UI Update (optional, but good for responsiveness)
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

      const data = await res.json();

      if (res.ok) {
        await fetchMessages(activeConversation);
        await fetchConversations();
      } else {
        // Revert on failure
        setNewMessage(messageToSend);
        setAttachments(attachmentsToSend);

        if (data.code === "CONVERSATION_CLOSED") {
          toast.error("This conversation has been closed. Please start a new one.");
          await fetchConversations();
        } else {
          toast.error(data.error || "Failed to send message");
        }
      }
    } catch (error) {
      setNewMessage(messageToSend);
      setAttachments(attachmentsToSend);
      toast.error("Error sending message");
    } finally {
      setIsSending(false);
    }
  };

  const startNewConversation = async () => {
    if (!selectedService || !firstMessage.trim() || !subject.trim()) {
      toast.error("Please fill in all required fields (Service, Subject, Message)");
      return;
    }

    setIsStarting(true);

    const payload = {
      serviceId: selectedService,
      subject: subject.trim(),
      message: firstMessage.trim(),
    };

    try {
      const res = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setShowNewChat(false);
        setFirstMessage("");
        setSubject("");
        setSelectedDepartment(null);
        setSelectedService(null);
        setServices([]);
        await fetchConversations();
        setActiveConversation(data.conversation.id);
        toast.success("Chat started! A staff member will respond soon.");
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to start conversation");
      }
    } catch (error) {
      toast.error("Error starting conversation");
    } finally {
      setIsStarting(false);
    }
  };

  const formatTime = (date: string) => {
    try {
      const now = new Date();
      const msgDate = new Date(date);
      if (isNaN(msgDate.getTime())) return "Just now";

      const diffMs = now.getTime() - msgDate.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return msgDate.toLocaleDateString();
    } catch (e) {
      return "Just now";
    }
  };

  const totalUnread = conversations.reduce(
    (sum, conv) => sum + conv._count.messages,
    0
  );
  
  const activeConv = conversations.find((c) => c.id === activeConversation);
  const isConversationClosed = activeConv?.status === "resolved" || activeConv?.status === "closed";

  // Hidden inputs for file upload
  const HiddenInputs = () => (
    <>
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        onChange={(e) => handleFileUpload(e, "file")}
      />
      <input
        type="file"
        accept="image/*"
        ref={imageInputRef}
        className="hidden"
        onChange={(e) => handleFileUpload(e, "image")}
      />
    </>
  );

  return (
    <>
      <HiddenInputs />
      
      {/* Image Viewer Modal */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
            onClick={() => setSelectedImage(null)}
          >
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              src={selectedImage}
              alt="Full view"
              className="max-h-[90vh] max-w-full rounded-lg object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Button (FAB) */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 transition-transform hover:scale-105 hover:bg-indigo-700"
            aria-label="Open support chat"
          >
            <MessageCircle className="h-8 w-8" />
            {totalUnread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white border-2 border-white dark:border-slate-900">
                {totalUnread > 9 ? "9+" : totalUnread}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Main Chat Widget */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed bottom-0 right-0 z-50 flex h-[85vh] w-full flex-col overflow-hidden rounded-t-[2rem] border border-slate-200/50 bg-white/80 shadow-2xl shadow-indigo-500/20 backdrop-blur-2xl ring-1 ring-white/50 dark:border-slate-700/50 dark:bg-slate-900/80 dark:ring-slate-800/50 sm:bottom-6 sm:right-6 sm:h-[600px] sm:max-h-[80vh] sm:w-[380px] sm:rounded-[2rem]"
          >
            {/* Header */}
            <div className="flex h-16 flex-shrink-0 items-center justify-between border-b bg-background/80 px-5 backdrop-blur-md">
              <div className="flex items-center gap-3">
                {activeConversation || showNewChat ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (showNewChat) setShowNewChat(false);
                      else setActiveConversation(null);
                    }}
                    className="h-8 w-8 rounded-full"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                )}
                
                <div className="flex flex-col">
                  <span className="text-sm font-bold leading-tight text-foreground">
                    {activeConv ? (activeConv.service?.Name || "Support Chat") : showNewChat ? "New Ticket" : "Support"}
                  </span>
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {activeConv 
                      ? (isConversationClosed ? "Ticket Closed" : "We usually reply instantly") 
                      : "How can we help?"}
                  </span>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Content Area */}
            <div className="relative flex flex-1 flex-col overflow-hidden bg-background">
              <AnimatePresence mode="wait">
                {showNewChat ? (
                  // ================= NEW CHAT FORM =================
                  <motion.div
                    key="new-chat"
                    initial={{ x: "100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "100%", opacity: 0 }}
                    className="flex h-full flex-col overflow-y-auto p-5"
                  >
                    <div className="space-y-4">
                       <div className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-200">
                         Please provide details about your issue so we can route you to the right department.
                       </div>

                       <div className="space-y-1.5">
                         <label className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Department <span className="text-red-500">*</span></label>
                         <select
                           value={selectedDepartment ?? ""}
                           onChange={(e) => {
                             const id = Number(e.target.value) || null;
                             setSelectedDepartment(id);
                             setSelectedService(null);
                             setServices([]);
                             if (id) fetchServices(id);
                           }}
                           className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
                         >
                           <option value="">Select Department</option>
                           {departments.map(d => (
                             <option key={d.departmentId} value={d.departmentId}>{d.name}</option>
                           ))}
                         </select>
                       </div>

                       <div className="space-y-1.5">
                         <label className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Service <span className="text-red-500">*</span></label>
                         <select
                           value={selectedService ?? ""}
                           onChange={(e) => setSelectedService(Number(e.target.value) || null)}
                           disabled={!selectedDepartment}
                           className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                         >
                           <option value="">Select Service</option>
                           {services.map(s => (
                             <option key={s.ServiceID} value={s.ServiceID}>{s.Name}</option>
                           ))}
                         </select>
                       </div>

                       <div className="space-y-1.5">
                         <label className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Subject <span className="text-red-500">*</span></label>
                         <Input 
                           value={subject}
                           onChange={(e) => setSubject(e.target.value)}
                           placeholder="Brief summary of your issue"
                           className="bg-white dark:bg-slate-900"
                         />
                       </div>

                       <div className="space-y-1.5">
                         <label className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Message <span className="text-red-500">*</span></label>
                         <textarea
                           value={firstMessage}
                           onChange={(e) => setFirstMessage(e.target.value)}
                           placeholder="Describe your issue in detail..."
                           className="h-32 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
                         />
                       </div>

                       <Button 
                         onClick={startNewConversation}
                         disabled={isStarting}
                         className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                       >
                         {isStarting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                         Submit Ticket
                       </Button>
                    </div>
                  </motion.div>
                ) : activeConversation ? (
                  // ================= ACTIVE CHAT VIEW =================
                  <motion.div
                    key="active-chat"
                    initial={{ x: "100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "100%", opacity: 0 }}
                    className="flex h-full flex-col"
                  >
                    {/* Messages Area */}
                    <div 
                      className="flex-1 overflow-y-auto p-4 space-y-6 [&::-webkit-scrollbar]:hidden"
                      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                      {messages.map((msg, idx) => {
                        const isStudent = msg.senderType === "student";
                        const prev = messages[idx - 1];
                        const isFirstInGroup = !prev || prev.senderType !== msg.senderType;

                        return (
                          <div
                            key={msg.id}
                            className={`group relative flex w-full ${isStudent ? "justify-end" : "justify-start"}`}
                          >
                            <div className={`flex flex-col max-w-[85%] ${isStudent ? "items-end" : "items-start"}`}>
                              
                              {!isStudent && isFirstInGroup && (
                                <div className="mb-1 ml-1 flex items-center gap-2">
                                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground shadow-sm">
                                    {msg.sender?.Name?.charAt(0) || "?"}
                                  </div>
                                  <span className="text-[10px] font-medium text-muted-foreground">
                                    {msg.sender?.Name || "Staff"}
                                  </span>
                                </div>
                              )}

                              <div
                                className={`relative w-full rounded-2xl px-4 py-3 shadow-sm transition-all duration-200 ${
                                  isStudent
                                    ? "bg-primary text-primary-foreground rounded-br-sm pr-10"
                                    : "bg-card text-card-foreground border border-border rounded-bl-sm pl-10"
                                }`}
                              >
                                {/* Attachments */}
                                {msg.attachments && msg.attachments.length > 0 && (
                                  <div className="mb-2 space-y-2">
                                    {msg.attachments.map((att, i) => (
                                      <div key={i} className="overflow-hidden rounded-lg">
                                        {att.type === "image" ? (
                                          <img 
                                            src={att.url} 
                                            alt="attachment" 
                                            className="max-h-48 w-full object-cover cursor-pointer hover:opacity-90 transition-opacity" 
                                            onClick={() => setSelectedImage(att.url)}
                                          />
                                        ) : att.type === "voice" ? (
                                          <VoiceMessage src={att.url} isSender={isStudent} />
                                        ) : (
                                          <a href={att.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded bg-background/10 p-2 text-xs hover:bg-background/20">
                                            <FileIcon className="h-4 w-4" />
                                            <span className="truncate">{att.name}</span>
                                          </a>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                                
                                {msg.message && (
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                                    {processTextToEmojis(msg.message)}
                                  </p>
                                )}
                                
                                <div className={`mt-1.5 flex items-center gap-1.5 text-[10px] ${isStudent ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                                  <span>{formatTime(msg.createdAt)}</span>
                                  {isStudent && (
                                    msg.isRead ? <span className="font-bold">Read</span> : <CheckCheck className="h-3 w-3" />
                                  )}
                                </div>

                                {/* Reactions Display */}
                                {msg.reactions && msg.reactions.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {msg.reactions.map((r, i) => (
                                      <span key={i} className="inline-flex items-center rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-medium dark:bg-white/10">
                                        {r.emoji} {r.count}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                
                                {/* Reaction Trigger Button - Positioned absolutely inside the bubble */}
                                <div className={`absolute top-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${isStudent ? "right-2" : "left-2"}`}>
                                  <button
                                    onClick={() => setReactionPopoverId(reactionPopoverId === msg.id ? null : msg.id)}
                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100/80 text-slate-500 backdrop-blur-sm hover:bg-white hover:text-indigo-600 shadow-sm dark:bg-slate-800/80 dark:text-slate-400"
                                  >
                                    <Smile className="h-3.5 w-3.5" />
                                  </button>
                                  
                                  {/* Popover */}
                                  <AnimatePresence>
                                    {reactionPopoverId === msg.id && (
                                      <motion.div
                                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.9, y: 10 }}
                                        className={`absolute bottom-full mb-2 z-[100] flex gap-1 rounded-full bg-white p-2 shadow-xl ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700 whitespace-nowrap ${isStudent ? "right-0" : "left-0"}`}
                                      >
                                        {["👍", "❤️", "😂", "😮", "😢", "😡"].map((emoji) => (
                                          <button
                                            key={emoji}
                                            onClick={() => {
                                              toggleReaction(msg.id, emoji);
                                              setReactionPopoverId(null);
                                            }}
                                            className="h-8 w-8 text-lg hover:scale-125 transition-transform"
                                          >
                                            {emoji}
                                          </button>
                                        ))}
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="bg-white p-3 border-t border-slate-100 dark:bg-slate-900 dark:border-slate-800">
                      {/* Attachment Preview */}
                      {attachments.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-2">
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

                      {/* Toolbar */}
                      <div className="flex items-center gap-1 pb-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-indigo-600 dark:text-slate-500"
                          title="Attach file"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Paperclip className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-indigo-600 dark:text-slate-500"
                          title="Upload image"
                          onClick={() => imageInputRef.current?.click()}
                        >
                          <ImageIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "h-8 w-8 text-slate-400 hover:text-indigo-600 dark:text-slate-500",
                            isRecording && "text-red-500 animate-pulse bg-red-50 hover:text-red-600 hover:bg-red-100"
                          )}
                          title={isRecording ? "Stop recording" : "Record voice"}
                          onClick={isRecording ? stopRecording : startRecording}
                        >
                          <Mic className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex gap-2">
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
                          placeholder={isConversationClosed ? "Conversation is closed" : "Type a message..."}
                          disabled={isConversationClosed || isSending}
                          className="flex-1 bg-slate-50 border-0 focus-visible:ring-1 focus-visible:ring-indigo-500 dark:bg-slate-800"
                        />
                        <Button
                          onClick={sendMessage}
                          disabled={(!newMessage.trim() && attachments.length === 0) || isConversationClosed || isSending}
                          size="icon"
                          className={cn(
                            "h-10 w-10 shrink-0 rounded-full transition-all",
                            (newMessage.trim() || attachments.length > 0) 
                              ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg" 
                              : "bg-slate-100 text-slate-400 dark:bg-slate-800"
                          )}
                        >
                          {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 ml-0.5" />}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  // ================= CONVERSATION LIST VIEW =================
                  <motion.div
                    key="list"
                    initial={{ x: "-100%", opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: "-100%", opacity: 0 }}
                    className="flex h-full flex-col"
                  >
                    <div className="p-4 border-b border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search tickets..."
                          className="pl-9 h-10 bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700"
                        />
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-2">
                      {filteredConversations.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center text-center text-slate-400 p-8">
                          <MessageCircle className="h-12 w-12 mb-3 opacity-20" />
                          <p className="text-sm">No tickets found</p>
                          <Button 
                            variant="link" 
                            onClick={() => setShowNewChat(true)}
                            className="text-indigo-600"
                          >
                            Create your first ticket
                          </Button>
                        </div>
                      ) : (
                        filteredConversations.map((conv) => (
                          <button
                            key={conv.id}
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setActiveConversation(conv.id);
                            }}
                            className="w-full text-left p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200 dark:hover:bg-slate-800 dark:hover:border-slate-700 cursor-pointer active:scale-[0.99]"
                          >
                            <div className="flex justify-between items-start mb-1">
                              <Badge variant="outline" className={cn(
                                "text-[10px] px-1.5 py-0 rounded-md font-medium",
                                conv.status === 'open' ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                                conv.status === 'pending' ? "bg-amber-50 text-amber-600 border-amber-200" :
                                "bg-slate-100 text-slate-500 border-slate-200"
                              )}>
                                {conv.status}
                              </Badge>
                              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                {formatTime(conv.lastMessageAt)}
                              </span>
                            </div>
                            
                            <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate mb-0.5">
                              {conv.service?.Name || "Unknown Service"} <span className="text-slate-400 font-normal">#{conv.id}</span>
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 truncate font-medium mb-1">
                              {conv.subject || "No Subject"}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-500 truncate line-clamp-1">
                              {conv.messages[0]?.message || "No messages yet"}
                            </p>
                            
                            {conv._count.messages > 0 && (
                              <div className="mt-2 flex justify-end">
                                <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                                  {conv._count.messages} new
                                </span>
                              </div>
                            )}
                          </button>
                        ))
                      )}
                    </div>

                    <div className="p-4 border-t border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <Button
                        onClick={() => setShowNewChat(true)}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200 dark:shadow-none"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        New Ticket
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
