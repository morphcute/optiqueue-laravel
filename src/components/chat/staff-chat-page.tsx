// src/app/(dashboard)/staff-chat/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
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
  const { data: session } = useSession();
  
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
    session?.user?.name || "Staff",
    "staff"
  );

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation);
      const interval = setInterval(
        () => fetchMessages(activeConversation),
        5000,
      );
      return () => clearInterval(interval);
    }
  }, [activeConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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
          conv.service.Name.toLowerCase().includes(query) ||
          conv.student.Name.toLowerCase().includes(query) ||
          conv.student.Email.toLowerCase().includes(query) ||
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

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeConversation || isSending) return;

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

      if (res.ok) {
        await fetchMessages(activeConversation);
        await fetchConversations();
      } else {
        const data = await res.json();
        setNewMessage(messageToSend);
        toast.error(data.error || "Failed to send message");
      }
    } catch {
      setNewMessage(messageToSend);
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
            : activeConv?.student.Name || "Student"
        }
        callerInitial={
          callStatus === "incoming"
            ? incomingCall?.callerName.charAt(0) || "?"
            : activeConv?.student.Name.charAt(0) || "?"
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

      <div className="flex h-screen bg-slate-50 dark:bg-slate-900">
        {/* LEFT: Inbox / Sidebar */}
        <div
          className={`${
            showSidebar ? "flex" : "hidden"
          } w-full flex-col border-r border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 md:flex md:w-80 lg:w-96`}
        >
          {/* Top bar */}
          <div className="flex flex-shrink-0 items-center justify-between border-b border-slate-200 bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 px-4 py-3 text-white dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                onClick={handleBackToDashboard}
                variant="ghost"
                size="icon"
                className="h-8 w-8 flex-shrink-0 rounded-full bg-white/10 text-white hover:bg-white/15"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-white/20">
                <MessageCircle className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">Support inbox</p>
                <p className="truncate text-[11px] text-indigo-50/80">
                  {totalUnread} unread • {conversations.length} total
                </p>
              </div>
            </div>
            <Button
              onClick={fetchConversations}
              variant="ghost"
              size="icon"
              className="h-8 w-8 flex-shrink-0 rounded-full bg-white/10 text-white hover:bg-white/15"
              disabled={isLoading}
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
              />
            </Button>
          </div>

          {/* Search + filters */}
          <div className="flex flex-shrink-0 flex-col gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by student, email, or service"
                className="h-8 w-full rounded-xl border-slate-200 bg-white pl-8 text-[11px] dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto">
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
                  variant={statusFilter === value ? "default" : "outline"}
                  size="sm"
                  className={`flex-shrink-0 rounded-full px-3 text-[11px] ${
                    statusFilter === value
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  <Icon className="mr-1.5 h-3 w-3" />
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {/* Quick stats */}
          <div className="flex flex-shrink-0 justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-1 flex-col items-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm dark:bg-slate-900">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-100">
                {totalUnread}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Unread
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm dark:bg-slate-900">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                {conversations.filter((c) => c.status === "open").length}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Open
              </span>
            </div>
            <div className="flex flex-1 flex-col items-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm dark:bg-slate-900">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-100">
                {conversations.length}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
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
                {filteredConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => setActiveConversation(conv.id)}
                    className={`w-full rounded-2xl border px-3 py-2.5 text-left text-xs shadow-sm transition ${
                      activeConversation === conv.id
                        ? "border-indigo-200 bg-indigo-50/80 dark:border-indigo-800 dark:bg-slate-900"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700/70"
                    }`}
                  >
                    <div className="mb-1.5 flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                          {conv.service.Prefix}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-slate-900 dark:text-slate-50">
                            {conv.student.Name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {conv.service.Name}
                          </p>
                        </div>
                      </div>
                      <Badge
                        className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] capitalize ${getStatusColor(
                          conv.status,
                        )}`}
                      >
                        {conv.status}
                      </Badge>
                    </div>

                    {conv.subject && (
                      <p className="mb-1 truncate text-[11px] font-medium text-slate-700 dark:text-slate-200">
                        {conv.subject}
                      </p>
                    )}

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

        {/* RIGHT: Chat area */}
        {!activeConversation ? (
          <div className="hidden flex-1 items-center justify-center px-8 md:flex">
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
          </div>
        ) : (
          <div
            className={`${
              showSidebar ? "hidden" : "flex"
            } flex-1 flex-col bg-slate-50/60 dark:bg-slate-900 md:flex`}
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
                    {activeConv?.service.Prefix}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {activeConv?.student.Name}
                    </p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      <User className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">{activeConv?.student.Email}</span>
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {/* Call button */}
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
              </div>

              {activeConv?.subject && (
                <div className="rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-[11px] dark:border-sky-900/40 dark:bg-sky-950/40">
                  <p className="mb-0.5 font-semibold text-sky-700 dark:text-sky-300">
                    Subject
                  </p>
                  <p className="text-slate-700 dark:text-slate-200">
                    {activeConv.subject}
                  </p>
                </div>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-xs">
              {messages.map((msg, idx) => {
                const isStaff = msg.senderType === "staff";
                const next = messages[idx + 1];
                const showTime = !next || next.senderType !== msg.senderType;
                const prev = messages[idx - 1];
                const isFirstInGroup = !prev || prev.senderType !== msg.senderType;

                return (
                  <div
                    key={msg.id}
                    className={`flex ${isStaff ? "justify-end" : "justify-start"}`}
                  >
                    <div className="max-w-[85%] md:max-w-[75%]">
                      {isFirstInGroup && (
                        <div
                          className={`mb-1 flex items-center gap-2 px-1 ${
                            isStaff ? "justify-end" : "justify-start"
                          }`}
                        >
                          {!isStaff && (
                            <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                              {msg.sender.Name.charAt(0)}
                            </div>
                          )}
                          <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                            {msg.sender.Name}
                          </span>
                        </div>
                      )}
                      <div
                        className={`rounded-2xl px-3 py-2 text-[13px] leading-snug ${
                          isStaff
                            ? "bg-emerald-600 text-white"
                            : "border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">
                          {msg.message}
                        </p>
                      </div>
                      {showTime && (
                        <div
                          className={`mt-1 flex items-center gap-1 px-1 text-[10px] text-slate-400 dark:text-slate-500 ${
                            isStaff ? "justify-end" : "justify-start"
                          }`}
                        >
                          <span>
                            {new Date(msg.createdAt).toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </span>
                          {!isStaff && (
                            <CheckCheck
                              className={`h-3 w-3 ${
                                msg.isRead ? "text-sky-500" : "text-slate-400"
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

            {/* Input */}
            <div className="flex-shrink-0 border-t border-slate-200 bg-white/95 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/95">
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
                  placeholder="Type your reply..."
                  disabled={isSending}
                  maxLength={500}
                  className="h-9 flex-1 rounded-xl bg-slate-50 text-xs dark:bg-slate-800"
                />
                <Button
                  onClick={sendMessage}
                  disabled={isSending || !newMessage.trim()}
                  size="icon"
                  className="h-9 w-9 flex-shrink-0 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="mt-1 hidden text-center text-[10px] text-slate-400 sm:block">
                Press Enter to send • Shift + Enter for new line
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}