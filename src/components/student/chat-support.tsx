// src/components/student/chat-support.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, X, Plus, Loader2, Minimize2, Maximize2, CheckCheck, ArrowLeft } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "react-hot-toast";

type Message = {
  id: number;
  message: string;
  senderType: "student" | "staff";
  createdAt: string;
  sender: { Name: string; Role: string };
  isRead: boolean; // ✅ ADDED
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

export function ChatSupport() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [firstMessage, setFirstMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchConversations();
      fetchServices();
      const interval = setInterval(fetchConversations, 30000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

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
    if (isOpen && !isMinimized && inputRef.current && activeConv?.status === "open") {
      inputRef.current.focus();
    }
  }, [isOpen, isMinimized, activeConversation]);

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

  const fetchServices = async () => {
    try {
      const res = await fetch("/api/services");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setServices(data.filter((s: Service) => s.status === "Active"));
        }
      }
    } catch (error) {
      console.error("Error fetching services:", error);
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
    try {
      const res = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService,
          subject: subject.trim() || undefined,
          message: firstMessage.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setShowNewChat(false);
        setFirstMessage("");
        setSubject("");
        setSelectedService(null);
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

  const totalUnread = conversations.reduce((sum, conv) => sum + conv._count.messages, 0);
  const activeConv = conversations.find((c) => c.id === activeConversation);
  const isConversationClosed = activeConv?.status === "resolved" || activeConv?.status === "closed";

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-2xl hover:shadow-blue-500/50 transition-all hover:scale-110 flex items-center justify-center z-[9999] group"
        aria-label="Open support chat"
      >
        <MessageCircle className="h-6 w-6 group-hover:scale-110 transition-transform" />
        {totalUnread > 0 && (
          <span className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold animate-pulse ring-4 ring-white dark:ring-gray-950">
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      className={`fixed right-6 z-[9999] flex flex-col bg-white dark:bg-gray-950 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden transition-all ${
        isMinimized
          ? "bottom-6 w-80 h-16"
          : "bottom-6 w-[90vw] sm:w-96 h-[600px] sm:h-[700px]"
      }`}
      style={{ maxHeight: isMinimized ? "4rem" : "min(700px, 90vh)" }}
    >
      <div className="h-16 px-4 flex items-center justify-between bg-gradient-to-r from-blue-500 to-purple-600 text-white flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">
              {activeConv ? activeConv.service.Name : "Support Chat"}
            </h3>
            <p className="text-xs text-white/80">
              {isConversationClosed ? "Conversation closed" : "We're here to help"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMinimized(!isMinimized)}
            className="h-8 w-8 text-white hover:bg-white/20 rounded-full"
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
            }}
            className="h-8 w-8 text-white hover:bg-white/20 rounded-full"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!isMinimized && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {showNewChat ? (
            <div className="flex-1 p-4 overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Select Service <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedService || ""}
                    onChange={(e) => setSelectedService(Number(e.target.value))}
                    className="w-full p-3 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
                    disabled={isLoading}
                  >
                    <option value="">Choose a service...</option>
                    {services.map((service) => (
                      <option key={service.ServiceID} value={service.ServiceID}>
                        {service.Name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Subject (Optional)</label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief description"
                    disabled={isLoading}
                    maxLength={100}
                    className="rounded-xl"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Your Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    placeholder="How can we help you?"
                    className="w-full p-3 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-blue-500 outline-none resize-none min-h-[120px]"
                    disabled={isLoading}
                    maxLength={500}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {firstMessage.length}/500 characters
                  </p>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    onClick={startNewConversation}
                    disabled={isLoading || !selectedService || !firstMessage.trim()}
                    className="flex-1 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Starting...
                      </>
                    ) : (
                      "Start Chat"
                    )}
                  </Button>
                  <Button
                    onClick={() => setShowNewChat(false)}
                    variant="outline"
                    disabled={isLoading}
                    className="rounded-xl"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          ) : !activeConversation ? (
            <div className="flex-1 flex flex-col">
              <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                <Button
                  onClick={() => setShowNewChat(true)}
                  className="w-full rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Conversation
                </Button>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-4">
                  {conversations.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-950 dark:to-purple-950 mx-auto mb-3 flex items-center justify-center">
                        <MessageCircle className="h-8 w-8 text-blue-500" />
                      </div>
                      <p className="font-medium mb-1">No conversations yet</p>
                      <p className="text-sm text-gray-500">Start a new chat to get help!</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {conversations.map((conv) => (
                        <button
                          key={conv.id}
                          onClick={() => setActiveConversation(conv.id)}
                          className="w-full p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors border border-gray-200 dark:border-gray-800 text-left"
                        >
                          <div className="flex items-start justify-between mb-1">
                            <span className="font-semibold text-sm">{conv.service.Name}</span>
                            <Badge 
                              variant={conv.status === "open" ? "default" : "secondary"} 
                              className="text-xs"
                            >
                              {conv.status}
                            </Badge>
                          </div>
                          {conv.subject && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">{conv.subject}</p>
                          )}
                          <p className="text-xs text-gray-500 truncate">{conv.messages[0]?.message}</p>
                          {conv._count.messages > 0 && (
                            <Badge variant="destructive" className="text-xs mt-2">
                              {conv._count.messages} new
                            </Badge>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          ) : (
            <>
              <div className="p-3 border-b border-gray-200 dark:border-gray-800 flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setActiveConversation(null)}
                  className="h-8 w-8 rounded-full"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <p className="font-semibold text-sm">{activeConv?.service.Name}</p>
                  {activeConv?.subject && (
                    <p className="text-xs text-gray-500">{activeConv.subject}</p>
                  )}
                </div>
                <Badge 
                  variant={activeConv?.status === "open" ? "default" : "secondary"}
                  className={isConversationClosed ? "bg-gray-500" : ""}
                >
                  {activeConv?.status}
                </Badge>
              </div>

              <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                  {messages.map((msg, idx) => {
                    const isStudent = msg.senderType === "student";
                    const showTime = idx === messages.length - 1 || 
                      messages[idx + 1].senderType !== msg.senderType;

                    return (
                      <div key={msg.id} className={`flex ${isStudent ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%]`}>
                          <div
                            className={`rounded-2xl px-4 py-2 ${
                              isStudent
                                ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white"
                                : "bg-gray-100 dark:bg-gray-900"
                            }`}
                          >
                            {!isStudent && (
                              <p className="text-xs font-semibold mb-1 opacity-70">
                                {msg.sender.Name}
                              </p>
                            )}
                            <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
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
                                <>
                                  {msg.isRead ? (
                                    <div className="flex items-center gap-0.5" title="Seen by staff">
                                      <CheckCheck className="h-3.5 w-3.5 text-blue-400" />
                                      <span className="text-xs text-blue-400 font-medium">Seen</span>
                                    </div>
                                  ) : (
                                    <div title="Sent">
                                      <CheckCheck className="h-3.5 w-3.5 text-gray-400" />
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {isConversationClosed ? (
                <div className="p-4 border-t border-gray-200 dark:border-gray-800">
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-center">
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-2">
                      This conversation has been {activeConv?.status}
                    </p>
                    <p className="text-xs text-amber-600 dark:text-amber-400 mb-3">
                      If you need further assistance, please start a new conversation.
                    </p>
                    <Button
                      onClick={() => {
                        setActiveConversation(null);
                        setShowNewChat(true);
                      }}
                      size="sm"
                      className="rounded-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      New Conversation
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-4 border-t border-gray-200 dark:border-gray-800">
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
                      placeholder="Type a message..."
                      disabled={isSending}
                      maxLength={500}
                      className="rounded-full"
                    />
                    <Button
                      onClick={sendMessage}
                      disabled={isSending || !newMessage.trim()}
                      size="icon"
                      className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                    >
                      {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}