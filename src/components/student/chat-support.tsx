// src/components/student/chat-support.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import Script from "next/script";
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
  Phone,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useSession } from "next-auth/react";
import { CallModal } from "@/components/call/call-modal";
import { useCallService } from "@/hooks/use-call-service";

type Message = {
  id: number;
  message: string;
  senderType: "student" | "staff";
  createdAt: string;
  sender: { Name: string; Role: string };
  isRead: boolean;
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
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] =
    useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeConversation, setActiveConversation] = useState<number | null>(
    null,
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [showNewChat, setShowNewChat] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<number | null>(
    null,
  );
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Call service integration
  const {
    callStatus,
    incomingCall,
    isMuted,
    isSpeakerOn,
    jitsiContainer,
    startCall,
    answerCall,
    declineCall,
    endCall,
    toggleMute,
    toggleSpeaker,
  } = useCallService(
    activeConversation || 0,
    session?.user?.name || "Student",
    "student"
  );

  // Effects remain the same as your original code
  useEffect(() => {
    if (isOpen) {
      fetchConversations();
      fetchDepartments();
      const interval = setInterval(fetchConversations, 30000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation);
      markAsRead(activeConversation);
      const interval = setInterval(() => {
        fetchMessages(activeConversation);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [activeConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const activeConv = conversations.find((c) => c.id === activeConversation);
    if (
      isOpen &&
      !isMinimized &&
      inputRef.current &&
      activeConv?.status === "open"
    ) {
      inputRef.current.focus();
    }
  }, [isOpen, isMinimized, activeConversation, conversations]);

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
        `/api/services?departmentId=${departmentId}&activeOnly=true`,
      );
      if (res.ok) {
        const data = await res.json();
        const servicesData = Array.isArray(data) ? data : data.services || [];
        const activeServices = servicesData.filter(
          (s: Service) => s.status === "Active",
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

  const markAsRead = async (conversationId: number) => {
    try {
      await fetch(`/api/chat/conversations/${conversationId}/read`, {
        method: "POST",
      });
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeConversation || isSending) return;

    const activeConv = conversations.find((c) => c.id === activeConversation);
    if (activeConv?.status === "resolved" || activeConv?.status === "closed") {
      toast.error("This conversation has been closed. Please start a new one.");
      return;
    }

    setIsSending(true);
    const messageToSend = newMessage;
    setNewMessage("");

    try {
      const res = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversation,
          message: messageToSend,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        await fetchMessages(activeConversation);
        await fetchConversations();
      } else {
        setNewMessage(messageToSend);

        if (data.code === "CONVERSATION_CLOSED") {
          toast.error(
            "This conversation has been closed. Please start a new one.",
          );
          await fetchConversations();
        } else {
          toast.error(data.error || "Failed to send message");
        }
      }
    } catch (error) {
      setNewMessage(messageToSend);
      toast.error("Error sending message");
    } finally {
      setIsSending(false);
    }
  };

  const startNewConversation = async () => {
    if (!selectedService || !firstMessage.trim()) {
      toast.error("Please select a service and enter a message");
      return;
    }

    setIsStarting(true);

    const payload = {
      serviceId: selectedService,
      subject: subject.trim() || undefined,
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
    const now = new Date();
    const msgDate = new Date(date);
    const diffMs = now.getTime() - msgDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return msgDate.toLocaleDateString();
  };

  const totalUnread = conversations.reduce(
    (sum, conv) => sum + conv._count.messages,
    0,
  );
  const activeConv = conversations.find((c) => c.id === activeConversation);
  const isConversationClosed =
    activeConv?.status === "resolved" || activeConv?.status === "closed";


    // Floating Action Button
  if (!isOpen) {
    return (
      <>
        {/* Jitsi Script */}
        <Script
          src="https://meet.jit.si/external_api.js"
          strategy="lazyOnload"
        />

        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30 transition-all duration-200 hover:scale-105 hover:shadow-xl"
          aria-label="Open support chat"
        >
          <MessageCircle className="h-6 w-6" />
          {totalUnread > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-semibold text-white">
              {totalUnread > 9 ? "9+" : totalUnread}
            </span>
          )}
        </button>
      </>
    );
  }


  return (
    <>
      {/* Jitsi Script */}
      <Script
        src="https://meet.jit.si/external_api.js"
        strategy="lazyOnload"
      />

      {/* Call Modal */}
      <CallModal
        isOpen={callStatus !== "idle"}
        callStatus={callStatus}
        callerName={
          callStatus === "incoming"
            ? incomingCall?.callerName || "Unknown"
            : activeConv?.service.Name || "Support Staff"
        }
        callerInitial={
          callStatus === "incoming"
            ? incomingCall?.callerName.charAt(0) || "?"
            : activeConv?.service.Prefix || "?"
        }
        onAnswer={answerCall}
        onDecline={declineCall}
        onEnd={endCall}
        onMuteToggle={toggleMute}
        onSpeakerToggle={toggleSpeaker}
        isMuted={isMuted}
        isSpeakerOn={isSpeakerOn}
      />

      {/* Hidden Jitsi container */}
      <div
        ref={jitsiContainer}
        className={`fixed inset-0 z-[9998] ${callStatus === "active" ? "block" : "hidden"}`}
      />

      <div
        className={`fixed z-50 flex flex-col overflow-hidden border border-slate-200/80 bg-white/95 shadow-2xl shadow-slate-900/10 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/95 ${
          isMinimized
            ? "bottom-6 right-6 h-14 w-[320px] rounded-full"
            : "bottom-0 left-0 right-0 h-[80vh] rounded-t-3xl sm:bottom-6 sm:left-auto sm:right-6 sm:h-[620px] sm:w-[420px] sm:rounded-3xl"
        } transition-all duration-300`}
      >
        {/* Header */}
        <div className="flex h-14 flex-shrink-0 items-center justify-between border-b border-slate-200/70 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 px-4 text-white dark:border-slate-800/70">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-white/20">
              <MessageCircle className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold">
                {activeConv ? activeConv.service.Name : "Need help?"}
              </h3>
              <p className="truncate text-[11px] text-indigo-50/80">
                {isConversationClosed
                  ? "Conversation closed"
                  : "Support team typically replies within a few minutes"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMinimized((v) => !v)}
              className="h-8 w-8 rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              {isMinimized ? (
                <Maximize2 className="h-4 w-4" />
              ) : (
                <Minimize2 className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setIsOpen(false);
                setActiveConversation(null);
                setShowNewChat(false);
                setIsMinimized(false);
                setSearchQuery("");
              }}
              className="h-8 w-8 rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {!isMinimized && (
          <div className="flex min-h-0 flex-1 flex-col bg-slate-50/80 dark:bg-slate-900">
            {showNewChat ? (
              // New Chat Form
              <div className="flex-1 overflow-y-auto p-4">
                <div className="mb-4 rounded-2xl border border-indigo-100 bg-indigo-50/80 p-4 text-xs dark:border-indigo-900/40 dark:bg-indigo-950/40">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                    Student support
                  </p>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">
                    Tell the team what you need help with and the message will be
                    routed to the right office.
                  </p>
                </div>

                {/* Department */}
                <div className="space-y-1 text-xs">
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                    Department<span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedDepartment ?? ""}
                    onChange={(e) => {
                      const id = Number(e.target.value) || null;
                      setSelectedDepartment(id);
                      setSelectedService(null);
                      setServices([]);
                      if (id) fetchServices(id);
                    }}
                    disabled={isStarting}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none ring-0 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                  >
                    <option value="">Choose a department...</option>
                    {departments.map((d) => (
                      <option key={d.departmentId} value={d.departmentId}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  {selectedDepartment &&
                    departments.find((d) => d.departmentId === selectedDepartment)
                      ?.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {
                          departments.find(
                            (d) => d.departmentId === selectedDepartment,
                          )?.description
                        }
                      </p>
                    )}
                </div>

                {/* Service */}
                {selectedDepartment && (
                  <div className="mt-3 space-y-1 text-xs">
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      Service<span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedService ?? ""}
                      onChange={(e) =>
                        setSelectedService(Number(e.target.value) || null)
                      }
                      disabled={isStarting || services.length === 0}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none ring-0 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                    >
                      <option value="">
                        {services.length === 0
                          ? "No services available"
                          : "Choose a service..."}
                      </option>
                      {services.map((s) => (
                        <option key={s.ServiceID} value={s.ServiceID}>
                          {s.Name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Subject */}
                {selectedService && (
                  <div className="mt-3 space-y-1 text-xs">
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      Subject <span className="font-normal">(optional)</span>
                    </label>
                    <Input
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      disabled={isStarting}
                      maxLength={100}
                      placeholder="Brief summary of your concern"
                      className="h-9 text-xs"
                    />
                  </div>
                )}

                {/* First message */}
                {selectedService && (
                  <div className="mt-3 space-y-1 text-xs">
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      Describe your concern<span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={firstMessage}
                      onChange={(e) => setFirstMessage(e.target.value)}
                      disabled={isStarting}
                      maxLength={500}
                      placeholder="Include student ID, schedule, and any other important details to help staff respond faster."
                      className="min-h-[110px] w-full resize-none rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-900 outline-none ring-0 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                    />
                    <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{firstMessage.length}/500</span>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  <Button
                    onClick={startNewConversation}
                    disabled={
                      isStarting ||
                      !selectedDepartment ||
                      !selectedService ||
                      !firstMessage.trim()
                    }
                    className="h-9 flex-1 rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    {isStarting ? (
                      <>
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        Starting chat...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-3.5 w-3.5" />
                        Start chat
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isStarting}
                    onClick={() => {
                      setShowNewChat(false);
                      setSelectedDepartment(null);
                      setSelectedService(null);
                      setServices([]);
                      setSubject("");
                      setFirstMessage("");
                    }}
                    className="h-9 rounded-xl border-slate-200 text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
             ) : !activeConversation ? (
              // Conversation list
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex flex-shrink-0 flex-col gap-2 border-b border-slate-200/80 bg-white px-4 py-3 text-xs dark:border-slate-800/80 dark:bg-slate-900">
                  <Button
                    onClick={() => setShowNewChat(true)}
                    className="h-9 w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="mr-2 h-3.5 w-3.5" />
                    New conversation
                  </Button>
                  {conversations.length > 0 && (
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by service or subject..."
                        className="h-8 w-full rounded-xl border-slate-200 bg-slate-50 pl-8 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-3">
                  {filteredConversations.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300">
                        <MessageCircle className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {searchQuery
                          ? "No conversations found"
                          : "No conversations yet"}
                      </p>
                      <p className="mt-1 max-w-xs text-[11px]">
                        {searchQuery
                          ? "Try a different search term."
                          : "Start a chat to reach the right campus office without lining up."}
                      </p>
                      {!searchQuery && (
                        <Button
                          onClick={() => setShowNewChat(true)}
                          size="sm"
                          className="mt-3 h-8 rounded-xl bg-indigo-600 text-[11px] font-semibold text-white hover:bg-indigo-700"
                        >
                          <Plus className="mr-1.5 h-3.5 w-3.5" />
                          Start a chat
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredConversations.map((conv) => (
                        <button
                          key={conv.id}
                          onClick={() => setActiveConversation(conv.id)}
                          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700/80 dark:hover:bg-slate-900"
                        >
                          <div className="mb-1.5 flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                                {conv.service.Prefix}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-slate-50">
                                  {conv.service.Name}
                                </p>
                                {conv.subject && (
                                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                    {conv.subject}
                                  </p>
                                )}
                              </div>
                            </div>
                            <Badge
                              variant={
                                conv.status === "open" ? "default" : "secondary"
                              }
                              className={`ml-1 flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] capitalize ${
                                conv.status === "open"
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                  : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              }`}
                            >
                              {conv.status}
                            </Badge>
                          </div>
                          <p className="line-clamp-2 text-[11px] text-slate-600 dark:text-slate-400">
                            {conv.messages[0]?.message}
                          </p>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatTime(conv.lastMessageAt)}
                            </span>
                            {conv._count.messages > 0 && (
                              <span className="inline-flex items-center rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-600 dark:bg-red-900/40 dark:text-red-300">
                                {conv._count.messages} new
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              // Active conversation
              <>
                <div className="flex flex-shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-slate-800/80 dark:bg-slate-900">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setActiveConversation(null);
                      setSearchQuery("");
                    }}
                    className="h-8 w-8 rounded-full text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                    {activeConv?.service.Prefix}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-slate-50">
                      {activeConv?.service.Name}
                    </p>
                    {activeConv?.subject && (
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {activeConv.subject}
                      </p>
                    )}
                  </div>
                  
                  {/* Call button */}
                  {activeConv?.status === "open" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={startCall}
                      disabled={callStatus !== "idle"}
                      className="h-8 w-8 rounded-full text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                      title="Start voice call"
                    >
                      <Phone className="h-4 w-4" />
                    </Button>
                  )}
                  
                  <Badge
                    variant={
                      activeConv?.status === "open" ? "default" : "secondary"
                    }
                    className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] capitalize ${
                      isConversationClosed
                        ? "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                    }`}
                  >
                    {activeConv?.status}
                  </Badge>
                </div>

                {/* Messages */}
                <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4 text-xs">
                  {messages.map((msg, idx) => {
                    const isStudent = msg.senderType === "student";
                    const next = messages[idx + 1];
                    const showTime =
                      !next || next.senderType !== msg.senderType;
                    const prev = messages[idx - 1];
                    const isFirstInGroup =
                      !prev || prev.senderType !== msg.senderType;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${
                          isStudent ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div className="max-w-[78%]">
                          {!isStudent && isFirstInGroup && (
                            <div className="mb-1 flex items-center gap-2 px-1">
                              <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-400 text-[11px] font-semibold text-white">
                                {msg.sender.Name.charAt(0)}
                              </div>
                              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                                {msg.sender.Name}
                              </span>
                            </div>
                          )}
                          <div
                            className={`rounded-2xl px-3 py-2 text-[13px] leading-snug ${
                              isStudent
                                ? "bg-indigo-600 text-white"
                                : "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-50"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              {msg.message}
                            </p>
                          </div>
                          {showTime && (
                            <div
                              className={`mt-1 flex items-center gap-1 px-1 text-[10px] text-slate-400 dark:text-slate-500 ${
                                isStudent ? "justify-end" : "justify-start"
                              }`}
                            >
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString(
                                  "en-US",
                                  {
                                    hour: "numeric",
                                    minute: "2-digit",
                                    hour12: true,
                                  },
                                )}
                              </span>
                              {isStudent && (
                                <CheckCheck
                                  className={`h-3 w-3 ${
                                    msg.isRead
                                      ? "text-indigo-300"
                                      : "text-slate-400"
                                  }`}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input / closed banner */}
                {isConversationClosed ? (
                  <div className="flex-shrink-0 border-t border-slate-200/80 bg-white px-4 py-3 text-xs dark:border-slate-800/80 dark:bg-slate-900">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-center text-[11px] dark:border-amber-900/40 dark:bg-amber-950/40">
                      <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        <Archive className="h-4 w-4" />
                      </div>
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-100">
                        This conversation has been {activeConv?.status}.
                      </p>
                      <p className="mt-1 text-[11px] text-amber-800 dark:text-amber-300">
                        If you need more help, start a new conversation.
                      </p>
                      <Button
                        size="sm"
                        className="mt-2 h-8 rounded-xl bg-indigo-600 text-[11px] font-semibold text-white hover:bg-indigo-700"
                        onClick={() => {
                          setActiveConversation(null);
                          setShowNewChat(true);
                        }}
                      >
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        New conversation
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-shrink-0 border-t border-slate-200/80 bg-white px-3 py-3 text-xs dark:border-slate-800/80 dark:bg-slate-900">
                    <div className="flex gap-2">
                      <Input
                        ref={inputRef}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            sendMessage();
                          }
                        }}
                        maxLength={500}
                        placeholder="Type your message..."
                        disabled={isSending}
                        className="h-9 flex-1 rounded-xl bg-slate-50 text-xs dark:bg-slate-800"
                      />
                      <Button
                        size="icon"
                        onClick={sendMessage}
                        disabled={isSending || !newMessage.trim()}
                        className="h-9 w-9 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                      >
                        {isSending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="mt-1 text-center text-[10px] text-slate-400 dark:text-slate-500">
                      Press Enter to send • Shift + Enter for a new line
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}