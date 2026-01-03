// ============================================
// src/components/chat/staff-chat-page.tsx
// Fully Responsive Staff Chat
// ============================================

"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, MessageCircle, Search, MoreVertical, CheckCheck, Check, ArrowLeft, X } from "lucide-react";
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
  subject?: string | null;
  status: string;
  lastMessageAt: string;
  student: { Name: string; Email: string };
  service: { Name: string; Prefix: string };
  messages: Message[];
  participants: {
    user: { Name: string };
    counter: { Name: string };
  }[];
  _count: { messages: number };
};

export default function StaffChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "resolved">("all");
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
      markAsRead(activeConversation);
      const interval = setInterval(() => fetchMessages(activeConversation), 5000);
      return () => clearInterval(interval);
    }
  }, [activeConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Hide sidebar on mobile when conversation is selected
  useEffect(() => {
    if (activeConversation && window.innerWidth < 640) {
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

  const markAsRead = async (conversationId: number) => {
    try {
      await fetch(`/api/chat/conversations/${conversationId}/read`, {
        method: "POST",
      });
      await fetchConversations();
    } catch (error) {
      console.error("Error marking as read:", error);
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
        inputRef.current?.focus();
      } else {
        setNewMessage(messageToSend);
        toast.error("Failed to send message");
      }
    } catch (error) {
      setNewMessage(messageToSend);
      toast.error("Error sending message");
    } finally {
      setIsSending(false);
    }
  };

  const updateStatus = async (status: "open" | "resolved") => {
    if (!activeConversation) return;

    try {
      const res = await fetch(`/api/chat/conversations/${activeConversation}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        toast.success(`Conversation ${status}`);
        await fetchConversations();
        const updatedConv = conversations.find(c => c.id === activeConversation);
        if (updatedConv) {
          updatedConv.status = status;
          setConversations([...conversations]);
        }
      } else {
        toast.error("Failed to update status");
      }
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleBackToList = () => {
    setActiveConversation(null);
    setShowSidebar(true);
  };

  const activeConv = conversations.find((c) => c.id === activeConversation);
  
  const filteredConvs = conversations.filter((conv) => {
    let matchesFilter = false;
    const convStatus = conv.status.toLowerCase();
    
    if (filter === "all") {
      matchesFilter = true;
    } else if (filter === "open") {
      matchesFilter = convStatus === "open" || convStatus === "pending";
    } else if (filter === "resolved") {
      matchesFilter = convStatus === "resolved" || convStatus === "closed";
    }
    
    const matchesSearch = 
      conv.student.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.service.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (conv.subject && conv.subject.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesFilter && matchesSearch;
  });

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return d.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-950 dark:to-gray-900 overflow-hidden">
      {/* Sidebar - Responsive */}
      <div className={`${
        showSidebar ? 'flex' : 'hidden sm:flex'
      } w-full sm:w-80 lg:w-96 flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 absolute sm:relative z-10 h-full`}>
        <div className="p-3 sm:p-4 border-b border-gray-200 dark:border-gray-800 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-lg sm:text-xl font-bold flex items-center gap-2">
              <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              </div>
              <span className="hidden sm:inline">Support Chat</span>
              <span className="sm:hidden">Chat</span>
            </h1>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.location.href = '/dashboard'}
              className="text-xs sm:text-sm"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
              <span className="hidden md:inline">Dashboard</span>
            </Button>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-sm"
            />
          </div>

          <div className="flex gap-1.5 sm:gap-2 mt-3">
            {(["all", "open", "resolved"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 px-2 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                  filter === f
                    ? "bg-blue-500 text-white shadow-lg shadow-blue-500/30"
                    : "bg-gray-100 dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800"
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2">
            {filteredConvs.length === 0 ? (
              <div className="text-center py-8 sm:py-12 px-4">
                <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-gray-100 dark:bg-gray-900 mx-auto mb-3 flex items-center justify-center">
                  <MessageCircle className="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" />
                </div>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  No conversations found
                </p>
              </div>
            ) : (
              filteredConvs.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setActiveConversation(conv.id)}
                  className={`w-full p-2.5 sm:p-3 rounded-xl text-left transition-all mb-1 group ${
                    activeConversation === conv.id
                      ? "bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 shadow-md"
                      : "hover:bg-gray-50 dark:hover:bg-gray-900"
                  }`}
                >
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-600 flex items-center justify-center text-white font-semibold flex-shrink-0 text-sm sm:text-base">
                      {conv.student.Name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-xs sm:text-sm truncate">
                          {conv.student.Name}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 flex-shrink-0">
                          {formatTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 truncate">
                        {conv.service.Name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 truncate">
                        {conv.messages[0]?.message || "No messages"}
                      </p>
                      <div className="flex items-center gap-1.5 sm:gap-2 mt-2">
                        {conv._count.messages > 0 && (
                          <Badge className="h-4 sm:h-5 bg-red-500 hover:bg-red-500 text-white text-xs px-1.5 sm:px-2">
                            {conv._count.messages}
                          </Badge>
                        )}
                        <Badge variant={conv.status === "open" ? "default" : "secondary"} className="text-xs h-4 sm:h-5">
                          {conv.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area - Responsive */}
      <div className={`${
        showSidebar ? 'hidden sm:flex' : 'flex'
      } flex-1 flex-col w-full`}>
        {!activeConv ? (
          <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
            <div className="text-center">
              <div className="h-16 w-16 sm:h-24 sm:w-24 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 mx-auto mb-3 sm:mb-4 flex items-center justify-center">
                <MessageCircle className="h-8 w-8 sm:h-12 sm:w-12 text-blue-500" />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold mb-2">Select a conversation</h3>
              <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-base">
                Choose a conversation to start chatting
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header - Mobile Responsive */}
            <div className="h-14 sm:h-16 px-3 sm:px-6 flex items-center justify-between border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 flex-shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBackToList}
                  className="sm:hidden h-8 w-8 rounded-full flex-shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-600 flex items-center justify-center text-white font-semibold flex-shrink-0 text-sm">
                  {activeConv.student.Name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-xs sm:text-sm truncate">{activeConv.student.Name}</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {activeConv.service.Name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                {activeConv.status === "open" && (
                  <Button
                    onClick={() => updateStatus("resolved")}
                    size="sm"
                    className="bg-green-500 hover:bg-green-600 text-white text-xs h-8 px-2 sm:px-3"
                  >
                    <span className="hidden xs:inline">Mark </span>Resolved
                  </Button>
                )}
                {activeConv.status === "resolved" && (
                  <Button
                    onClick={() => updateStatus("open")}
                    size="sm"
                    variant="outline"
                    className="text-xs h-8 px-2 sm:px-3"
                  >
                    Reopen
                  </Button>
                )}
              </div>
            </div>

            {/* Messages - Responsive */}
            <ScrollArea className="flex-1 p-3 sm:p-6 bg-gray-50 dark:bg-gray-950/50">
              <div className="max-w-4xl mx-auto space-y-3 sm:space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center py-8 sm:py-12">
                    <p className="text-gray-500 dark:text-gray-400 text-sm">No messages yet</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isStaff = msg.senderType === "staff";
                    const showAvatar = idx === 0 || messages[idx - 1].senderType !== msg.senderType;
                    const showTime = idx === messages.length - 1 || 
                                    messages[idx + 1].senderType !== msg.senderType ||
                                    new Date(messages[idx + 1].createdAt).getTime() - new Date(msg.createdAt).getTime() > 300000;

                    return (
                      <div key={msg.id} className={`flex ${isStaff ? "justify-end" : "justify-start"}`}>
                        <div className={`flex gap-1.5 sm:gap-2 max-w-[90%] sm:max-w-[85%] md:max-w-[70%] ${isStaff ? "flex-row-reverse" : "flex-row"}`}>
                          {showAvatar && !isStaff && (
                            <div className="h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                              {activeConv.student.Name.charAt(0)}
                            </div>
                          )}
                          {!showAvatar && !isStaff && <div className="w-6 sm:w-8 hidden sm:block" />}
                          
                          <div className="flex-1 min-w-0">
                            <div
                              className={`rounded-2xl px-3 py-2 sm:px-4 ${
                                isStaff
                                  ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white"
                                  : "bg-white dark:bg-gray-900 shadow-sm"
                              }`}
                            >
                              <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
                                {msg.message}
                              </p>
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
                                {isStaff && (
                                  <>
                                    {msg.isRead ? (
                                      <div className="flex items-center gap-0.5" title="Read by student">
                                        <CheckCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-blue-400" />
                                        <span className="text-xs text-blue-400 font-medium hidden xs:inline">Read</span>
                                      </div>
                                    ) : (
                                      <div title="Delivered">
                                        <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-gray-400" />
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input Area - Responsive */}
            <div className="p-3 sm:p-4 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 flex-shrink-0">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-end gap-2">
                  <div className="flex-1 relative">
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
                      placeholder="Type a message..."
                      disabled={isSending}
                      className="pr-4 py-4 sm:py-5 md:py-6 rounded-full bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                    />
                  </div>
                  <Button
                    onClick={sendMessage}
                    disabled={isSending || !newMessage.trim()}
                    size="icon"
                    className="h-10 w-10 sm:h-11 sm:w-11 md:h-12 md:w-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 shadow-lg flex-shrink-0"
                  >
                    <Send className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}