import { useState, useEffect, useRef } from 'react';
import Button from '@/Components/ui/Button';
import Input from '@/Components/ui/Input';
import Badge from '@/Components/ui/Badge';
import {
    MessageCircle,
    Send,
    X,
    Plus,
    Loader2,
    ArrowLeft,
    Search,
    Paperclip,
    Image as ImageIcon,
    Mic,
    Play,
    Smile,
    FileIcon,
    CheckCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import axios from 'axios';
import { VoiceMessage } from '@/Components/ui/VoiceMessage';
import toast from 'react-hot-toast';

type Message = {
    id: number;
    message: string;
    sender_type: 'student' | 'staff';
    created_at: string;
    sender: { name: string; role: string };
    is_read: boolean;
    attachments?: { url: string; name: string; type: string }[];
    reactions?: { emoji: string; count: number; users: string[] }[];
};

type ConversationPreview = {
    message: string;
    created_at: string;
};

type Conversation = {
    id: number;
    service_id: number;
    subject: string | null;
    status: string;
    last_message_at: string;
    service: { name: string; prefix: string };
    messages: ConversationPreview[];
    _count: { messages: number };
};

type Service = {
    id: number;
    name: string;
    prefix: string;
    status: string;
};

type Department = {
    id: number;
    name: string;
    description: string | null;
};

export default function ChatSupport() {
    const [isOpen, setIsOpen] = useState(false);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeConversation, setActiveConversation] = useState<number | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [reactionPopoverId, setReactionPopoverId] = useState<number | null>(null);
    const [timestampMessageId, setTimestampMessageId] = useState<number | null>(null);

    const [showNewChat, setShowNewChat] = useState(false);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [selectedService, setSelectedService] = useState<number | null>(null);
    const [subject, setSubject] = useState('');
    const [firstMessage, setFirstMessage] = useState('');
    const [isStarting, setIsStarting] = useState(false);

    const [attachments, setAttachments] = useState<{ url: string; name: string; type: string }[]>([]);
    const [isRecording, setIsRecording] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const shouldStickToBottomRef = useRef(true);
    const forceScrollRef = useRef(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);

    const normalizeStorageUrl = (url: string) => {
        if (!url) return url;
        const uploadsIdx = url.indexOf('/api/uploads/');
        if (uploadsIdx !== -1) return url.slice(uploadsIdx);

        const storageIdx = url.indexOf('/storage/');
        if (storageIdx !== -1) {
            const rel = url.slice(storageIdx + '/storage/'.length);
            return `/api/uploads/${rel}`;
        }

        if (url.startsWith('/storage/')) {
            const rel = url.slice('/storage/'.length);
            return `/api/uploads/${rel}`;
        }

        return url;
    };

    // Fetch Conversations
    const fetchConversations = async () => {
        try {
            const res = await axios.get('/api/chat/conversations');
            const rows: any[] = Array.isArray(res.data) ? res.data : [];
            const mapped: Conversation[] = rows.map((conv) => ({
                id: Number(conv?.id),
                service_id: Number(conv?.serviceId ?? conv?.service_id ?? 0),
                subject: conv?.subject ?? null,
                status: String(conv?.status ?? ''),
                last_message_at: String(conv?.lastMessageAt ?? conv?.last_message_at ?? ''),
                service: {
                    name: String(conv?.service?.Name ?? conv?.service?.name ?? ''),
                    prefix: String(conv?.service?.Prefix ?? conv?.service?.prefix ?? ''),
                },
                messages: Array.isArray(conv?.messages)
                    ? conv.messages.map((m: any) => ({
                          message: String(m?.message ?? ''),
                          created_at: String(m?.createdAt ?? m?.created_at ?? ''),
                      }))
                    : [],
                _count: {
                    messages: Number(conv?._count?.messages ?? conv?.unread_count ?? 0),
                },
            }));
            setConversations(mapped.filter((c) => !!c.id));
        } catch (error) {
            console.error('Error fetching conversations:', error);
            setConversations([]);
        }
    };

    // Initial Load & Polling
    useEffect(() => {
        if (!isOpen) return;
        fetchConversations();
        const interval = setInterval(fetchConversations, 5000);
        return () => clearInterval(interval);
    }, [isOpen]);

    // Fetch Messages for Active Conversation
    const fetchMessages = async (conversationId: number) => {
        try {
            const res = await axios.get(`/api/chat/conversations/${conversationId}`);
            const rows: any[] = Array.isArray(res.data?.messages) ? res.data.messages : [];
            const mapped: Message[] = rows
                .map((msg) => ({
                    id: Number(msg?.id),
                    message: String(msg?.message ?? ''),
                    sender_type: (String(msg?.senderType ?? msg?.sender_type ?? '') === 'student'
                        ? 'student'
                        : 'staff') as 'student' | 'staff',
                    created_at: String(msg?.createdAt ?? msg?.created_at ?? ''),
                    sender: {
                        name: String(msg?.sender?.Name ?? msg?.sender?.name ?? 'Unknown'),
                        role: String(msg?.sender?.Role ?? msg?.sender?.role ?? 'Unknown'),
                    },
                    is_read: Boolean(msg?.isRead ?? msg?.is_read ?? false),
                    attachments: Array.isArray(msg?.attachments)
                        ? msg.attachments.map((a: any) => ({
                              ...a,
                              url: normalizeStorageUrl(String(a?.url ?? '')),
                          }))
                        : [],
                    reactions: Array.isArray(msg?.reactions) ? msg.reactions : [],
                }))
                .filter((m) => !!m.id);
            setMessages(mapped);
        } catch (error) {
            console.error('Error fetching messages:', error);
            setMessages([]);
        }
    };

    useEffect(() => {
        if (!activeConversation) return;
        fetchMessages(activeConversation);
        const interval = setInterval(() => fetchMessages(activeConversation), 3000);
        return () => clearInterval(interval);
    }, [activeConversation]);

    // Scroll to bottom
    useEffect(() => {
        if (!shouldStickToBottomRef.current && !forceScrollRef.current) return;
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        forceScrollRef.current = false;
    }, [messages, attachments]);

    // Search Filtering
    useEffect(() => {
        if (searchQuery.trim() === '') {
            setFilteredConversations(conversations);
        } else {
            const q = searchQuery.toLowerCase();
            const filtered = conversations.filter((conv) => {
                const firstMsg = conv.messages[0]?.message ?? '';
                return (
                    conv.service?.name.toLowerCase().includes(q) ||
                    (conv.subject ?? '').toLowerCase().includes(q) ||
                    firstMsg.toLowerCase().includes(q)
                );
            });
            setFilteredConversations(filtered);
        }
    }, [searchQuery, conversations]);

    // Fetch Departments
    useEffect(() => {
        if (showNewChat) {
            axios.get('/api/departments').then((res) => {
                setDepartments(res.data?.departments || []);
            });
        }
    }, [showNewChat]);

    // Fetch Services
    const fetchServices = async (departmentId: number) => {
        try {
            const res = await axios.get('/api/services', {
                params: { departmentId, activeOnly: true },
            });
            const rows: any[] = Array.isArray(res.data) ? res.data : [];
            const mapped = rows
                .map((s) => ({
                    id: Number(s?.ServiceID),
                    name: String(s?.Name ?? ''),
                    prefix: String(s?.Prefix ?? ''),
                    status: String(s?.status ?? ''),
                }))
                .filter((s) => !!s.id && !!s.name);
            setServices(mapped);
        } catch (error) {
            console.error('Error fetching services:', error);
            setServices([]);
        }
    };

    const startNewConversation = async () => {
        if (!selectedService || !firstMessage.trim() || !subject.trim()) {
            return;
        }
        setIsStarting(true);
        try {
            const res = await axios.post('/api/chat/start', {
                serviceId: selectedService,
                subject: subject.trim(),
                message: firstMessage.trim(),
            });
            setShowNewChat(false);
            setFirstMessage('');
            setSubject('');
            setSelectedDepartment(null);
            setSelectedService(null);
            await fetchConversations();
            const conversationId = Number(
                res.data?.conversation?.id ?? res.data?.conversationId ?? res.data?.id ?? 0,
            );
            if (conversationId) {
                setActiveConversation(conversationId);
            }
        } catch (error) {
            console.error('Error starting conversation:', error);
        } finally {
            setIsStarting(false);
        }
    };

    const sendMessage = async () => {
        if ((!newMessage.trim() && attachments.length === 0) || !activeConversation || isSending) return;
        setIsSending(true);
        forceScrollRef.current = true;
        try {
            await axios.post('/api/chat/send', {
                conversationId: activeConversation,
                message: newMessage.trim().length ? newMessage : null,
                attachments,
            });
            setNewMessage('');
            setAttachments([]);
            await fetchMessages(activeConversation);
            await fetchConversations();
        } catch (error) {
            console.error('Error sending message:', error);
            const anyErr: any = error;
            const data = anyErr?.response?.data;
            const msg = data?.message || data?.error || 'Failed to send message';
            toast.error(String(msg));
        } finally {
            setIsSending(false);
        }
    };

    const uploadFile = async (file: File) => {
        const contentType = file.type && file.type.trim().length ? file.type : 'application/octet-stream';
        const isImage = contentType.startsWith('image/');
        const isVideo = contentType.startsWith('video/') && !contentType.includes('webm');
        const isMedia =
            isImage ||
            contentType.startsWith('audio/') ||
            contentType.startsWith('video/') ||
            contentType.includes('webm');

        const uploadToServer = async () => {
            const formData = new FormData();
            formData.append('file', file);
            const res = await axios.post('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            return {
                url: String(res.data?.url ?? ''),
                name: String(res.data?.name ?? file.name),
                type: String(res.data?.type ?? 'file'),
            } as { url: string; name: string; type: string };
        };

        const uploadToR2 = async () => {
            const presign = await axios.post('/api/uploads/presign', {
                fileName: file.name,
                contentType,
                size: file.size,
            });
            const uploadUrl: string = presign.data?.uploadUrl;
            const method: string = presign.data?.method ?? 'PUT';
            const headers: Record<string, string> = presign.data?.headers ?? { 'Content-Type': contentType };
            const url: string = presign.data?.url;
            const name: string = presign.data?.name ?? file.name;
            const type: string = presign.data?.type ?? 'file';

            if (!uploadUrl || !url) throw new Error('R2 upload is not configured');
            const res = await fetch(uploadUrl, { method, headers, body: file });
            if (!res.ok) throw new Error('Upload failed');
            return { url, name, type };
        };

        const uploadToCloudinary = async () => {
            const sigRes = await axios.post('/api/chat/uploads/cloudinary/signature', { type: 'chat' });
            const sig = sigRes.data;
            if (!sig?.cloudName || !sig?.apiKey || !sig?.signature || !sig?.timestamp) {
                throw new Error(String(sig?.message ?? 'Cloudinary is not configured'));
            }
            const url = `https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`;
            const form = new FormData();
            form.append('file', file);
            form.append('api_key', sig.apiKey);
            form.append('timestamp', String(sig.timestamp));
            form.append('signature', sig.signature);
            form.append('folder', sig.folder);
            const res = await fetch(url, { method: 'POST', body: form });
            if (!res.ok) throw new Error('Upload failed');
            const data: any = await res.json();
            const secureUrl = String(data?.secure_url ?? '');
            if (!secureUrl) throw new Error('Upload failed');
            return { url: secureUrl, name: file.name, type: isImage ? 'image' : isVideo ? 'video' : 'voice' };
        };

        if (isMedia) {
            try {
                return await uploadToCloudinary();
            } catch {
                return await uploadToServer();
            }
        }

        return await uploadToR2();
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const uploaded = await uploadFile(file);
            if (uploaded.url) setAttachments((prev) => [...prev, uploaded]);
        } catch (error) {
            console.error('Upload failed', error);
            const anyErr: any = error;
            const data = anyErr?.response?.data;
            const msg =
                data?.errors?.file?.[0] ||
                data?.message ||
                data?.error ||
                'Upload failed';
            toast.error(String(msg));
        }
        e.target.value = '';
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const uploaded = await uploadFile(file);
            if (uploaded.url) setAttachments((prev) => [...prev, uploaded]);
        } catch (error) {
            console.error('Upload failed', error);
            const anyErr: any = error;
            const data = anyErr?.response?.data;
            const msg =
                data?.errors?.file?.[0] ||
                data?.message ||
                data?.error ||
                'Upload failed';
            toast.error(String(msg));
        }
        e.target.value = '';
    };

    const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const uploaded = await uploadFile(file);
            if (uploaded.url) setAttachments((prev) => [...prev, uploaded]);
        } catch (error) {
            console.error('Upload failed', error);
            const anyErr: any = error;
            const data = anyErr?.response?.data;
            const msg =
                data?.errors?.file?.[0] ||
                data?.message ||
                data?.error ||
                'Upload failed';
            toast.error(String(msg));
        }
        e.target.value = '';
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            const chunks: Blob[] = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            recorder.onstop = () => {
                const audioBlob = new Blob(chunks, { type: 'audio/webm' });
                const file = new File([audioBlob], 'voice-message.webm', {
                    type: 'audio/webm',
                });
                uploadFile(file)
                    .then((uploaded) => {
                        if (uploaded.url) setAttachments((prev) => [...prev, uploaded]);
                    })
                    .catch((error) => console.error('Upload failed', error))
                    .finally(() => {
                        stream.getTracks().forEach((t) => t.stop());
                    });
            };

            recorder.start();
            mediaRecorderRef.current = recorder;
            setIsRecording(true);
        } catch (error) {
            console.error('Mic error', error);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const emojiMap: Record<string, string> = {
        ':-)': '🙂',
        ':)': '🙂',
        ':-(': '☹️',
        ':(': '☹️',
        ':D': '😃',
        '<3': '❤️',
    };

    const handleMessageChange = (value: string) => {
        let next = value;
        for (const [shortcut, emoji] of Object.entries(emojiMap)) {
            if (next.endsWith(shortcut)) {
                next = next.slice(0, -shortcut.length) + emoji;
                break;
            }
        }
        setNewMessage(next);
    };

    const reactionOptions = ['👍', '❤️', '😂', '😮', '😢', '😡'];

    const formatClockTime = (date: string) => {
        try {
            const d = new Date(date);
            return d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
        } catch {
            return '';
        }
    };

    const formatTime = (date: string) => {
        try {
            const now = new Date();
            const msgDate = new Date(date);
            const diffMs = now.getTime() - msgDate.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            if (diffMins < 1) return 'Just now';
            if (diffMins < 60) return `${diffMins}m ago`;
            return msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch {
            return 'Just now';
        }
    };

    const activeConv = conversations.find((c) => c.id === activeConversation);
    const totalUnread = conversations.reduce((sum, conv) => sum + (conv._count?.messages || 0), 0);

    return (
        <>
            {/* Image Viewer */}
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
                        <img
                            src={selectedImage}
                            alt="Full view"
                            className="max-h-[90vh] max-w-full rounded-lg object-contain shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* FAB */}
            <AnimatePresence>
                {!isOpen && (
                    <button
                        type="button"
                        onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                        }}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setIsOpen(true);
                        }}
                        className="fixed bottom-6 right-6 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 transition-transform hover:scale-105 hover:bg-indigo-700"
                    >
                        <MessageCircle className="h-8 w-8" />
                        {totalUnread > 0 && (
                            <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white border-2 border-white dark:border-slate-900">
                                {totalUnread > 9 ? '9+' : totalUnread}
                            </span>
                        )}
                    </button>
                )}
            </AnimatePresence>

            {/* Chat Window */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="fixed bottom-0 right-0 z-50 flex h-[85vh] w-full flex-col overflow-hidden rounded-t-[2rem] border border-border bg-background shadow-2xl shadow-indigo-500/20 backdrop-blur-2xl sm:bottom-6 sm:right-6 sm:h-[600px] sm:max-h-[80vh] sm:w-[380px] sm:rounded-[2rem]"
                    >
                        {/* Header */}
                        <div className="flex h-16 flex-shrink-0 items-center justify-between border-b border-border bg-background px-5">
                            <div className="flex items-center gap-3">
                                {activeConversation || showNewChat ? (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            if (showNewChat) setShowNewChat(false);
                                            else setActiveConversation(null);
                                        }}
                                        className="h-8 w-8 rounded-full p-0"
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
                                        {activeConv ? activeConv.service?.name : showNewChat ? 'New Ticket' : 'Support'}
                                    </span>
                                    <span className="text-[10px] font-medium text-muted-foreground">
                                        {activeConv ? 'We usually reply instantly' : 'How can we help?'}
                                    </span>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsOpen(false)}
                                className="h-8 w-8 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground p-0"
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        </div>

                        {/* Content */}
                        <div className="relative flex flex-1 flex-col overflow-hidden bg-background">
                            <AnimatePresence mode="wait">
                                {showNewChat ? (
                                    <motion.div
                                        key="new-chat"
                                        initial={{ x: '100%', opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        exit={{ x: '100%', opacity: 0 }}
                                        className="flex h-full flex-col overflow-y-auto p-4"
                                    >
                                        <div className="space-y-4">
                                            <div className="rounded-xl border border-border bg-muted p-4 text-sm text-foreground">
                                                Please provide details about your issue so we can route you to the right department.
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-xs font-semibold uppercase text-muted-foreground">Department</label>
                                                <select
                                                    value={selectedDepartment ?? ''}
                                                    onChange={(e) => {
                                                        const id = Number(e.target.value) || null;
                                                        setSelectedDepartment(id);
                                                        setSelectedService(null);
                                                        if (id) fetchServices(id);
                                                    }}
                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                                                >
                                                    <option value="">Select Department</option>
                                                    {departments.map((d) => (
                                                        <option key={d.id} value={d.id}>{d.name}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-xs font-semibold uppercase text-muted-foreground">Service</label>
                                                <select
                                                    value={selectedService ?? ''}
                                                    onChange={(e) => setSelectedService(Number(e.target.value) || null)}
                                                    disabled={!selectedDepartment}
                                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                                                >
                                                    <option value="">Select Service</option>
                                                    {services.map((s) => (
                                                        <option key={s.id} value={s.id}>{s.name}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-xs font-semibold uppercase text-muted-foreground">Subject</label>
                                                <Input
                                                    value={subject}
                                                    onChange={(e) => setSubject(e.target.value)}
                                                    placeholder="Brief summary of your issue"
                                                    required
                                                />
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-xs font-semibold uppercase text-muted-foreground">Message</label>
                                                <textarea
                                                    value={firstMessage}
                                                    onChange={(e) => setFirstMessage(e.target.value)}
                                                    placeholder="Describe your issue in detail..."
                                                    required
                                                    className="h-32 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                                                />
                                            </div>

                                            <Button
                                                onClick={startNewConversation}
                                                disabled={isStarting}
                                                className="w-full"
                                            >
                                                {isStarting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                                                Submit Ticket
                                            </Button>
                                        </div>
                                    </motion.div>
                                ) : activeConversation ? (
                                    <motion.div
                                        key="active-chat"
                                        initial={{ x: '100%', opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        exit={{ x: '100%', opacity: 0 }}
                                        className="flex h-full flex-col"
                                    >
                                        <div
                                            ref={messagesContainerRef}
                                            onScroll={() => {
                                                const el = messagesContainerRef.current;
                                                if (!el) return;
                                                const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                                                shouldStickToBottomRef.current = distanceFromBottom < 120;
                                            }}
                                            className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide"
                                        >
                                            {messages.map((msg, idx) => {
                                                const isStudent = msg.sender_type === 'student';
                                                const prev = messages[idx - 1];
                                                const showStaffName =
                                                    !isStudent &&
                                                    (!prev ||
                                                        prev.sender_type !== 'staff' ||
                                                        prev.sender?.name !== msg.sender?.name);
                                                const hasText = String(msg.message ?? '').trim().length > 0;
                                                return (
                                                    <div key={msg.id} className={`flex w-full ${isStudent ? 'justify-end' : 'justify-start'}`}>
                                                        <div className={`flex flex-col max-w-[85%] ${isStudent ? 'items-end' : 'items-start'}`}>
                                                            {showStaffName && (
                                                                <span className="mb-1 text-[11px] font-semibold text-muted-foreground">
                                                                    {msg.sender?.name ?? 'Staff'}
                                                                </span>
                                                            )}
                                                            {msg.attachments?.map((att, i) => (
                                                                <div key={i} className="mb-2 overflow-hidden rounded-lg border border-border">
                                                                    {att.type === 'image' ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setSelectedImage(att.url)}
                                                                            className="block w-full"
                                                                        >
                                                                            <img
                                                                                src={att.url}
                                                                                alt={att.name}
                                                                                className="max-h-60 w-full object-cover"
                                                                            />
                                                                        </button>
                                                                    ) : att.type === 'video' ? (
                                                                        <video
                                                                            src={att.url}
                                                                            controls
                                                                            playsInline
                                                                            className="max-h-60 w-full bg-black object-contain"
                                                                        />
                                                                    ) : att.type === 'voice' ? (
                                                                        <VoiceMessage src={att.url} isSender={isStudent} />
                                                                    ) : (
                                                                        <a
                                                                            href={att.url}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="flex items-center gap-2 bg-card p-3 text-xs"
                                                                        >
                                                                            <FileIcon className="h-4 w-4" />
                                                                            <span>{att.name}</span>
                                                                        </a>
                                                                    )}
                                                                </div>
                                                            ))}
                                                            {hasText && (
                                                                <div
                                                                    onClick={() =>
                                                                        setTimestampMessageId((v) =>
                                                                            v === msg.id ? null : msg.id,
                                                                        )
                                                                    }
                                                                    className={`group relative w-full rounded-2xl px-4 py-3 shadow-sm ${
                                                                    isStudent ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-card text-card-foreground border border-border rounded-bl-sm'
                                                                }`}>
                                                                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setReactionPopoverId((v) => (v === msg.id ? null : msg.id))
                                                                        }
                                                                        className={`absolute -bottom-3 ${isStudent ? 'right-2' : 'left-2'} hidden h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground group-hover:flex`}
                                                                    >
                                                                        <Smile className="h-4 w-4" />
                                                                    </button>
                                                                    {reactionPopoverId === msg.id && (
                                                                        <div
                                                                            className={`absolute -bottom-14 ${isStudent ? 'right-0' : 'left-0'} z-50 rounded-2xl border border-border bg-card px-2 py-2 shadow-2xl`}
                                                                        >
                                                                            <div className="flex items-center gap-1.5">
                                                                                {reactionOptions.map((emoji) => (
                                                                                    <button
                                                                                        key={emoji}
                                                                                        type="button"
                                                                                        onClick={async () => {
                                                                                            await axios.post(
                                                                                                `/api/chat/messages/${msg.id}/react`,
                                                                                                { emoji },
                                                                                            );
                                                                                            setReactionPopoverId(null);
                                                                                            if (activeConversation) {
                                                                                                await fetchMessages(activeConversation);
                                                                                            }
                                                                                        }}
                                                                                        className="flex h-8 w-8 items-center justify-center rounded-full bg-muted/40 text-sm hover:bg-muted"
                                                                                    >
                                                                                        {emoji}
                                                                                    </button>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                    {msg.reactions && msg.reactions.length > 0 && (
                                                                        <div className={`absolute -bottom-2 ${isStudent ? 'right-0' : 'left-0'} flex gap-0.5`}>
                                                                            {msg.reactions.map((r, i) => (
                                                                                <span
                                                                                    key={i}
                                                                                    className="bg-background rounded-full px-1 py-0.5 text-[10px] border border-border shadow-sm"
                                                                                >
                                                                                    {r.emoji} {r.count}
                                                                                </span>
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                    {timestampMessageId === msg.id ? (
                                                                        <div
                                                                            className={`mt-2 text-[11px] ${
                                                                                isStudent
                                                                                    ? 'text-primary-foreground/80'
                                                                                    : 'text-muted-foreground'
                                                                            }`}
                                                                        >
                                                                            {formatClockTime(msg.created_at)}
                                                                        </div>
                                                                    ) : (
                                                                        <div className={`mt-1.5 flex items-center gap-1.5 text-[10px] ${isStudent ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                                                            <span>{formatTime(msg.created_at)}</span>
                                                                            {isStudent && (msg.is_read ? <span className="font-bold">Read</span> : <CheckCheck className="h-3 w-3" />)}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                            {!hasText && (
                                                                <div className={`relative mt-1 flex items-center gap-2 text-[10px] ${isStudent ? 'justify-end text-primary/80' : 'justify-start text-muted-foreground'}`}>
                                                                    <span>{formatTime(msg.created_at)}</span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setReactionPopoverId((v) => (v === msg.id ? null : msg.id))
                                                                        }
                                                                        className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground"
                                                                    >
                                                                        <Smile className="h-4 w-4" />
                                                                    </button>
                                                                    {reactionPopoverId === msg.id && (
                                                                        <div
                                                                            className={`absolute -bottom-12 ${isStudent ? 'right-0' : 'left-0'} z-50 rounded-2xl border border-border bg-card px-2 py-2 shadow-2xl`}
                                                                        >
                                                                            <div className="flex items-center gap-1.5">
                                                                                {reactionOptions.map((emoji) => (
                                                                                    <button
                                                                                        key={emoji}
                                                                                        type="button"
                                                                                        onClick={async () => {
                                                                                            await axios.post(
                                                                                                `/api/chat/messages/${msg.id}/react`,
                                                                                                { emoji },
                                                                                            );
                                                                                            setReactionPopoverId(null);
                                                                                            if (activeConversation) {
                                                                                                await fetchMessages(activeConversation);
                                                                                            }
                                                                                        }}
                                                                                        className="flex h-8 w-8 items-center justify-center rounded-full bg-muted/40 text-sm hover:bg-muted"
                                                                                    >
                                                                                        {emoji}
                                                                                    </button>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                    {msg.reactions && msg.reactions.length > 0 && (
                                                                        <div className="flex items-center gap-0.5">
                                                                            {msg.reactions.map((r, i) => (
                                                                                <span
                                                                                    key={i}
                                                                                    className="bg-background rounded-full px-1 py-0.5 text-[10px] border border-border shadow-sm"
                                                                                >
                                                                                    {r.emoji} {r.count}
                                                                                </span>
                                                                            ))}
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

                                        <div className="bg-card p-3 border-t border-border">
                                            {attachments.length > 0 && (
                                                <div className="mb-3 flex flex-wrap gap-2">
                                                    {attachments.map((att, i) => (
                                                        <div key={i} className="relative">
                                                            {att.type === 'image' ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSelectedImage(att.url)}
                                                                    className="block"
                                                                >
                                                                    <img
                                                                        src={att.url}
                                                                        alt={att.name}
                                                                        className="h-20 w-28 rounded-lg border border-border object-cover"
                                                                    />
                                                                </button>
                                                            ) : att.type === 'video' ? (
                                                                <video
                                                                    src={att.url}
                                                                    controls
                                                                    playsInline
                                                                    className="h-20 w-28 rounded-lg border border-border bg-black object-cover"
                                                                />
                                                            ) : att.type === 'voice' ? (
                                                                <VoiceMessage src={att.url} isSender={true} />
                                                            ) : (
                                                                <a
                                                                    href={att.url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs"
                                                                >
                                                                    <FileIcon className="h-4 w-4" />
                                                                    <span className="max-w-[180px] truncate">{att.name}</span>
                                                                </a>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setAttachments((prev) =>
                                                                        prev.filter((_, idx) => idx !== i),
                                                                    )
                                                                }
                                                                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground"
                                                            >
                                                                <X className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            <div className="flex items-end gap-2">
                                                <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                                                <input type="file" accept="image/*" ref={imageInputRef} className="hidden" onChange={handleImageUpload} />
                                                <input type="file" accept="video/*" ref={videoInputRef} className="hidden" onChange={handleVideoUpload} />
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-9 w-9 rounded-full"
                                                    onClick={() => fileInputRef.current?.click()}
                                                >
                                                    <Paperclip className="h-4 w-4 text-muted-foreground" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-9 w-9 rounded-full"
                                                    onClick={() => imageInputRef.current?.click()}
                                                >
                                                    <ImageIcon className="h-4 w-4 text-muted-foreground" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-9 w-9 rounded-full"
                                                    onClick={() => videoInputRef.current?.click()}
                                                >
                                                    <Play className="h-4 w-4 text-muted-foreground" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className={`h-9 w-9 rounded-full ${isRecording ? 'text-red-500 animate-pulse' : ''}`}
                                                    onClick={isRecording ? stopRecording : startRecording}
                                                >
                                                    <Mic className="h-4 w-4 text-muted-foreground" />
                                                </Button>
                                                <Input
                                                    value={newMessage}
                                                    onChange={(e) => handleMessageChange(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' && !e.shiftKey) {
                                                            e.preventDefault();
                                                            sendMessage();
                                                        }
                                                    }}
                                                    placeholder="Type a message..."
                                                    className="flex-1"
                                                />
                                                <Button
                                                    onClick={sendMessage}
                                                    disabled={(!newMessage.trim() && attachments.length === 0) || isSending}
                                                    size="sm"
                                                    className="h-9 w-9 rounded-full p-0"
                                                >
                                                    {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 ml-0.5" />}
                                                </Button>
                                            </div>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="list"
                                        initial={{ x: '-100%', opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        exit={{ x: '-100%', opacity: 0 }}
                                        className="flex h-full flex-col"
                                    >
                                        <div className="p-4 border-b border-border bg-card">
                                            <div className="relative">
                                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    value={searchQuery}
                                                    onChange={(e) => setSearchQuery(e.target.value)}
                                                    placeholder="Search tickets..."
                                                    className="pl-9"
                                                />
                                            </div>
                                        </div>

                                        <div className="flex-1 overflow-y-auto p-2 space-y-2">
                                            {filteredConversations.length === 0 ? (
                                                <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground p-8">
                                                    <MessageCircle className="h-12 w-12 mb-3 opacity-20" />
                                                    <p className="text-sm">No tickets found</p>
                                                    <button onClick={() => setShowNewChat(true)} className="text-primary text-sm hover:underline mt-2">
                                                        Create your first ticket
                                                    </button>
                                                </div>
                                            ) : (
                                                filteredConversations.map((conv) => (
                                                    <button
                                                        key={conv.id}
                                                        onClick={() => setActiveConversation(conv.id)}
                                                        className="w-full text-left p-3 rounded-xl hover:bg-muted/50 transition-colors border border-transparent hover:border-border"
                                                    >
                                                        <div className="flex justify-between items-start mb-1">
                                                            <Badge variant={String(conv.status).toLowerCase() === 'open' ? 'success' : 'secondary'}>
                                                                {conv.status}
                                                            </Badge>
                                                            <span className="text-[10px] text-muted-foreground">
                                                                {formatTime(conv.last_message_at)}
                                                            </span>
                                                        </div>
                                                        <h4 className="font-semibold text-sm text-foreground truncate mb-0.5">
                                                            {conv.service?.name} <span className="text-muted-foreground font-normal">#{conv.id}</span>
                                                        </h4>
                                                        <p className="text-xs text-muted-foreground truncate font-medium mb-1">
                                                            {conv.subject}
                                                        </p>
                                                    </button>
                                                ))
                                            )}
                                        </div>

                                        <div className="p-4 border-t border-border bg-card">
                                            <Button onClick={() => setShowNewChat(true)} className="w-full">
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
