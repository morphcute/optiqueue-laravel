"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  MessageCircle, Send, X, Plus, Loader2, Minimize2, Maximize2, 
  CheckCheck, ArrowLeft, Search, Paperclip,
  Clock, User, Archive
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
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeConversation, setActiveConversation] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
    if (isOpen && !isMinimized && inputRef.current && activeConv?.status === "open") {
      inputRef.current.focus();
    }
  }, [isOpen, isMinimized, activeConversation, conversations]);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredConversations(conversations);
    } else {
      const filtered = conversations.filter(conv => 
        conv.service.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.messages[0]?.message.toLowerCase().includes(searchQuery.toLowerCase())
      );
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
      const res = await fetch(`/api/services?departmentId=${departmentId}&activeOnly=true`);
      if (res.ok) {
        const data = await res.json();
        const servicesData = Array.isArray(data) ? data : data.services || [];
        const activeServices = servicesData.filter((s: Service) => s.status === "Active");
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
          toast.error("This conversation has been closed. Please start a new one.");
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

    setIsLoading(true);
    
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
      setIsLoading(false);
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

  const totalUnread = conversations.reduce((sum, conv) => sum + conv._count.messages, 0);
  const activeConv = conversations.find((c) => c.id === activeConversation);
  const isConversationClosed = activeConv?.status === "resolved" || activeConv?.status === "closed";

  // Floating Action Button
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center z-50"
        aria-label="Open support chat"
      >
        <MessageCircle className="h-6 w-6" />
        {totalUnread > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-semibold">
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      className={`fixed z-50 flex flex-col bg-white dark:bg-gray-900 shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden transition-all duration-300 ${
        isMinimized
          ? "bottom-6 right-6 w-96 h-14 rounded-lg"
          : "bottom-0 sm:bottom-6 left-0 right-0 sm:left-auto sm:right-6 w-full sm:w-[440px] h-screen sm:h-[600px] rounded-t-lg sm:rounded-lg"
      }`}
    >
      {/* Header */}
      <div className="h-14 px-4 flex items-center justify-between bg-blue-600 text-white flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm truncate">
              {activeConv ? activeConv.service.Name : "Support Chat"}
            </h3>
            <p className="text-xs text-white/80 truncate">
              {isConversationClosed ? "Conversation closed" : "We're here to help"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMinimized(!isMinimized)}
            className="h-8 w-8 text-white hover:bg-white/10"
          >
            {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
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
            className="h-8 w-8 text-white hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!isMinimized && (
        <div className="flex-1 flex flex-col overflow-hidden min-h-0 bg-gray-50 dark:bg-gray-800">
          {showNewChat ? (
            // New Chat Form
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
                <h3 className="font-semibold text-sm mb-1">Start a Conversation</h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">Get help from our support team</p>
              </div>

              {/* Department Selection */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Select Department <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedDepartment || ""}
                  onChange={(e) => {
                    const deptId = Number(e.target.value);
                    setSelectedDepartment(deptId);
                    setSelectedService(null);
                    setServices([]);
                    if (deptId) {
                      fetchServices(deptId);
                    }
                  }}
                  className="w-full p-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  disabled={isLoading}
                >
                  <option value="">Choose a department...</option>
                  {departments.map((dept) => (
                    <option key={dept.departmentId} value={dept.departmentId}>
                      {dept.name}
                    </option>
                  ))}
                </select>
                {selectedDepartment && departments.find(d => d.departmentId === selectedDepartment)?.description && (
                  <p className="text-xs text-gray-500 mt-1">
                    {departments.find(d => d.departmentId === selectedDepartment)?.description}
                  </p>
                )}
              </div>

              {/* Service Selection */}
              {selectedDepartment && (
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Select Service <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedService || ""}
                    onChange={(e) => setSelectedService(Number(e.target.value))}
                    className="w-full p-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    disabled={isLoading || services.length === 0}
                  >
                    <option value="">
                      {services.length === 0 ? "No services available" : "Choose a service..."}
                    </option>
                    {services.map((service) => (
                      <option key={service.ServiceID} value={service.ServiceID}>
                        {service.Name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Subject */}
              {selectedService && (
                <div>
                  <label className="text-sm font-medium mb-2 block">Subject (Optional)</label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief description of your issue"
                    disabled={isLoading}
                    maxLength={100}
                    className="h-10"
                  />
                </div>
              )}

              {/* Message */}
              {selectedService && (
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Your Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    placeholder="Describe your issue in detail..."
                    className="w-full p-3 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none min-h-[100px]"
                    disabled={isLoading}
                    maxLength={500}
                  />
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-xs text-gray-500">{firstMessage.length}/500 characters</p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  onClick={startNewConversation}
                  disabled={isLoading || !selectedDepartment || !selectedService || !firstMessage.trim()}
                  className="flex-1 h-10 bg-blue-600 hover:bg-blue-700"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Start Chat
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setShowNewChat(false);
                    setSelectedDepartment(null);
                    setSelectedService(null);
                    setServices([]);
                    setSubject("");
                    setFirstMessage("");
                  }}
                  variant="outline"
                  disabled={isLoading}
                  className="h-10"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : !activeConversation ? (
            // Conversations List
            <div className="flex-1 flex flex-col min-h-0">
              {/* Actions */}
              <div className="p-4 space-y-3 border-b border-gray-200 dark:border-gray-700 flex-shrink-0 bg-white dark:bg-gray-900">
                <Button
                  onClick={() => setShowNewChat(true)}
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Conversation
                </Button>
                
                {conversations.length > 0 && (
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search conversations..."
                      className="pl-9 h-9"
                    />
                  </div>
                )}
              </div>

              {/* Conversations */}
              <div className="flex-1 overflow-y-auto p-4">
                {filteredConversations.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="h-16 w-16 rounded-full bg-blue-100 dark:bg-blue-900/30 mx-auto mb-3 flex items-center justify-center">
                      <MessageCircle className="h-8 w-8 text-blue-600" />
                    </div>
                    <p className="font-semibold mb-1">
                      {searchQuery ? "No results found" : "No conversations yet"}
                    </p>
                    <p className="text-sm text-gray-500 mb-4">
                      {searchQuery ? "Try a different search term" : "Start a new chat to get help"}
                    </p>
                    {!searchQuery && (
                      <Button
                        onClick={() => setShowNewChat(true)}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Start Chatting
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredConversations.map((conv) => (
                      <button
                        key={conv.id}
                        onClick={() => setActiveConversation(conv.id)}
                        className="w-full p-3 rounded-lg hover:bg-white dark:hover:bg-gray-800 transition-colors border border-gray-200 dark:border-gray-700 text-left"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                              {conv.service.Prefix}
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="font-semibold text-sm block truncate">{conv.service.Name}</span>
                              {conv.subject && (
                                <p className="text-xs text-gray-500 truncate">{conv.subject}</p>
                              )}
                            </div>
                          </div>
                          <Badge 
                            variant={conv.status === "open" ? "default" : "secondary"} 
                            className={`text-xs ml-2 flex-shrink-0 ${
                              conv.status === "open" 
                                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" 
                                : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                            }`}
                          >
                            {conv.status}
                          </Badge>
                        </div>
                        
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
          ) : (
            // Active Conversation
            <>
              <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3 flex-shrink-0 bg-white dark:bg-gray-900">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setActiveConversation(null);
                    setSearchQuery("");
                  }}
                  className="h-8 w-8 flex-shrink-0"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                  {activeConv?.service.Prefix}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{activeConv?.service.Name}</p>
                  {activeConv?.subject && (
                    <p className="text-xs text-gray-500 truncate">{activeConv.subject}</p>
                  )}
                </div>
                <Badge 
                  variant={activeConv?.status === "open" ? "default" : "secondary"}
                  className={`text-xs flex-shrink-0 ${
                    isConversationClosed 
                      ? "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300" 
                      : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  }`}
                >
                  {activeConv?.status}
                </Badge>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 min-h-0 space-y-3">
                {messages.map((msg, idx) => {
                  const isStudent = msg.senderType === "student";
                  const showTime = idx === messages.length - 1 || 
                    messages[idx + 1].senderType !== msg.senderType;
                  const isFirstInGroup = idx === 0 || 
                    messages[idx - 1].senderType !== msg.senderType;

                  return (
                    <div key={msg.id} className={`flex ${isStudent ? "justify-end" : "justify-start"}`}>
                      <div className="max-w-[80%]">
                        {!isStudent && isFirstInGroup && (
                          <div className="flex items-center gap-2 mb-1 px-2">
                            <div className="h-6 w-6 rounded-full bg-gray-400 flex items-center justify-center text-white text-xs font-semibold">
                              {msg.sender.Name.charAt(0)}
                            </div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                              {msg.sender.Name}
                            </span>
                          </div>
                        )}
                        <div
                          className={`rounded-lg px-3 py-2 ${
                            isStudent
                              ? "bg-blue-600 text-white"
                              : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                        </div>
                        {showTime && (
                          <div className={`flex items-center gap-1 mt-1 px-2 ${isStudent ? "justify-end" : "justify-start"}`}>
                            <span className="text-xs text-gray-400">
                              {new Date(msg.createdAt).toLocaleTimeString('en-US', { 
                                hour: 'numeric', 
                                minute: '2-digit',
                                hour12: true 
                              })}
                            </span>
                            {isStudent && (
                              <div title={msg.isRead ? "Seen by staff" : "Sent"}>
                                <CheckCheck className={`h-3 w-3 ${msg.isRead ? "text-blue-400" : "text-gray-400"}`} />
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
              {isConversationClosed ? (
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0 bg-white dark:bg-gray-900">
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 text-center">
                    <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 mx-auto mb-2 flex items-center justify-center">
                      <Archive className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 mb-1">
                      This conversation has been {activeConv?.status}
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-400 mb-3">
                      If you need further assistance, please start a new conversation.
                    </p>
                    <Button
                      onClick={() => {
                        setActiveConversation(null);
                        setShowNewChat(true);
                      }}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      New Conversation
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0 bg-white dark:bg-gray-900">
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
                      className="h-10"
                    />
                    <Button
                      onClick={sendMessage}
                      disabled={isSending || !newMessage.trim()}
                      size="icon"
                      className="h-10 w-10 flex-shrink-0 bg-blue-600 hover:bg-blue-700"
                    >
                      {isSending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-400 mt-2 text-center">
                    Press Enter to send • Shift + Enter for new line
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}