"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  MessageCircle, Send, Search, Loader2, CheckCheck, 
  User, Clock, CheckCircle, Archive,
  RefreshCw, AlertCircle, ArrowLeft
} from "lucide-react";
import { toast } from "react-hot-toast";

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
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeConversation, setActiveConversation] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation);
      const interval = setInterval(() => fetchMessages(activeConversation), 5000);
      return () => clearInterval(interval);
    }
  }, [activeConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    let filtered = conversations;

    if (statusFilter !== "all") {
      filtered = filtered.filter(conv => conv.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(conv => 
        conv.service.Name.toLowerCase().includes(query) ||
        conv.student.Name.toLowerCase().includes(query) ||
        conv.student.Email.toLowerCase().includes(query) ||
        conv.subject?.toLowerCase().includes(query) ||
        conv.messages[0]?.message.toLowerCase().includes(query)
      );
    }

    setFilteredConversations(filtered);
  }, [searchQuery, statusFilter, conversations]);

  useEffect(() => {
    if (activeConversation && window.innerWidth < 768) {
      setShowSidebar(false);
    }
  }, [activeConversation]);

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
        toast.success("Message sent");
      } else {
        const data = await res.json();
        setNewMessage(messageToSend);
        toast.error(data.error || "Failed to send message");
      }
    } catch (error) {
      setNewMessage(messageToSend);
      toast.error("Error sending message");
    } finally {
      setIsSending(false);
    }
  };

  const updateStatus = async (status: "open" | "resolved" | "closed" | "pending") => {
    if (!activeConversation || isUpdatingStatus) return;

    setIsUpdatingStatus(true);
    try {
      const res = await fetch(`/api/chat/conversations/${activeConversation}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        await fetchConversations();
        toast.success(`Conversation marked as ${status}`);
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to update status");
      }
    } catch (error) {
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
      case "open": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "pending": return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "resolved": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "closed": return "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
      default: return "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const totalUnread = conversations.reduce((sum, conv) => sum + conv._count.messages, 0);
  const activeConv = conversations.find((c) => c.id === activeConversation);

  const handleBackToDashboard = () => {
    router.push("/dashboard");
  };

  const handleBackToList = () => {
    setActiveConversation(null);
    setShowSidebar(true);
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar - Conversations List */}
      <div className={`${
        showSidebar ? "flex" : "hidden"
      } md:flex w-full md:w-96 border-r border-gray-200 dark:border-gray-700 flex-col bg-white dark:bg-gray-900`}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-blue-600 text-white flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <Button
                onClick={handleBackToDashboard}
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-white hover:bg-white/10 flex-shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                <MessageCircle className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-semibold text-sm">Support Chats</h2>
                <p className="text-xs text-white/80">Staff Dashboard</p>
              </div>
            </div>
            <Button
              onClick={fetchConversations}
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/10"
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/60" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="pl-9 h-9 bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:bg-white/30"
            />
          </div>
        </div>

        {/* Status Filter */}
        <div className="p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex-shrink-0">
          <div className="flex gap-2 overflow-x-auto">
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
                className={`flex-shrink-0 text-xs ${
                  statusFilter === value ? "bg-blue-600 hover:bg-blue-700" : ""
                }`}
              >
                <Icon className="h-3 w-3 mr-1" />
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <div className="flex justify-around text-center">
            <div>
              <p className="text-lg font-semibold text-blue-600">{totalUnread}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Unread</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-green-600">
                {conversations.filter(c => c.status === "open").length}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Open</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-600">
                {conversations.length}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Total</p>
            </div>
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <div className="h-16 w-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-3">
                <MessageCircle className="h-8 w-8 text-blue-600" />
              </div>
              <p className="font-semibold mb-1">
                {searchQuery || statusFilter !== "all" ? "No results found" : "No conversations"}
              </p>
              <p className="text-sm text-gray-500">
                {searchQuery || statusFilter !== "all" 
                  ? "Try adjusting your filters"
                  : "Conversations will appear here"}
              </p>
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setActiveConversation(conv.id)}
                  className={`w-full p-3 rounded-lg transition-all border text-left ${
                    activeConversation === conv.id
                      ? "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800"
                      : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-200 dark:hover:border-blue-800"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                        {conv.service.Prefix}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm truncate">{conv.student.Name}</p>
                        <p className="text-xs text-gray-500 truncate">{conv.service.Name}</p>
                      </div>
                    </div>
                    <Badge className={`text-xs ml-2 flex-shrink-0 ${getStatusColor(conv.status)}`}>
                      {conv.status}
                    </Badge>
                  </div>

                  {conv.subject && (
                    <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 truncate">
                      {conv.subject}
                    </p>
                  )}

                  <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">
                    {conv.messages[0]?.message}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Clock className="h-3 w-3" />
                      {formatTime(conv.lastMessageAt)}
                    </div>
                    {conv._count.messages > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {conv._count.messages} new
                      </Badge>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      {!activeConversation ? (
        <div className="hidden md:flex flex-1 items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="h-20 w-20 rounded-full bg-blue-100 dark:bg-blue-900/30 mx-auto mb-4 flex items-center justify-center">
              <MessageCircle className="h-10 w-10 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Select a Conversation</h3>
            <p className="text-gray-500 mb-4">
              Choose a conversation from the list to view messages and respond to students
            </p>
            <div className="flex items-center justify-center gap-4 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span>{conversations.filter(c => c.status === "open").length} Open</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-red-500"></div>
                <span>{totalUnread} Unread</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className={`${
          showSidebar ? "hidden" : "flex"
        } md:flex flex-1 flex-col`}>
          {/* Chat Header */}
          <div className="p-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Button
                  onClick={handleBackToList}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 md:hidden flex-shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                  {activeConv?.service.Prefix}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate">{activeConv?.student.Name}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1 truncate">
                    <User className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{activeConv?.student.Email}</span>
                  </p>
                </div>
              </div>

              {/* Status Dropdown */}
              <select
                value={activeConv?.status}
                onChange={(e) => updateStatus(e.target.value as any)}
                disabled={isUpdatingStatus}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 outline-none flex-shrink-0"
              >
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {activeConv?.subject && (
              <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-0.5">Subject:</p>
                <p className="text-xs text-gray-700 dark:text-gray-300">{activeConv.subject}</p>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, idx) => {
              const isStaff = msg.senderType === "staff";
              const showTime = idx === messages.length - 1 || 
                messages[idx + 1].senderType !== msg.senderType;
              const isFirstInGroup = idx === 0 || 
                messages[idx - 1].senderType !== msg.senderType;

              return (
                <div key={msg.id} className={`flex ${isStaff ? "justify-end" : "justify-start"}`}>
                  <div className="max-w-[85%] md:max-w-[75%]">
                    {isFirstInGroup && (
                      <div className={`flex items-center gap-2 mb-1 px-2 ${isStaff ? "justify-end" : "justify-start"}`}>
                        {!isStaff && (
                          <div className="h-6 w-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-semibold">
                            {msg.sender.Name.charAt(0)}
                          </div>
                        )}
                        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                          {msg.sender.Name}
                        </span>
                      </div>
                    )}
                    <div
                      className={`rounded-lg px-3 py-2 ${
                        isStaff
                          ? "bg-green-600 text-white"
                          : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                    </div>
                    {showTime && (
                      <div className={`flex items-center gap-1 mt-1 px-2 ${isStaff ? "justify-end" : "justify-start"}`}>
                        <span className="text-xs text-gray-400">
                          {new Date(msg.createdAt).toLocaleTimeString('en-US', { 
                            hour: 'numeric', 
                            minute: '2-digit',
                            hour12: true 
                          })}
                        </span>
                        {!isStaff && (
                          <div title={msg.isRead ? "Read" : "Delivered"}>
                            <CheckCheck className={`h-3 w-3 ${msg.isRead ? "text-blue-500" : "text-gray-400"}`} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex-shrink-0">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Type your message..."
                disabled={isSending}
                maxLength={500}
                className="h-10 text-sm"
              />
              <Button
                onClick={sendMessage}
                disabled={isSending || !newMessage.trim()}
                size="icon"
                className="h-10 w-10 flex-shrink-0 bg-green-600 hover:bg-green-700"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-400 mt-1.5 text-center hidden sm:block">
              Press Enter to send • Shift + Enter for new line
            </p>
          </div>
        </div>
      )}
    </div>
  );
}