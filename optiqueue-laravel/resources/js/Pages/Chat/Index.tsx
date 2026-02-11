import { useState, useEffect, useRef } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import Button from '@/Components/ui/Button';
import Input from '@/Components/ui/Input';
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
    Pause,
    Play
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import axios from 'axios';
import { formatManilaDate } from '@/lib/time';
import { VoiceMessage } from '@/Components/ui/VoiceMessage';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import toast from 'react-hot-toast';

type Attachment = {
    type: 'image' | 'file' | 'voice' | 'video';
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
    senderType: 'student' | 'staff';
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
    status: 'open' | 'pending' | 'resolved' | 'closed';
    lastMessageAt: string;
    createdAt: string;
    service: { Name: string; Prefix: string };
    student: { Id?: number | null; Name: string; Email: string; LastSeenAt?: string | null };
    messages: Message[];
    _count: { messages: number };
};

export default function ChatIndex() {
    const page: any = usePage();
    const role: string = page?.props?.auth?.user?.role ?? '';
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [filteredConversations, setFilteredConversations] = useState<Conversation[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [activeConversation, setActiveConversation] = useState<number | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const [showSidebar, setShowSidebar] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [imageViewer, setImageViewer] = useState<{ url: string; name?: string } | null>(null);
    
    // Rich Media
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
    const [reactionPopoverId, setReactionPopoverId] = useState<number | null>(null);
    const [timestampMessageId, setTimestampMessageId] = useState<number | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const shouldStickToBottomRef = useRef(true);
    const forceScrollRef = useRef(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);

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

    // Fetch conversations
    const fetchConversations = async () => {
        try {
            setIsLoading(true);
            const res = await axios.get('/api/chat/conversations');
            setConversations(res.data);
        } catch (error) {
            console.error('Error fetching conversations:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Initial load & Polling for list
    useEffect(() => {
        fetchConversations();
        const interval = setInterval(fetchConversations, 10000);
        return () => clearInterval(interval);
    }, []);

    // Fetch messages
    const fetchMessages = async (id: number) => {
        try {
            const res = await axios.get(`/api/chat/conversations/${id}`);
            const rows: any[] = Array.isArray(res.data?.messages) ? res.data.messages : [];
            const normalized: Message[] = rows.map((m: any) => ({
                ...m,
                attachments: Array.isArray(m?.attachments)
                    ? m.attachments.map((a: any) => ({
                          ...a,
                          url: normalizeStorageUrl(String(a?.url ?? '')),
                      }))
                    : [],
            }));
            setMessages(normalized);
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    // Load messages & Polling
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

    // Filtering
    useEffect(() => {
        let filtered = conversations;

        if (statusFilter !== 'all') {
            filtered = filtered.filter((conv) => conv.status === statusFilter);
        }

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter((conv) => {
                const firstMsg = conv.messages[0]?.message ?? '';
                return (
                    conv.service?.Name?.toLowerCase().includes(query) ||
                    conv.student?.Name?.toLowerCase().includes(query) ||
                    conv.student?.Email?.toLowerCase().includes(query) ||
                    (conv.subject ?? '').toLowerCase().includes(query) ||
                    firstMsg.toLowerCase().includes(query)
                );
            });
        }

        setFilteredConversations(filtered);
    }, [searchQuery, statusFilter, conversations]);

    // Responsive Sidebar
    useEffect(() => {
        if (activeConversation && window.innerWidth < 768) {
            setShowSidebar(false);
        }
    }, [activeConversation]);

    useEffect(() => {
        const media = window.matchMedia('(max-width: 767px)');
        const update = () => setIsMobile(media.matches);
        update();
        if (typeof media.addEventListener === 'function') {
            media.addEventListener('change', update);
            return () => media.removeEventListener('change', update);
        }
        media.addListener(update);
        return () => media.removeListener(update);
    }, []);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setImageViewer(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    // Recording Timer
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
                type: res.data.type as Attachment['type'],
                url: res.data.url as string,
                name: res.data.name as string,
            };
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
            const type: Attachment['type'] = presign.data?.type ?? 'file';

            if (!uploadUrl || !url) throw new Error('R2 upload is not configured');
            const res = await fetch(uploadUrl, { method, headers, body: file });
            if (!res.ok) throw new Error('Upload failed');

            return { type, url, name };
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
            const type: Attachment['type'] = isImage ? 'image' : isVideo ? 'video' : 'voice';
            return { type, url: secureUrl, name: file.name };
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
            setAttachments((prev) => [...prev, uploaded]);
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
            setAttachments((prev) => [...prev, uploaded]);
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
            setAttachments((prev) => [...prev, uploaded]);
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
                const file = new File([audioBlob], 'voice-message.webm', { type: 'audio/webm' });
                uploadFile(file)
                    .then((uploaded) => {
                        setAttachments((prev) => [...prev, uploaded]);
                    })
                    .catch((error) => {
                        console.error('Upload failed', error);
                    });
            };

            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
        } catch (error) {
            console.error('Mic error', error);
        }
    };

    const stopRecording = () => {
        if (mediaRecorder && isRecording) {
            mediaRecorder.stop();
            setIsRecording(false);
            mediaRecorder.stream.getTracks().forEach((track) => track.stop());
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
                attachments
            });
            setNewMessage('');
            setAttachments([]);
            await fetchMessages(activeConversation);
            await fetchConversations();
        } catch (error) {
            console.error('Send error', error);
            const anyErr: any = error;
            const data = anyErr?.response?.data;
            const msg = data?.message || data?.error || 'Failed to send message';
            toast.error(String(msg));
        } finally {
            setIsSending(false);
        }
    };

    const updateStatus = async (status: string) => {
        if (!activeConversation) return;
        setIsUpdatingStatus(true);
        try {
            await axios.patch(`/api/chat/conversations/${activeConversation}/status`, { status });
            await fetchConversations();
        } catch (error) {
            console.error('Status update error', error);
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const toggleReaction = async (messageId: number, emoji: string) => {
        try {
            await axios.post(`/api/chat/messages/${messageId}/react`, { emoji });
            if (activeConversation) fetchMessages(activeConversation);
        } catch (error) {
            console.error('Reaction error', error);
        }
    };

    const formatTime = (date: string) => {
        try {
            return formatManilaDate(new Date(date));
        } catch {
            return '';
        }
    };

    const formatClockTime = (date: string) => {
        try {
            return new Date(date).toLocaleTimeString('en-PH', {
                hour: 'numeric',
                minute: '2-digit',
            });
        } catch {
            return '';
        }
    };

    const formatLastSeen = (lastSeenAt?: string | null) => {
        if (!lastSeenAt) return 'Offline';
        try {
            const now = Date.now();
            const then = new Date(lastSeenAt).getTime();
            if (!Number.isFinite(then)) return 'Offline';
            const diffMs = Math.max(0, now - then);
            const diffMin = Math.floor(diffMs / 60000);
            if (diffMin < 2) return 'Online';
            if (diffMin < 60) return `Active ${diffMin}m ago`;
            const diffH = Math.floor(diffMin / 60);
            if (diffH < 24) return `Active ${diffH}h ago`;
            const diffD = Math.floor(diffH / 24);
            return `Active ${diffD}d ago`;
        } catch {
            return 'Offline';
        }
    };

    const isOnline = (lastSeenAt?: string | null) => {
        if (!lastSeenAt) return false;
        const then = new Date(lastSeenAt).getTime();
        if (!Number.isFinite(then)) return false;
        const diffMin = Math.floor(Math.max(0, Date.now() - then) / 60000);
        return diffMin < 2;
    };

    const viewStudent = () => {
        const id = activeConv?.student?.Id ?? null;
        if (!id) return;
        router.visit(`/users/edit-student/${id}`);
    };

    const totalUnread = conversations.reduce((sum, conv) => sum + conv._count.messages, 0);
    const activeConv = conversations.find((c) => c.id === activeConversation);

    const emojiMap: Record<string, string> = {
        ':-)': '🙂',
        ':)': '🙂',
        ':-(': '☹️',
        ':(': '☹️',
        ':D': '😃',
        '<3': '❤️',
        ':thumbsup:': '👍',
    };

    const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;
        Object.entries(emojiMap).forEach(([shortcut, emoji]) => {
            if (value.endsWith(shortcut)) {
                value = value.slice(0, -shortcut.length) + emoji;
            }
        });
        setNewMessage(value);
    };

    const reactionOptions = ['👍', '❤️', '😂', '😮', '😢', '😡'];

    return (
        <AuthenticatedLayout header={null}>
            <Head title="Support Inbox" />
            <div className="flex h-[calc(100vh-65px)] overflow-hidden bg-background">
                {/* SIDEBAR */}
                <AnimatePresence mode="wait">
                    {(!isMobile || showSidebar) && (
                        <motion.div
                            initial={isMobile ? { opacity: 0, x: -24 } : false}
                            animate={{ opacity: 1, x: 0 }}
                            exit={isMobile ? { opacity: 0, x: -24 } : undefined}
                            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                            className="flex w-full flex-col border-r border-border bg-card md:w-80 lg:w-96"
                        >
                            {/* Top Bar */}
                            <div className="relative z-10 flex flex-shrink-0 items-center justify-between overflow-hidden border-b border-white/10 bg-indigo-600 px-5 py-5 text-white shadow-lg">
                                <div className="absolute inset-0 bg-black/10 opacity-20"></div>
                                <div className="relative flex min-w-0 items-center gap-4">
                                    <div className="min-w-0">
                                        <h1 className="truncate text-lg font-bold tracking-tight text-white/95">Support Inbox</h1>
                                        <div className="flex items-center gap-2 text-xs font-medium text-indigo-100/80">
                                            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5">
                                                <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse"></span>
                                                {totalUnread} unread
                                            </span>
                                            <span>•</span>
                                            <span>{conversations.length} total</span>
                                        </div>
                                    </div>
                                </div>
                                <Button onClick={fetchConversations} variant="ghost" size="sm" className="bg-white/10 text-white hover:bg-white/20">
                                    <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                                </Button>
                            </div>

                            {/* Search & Filters */}
                            <div className="flex flex-col gap-3 border-b border-border bg-muted/30 px-4 py-4">
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search..."
                                        className="pl-9 h-9 text-xs"
                                    />
                                </div>
                                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                    {[
                                        { value: 'all', label: 'All', icon: MessageCircle },
                                        { value: 'open', label: 'Open', icon: AlertCircle },
                                        { value: 'pending', label: 'Pending', icon: Clock },
                                        { value: 'resolved', label: 'Resolved', icon: CheckCircle },
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            onClick={() => setStatusFilter(opt.value)}
                                            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                                                statusFilter === opt.value
                                                    ? 'bg-indigo-600 text-white'
                                                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                            }`}
                                        >
                                            <opt.icon className="h-3 w-3" />
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* List */}
                            <div className="flex-1 overflow-y-auto px-2 py-2 space-y-2">
                                {filteredConversations.length === 0 ? (
                                    <div className="flex h-full flex-col items-center justify-center text-center text-xs text-muted-foreground">
                                        <p>No conversations found</p>
                                    </div>
                                ) : (
                                    filteredConversations.map((conv) => (
                                        <button
                                            key={conv.id}
                                            onClick={() => setActiveConversation(conv.id)}
                                            className={`group relative w-full overflow-hidden rounded-xl border p-4 text-left shadow-sm transition-all ${
                                                activeConversation === conv.id
                                                    ? 'border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-900/20'
                                                    : 'border-border bg-card hover:bg-muted/50'
                                            }`}
                                        >
                                            <div className="mb-2 flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${
                                                        activeConversation === conv.id ? 'bg-indigo-600' : 'bg-slate-700'
                                                    }`}>
                                                        {conv.service.Prefix}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className={`h-2 w-2 rounded-full ${
                                                                    isOnline(conv.student?.LastSeenAt)
                                                                        ? 'bg-emerald-500'
                                                                        : 'bg-muted-foreground/40'
                                                                }`}
                                                            />
                                                            <p className="truncate text-sm font-bold text-foreground">
                                                                {conv.student.Name}
                                                            </p>
                                                        </div>
                                                        <p className="truncate text-[10px] font-medium uppercase text-muted-foreground">{conv.service.Name}</p>
                                                    </div>
                                                </div>
                                                {conv._count.messages > 0 && (
                                                    <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                                                        {conv._count.messages}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="truncate text-xs font-semibold text-foreground mb-1">{conv.subject || 'No Subject'}</p>
                                            <p className="line-clamp-1 text-[11px] text-muted-foreground">{conv.messages[0]?.message || 'No messages'}</p>
                                            <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
                                                <span className="text-[10px] text-muted-foreground">
                                                    {formatLastSeen(conv.student?.LastSeenAt)}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground">
                                                    {formatTime(conv.lastMessageAt)}
                                                </span>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* CHAT AREA */}
                <AnimatePresence mode="wait">
                    {(!isMobile || !showSidebar) && (
                        <motion.div
                            key={`chat-${activeConversation ?? 'none'}`}
                            initial={isMobile ? { opacity: 0, x: 24 } : false}
                            animate={{ opacity: 1, x: 0 }}
                            exit={isMobile ? { opacity: 0, x: 24 } : undefined}
                            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                            className="flex flex-1 flex-col bg-muted/10"
                        >
                            {!activeConversation ? (
                                <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
                                    <MessageCircle className="h-12 w-12 mb-4 opacity-20" />
                                    <p>Select a conversation to start chatting</p>
                                </div>
                            ) : (
                                <>
                            {/* Header */}
                            <div className="flex items-center justify-between border-b border-border bg-card px-6 py-3 shadow-sm">
                                <div className="flex items-center gap-3">
                                    <Button onClick={() => setShowSidebar(true)} variant="ghost" size="icon" className="md:hidden">
                                        <ArrowLeft className="h-4 w-4" />
                                    </Button>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`h-2 w-2 rounded-full ${
                                                    isOnline(activeConv?.student?.LastSeenAt)
                                                        ? 'bg-emerald-500'
                                                        : 'bg-muted-foreground/40'
                                                }`}
                                            />
                                            <h2 className="text-sm font-bold text-foreground">
                                                {activeConv?.student.Name}
                                            </h2>
                                        </div>
                                        <p className="text-xs text-muted-foreground">{activeConv?.student.Email}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {formatLastSeen(activeConv?.student?.LastSeenAt)}
                                        </p>
                                        {activeConv?.subject ? (
                                            <div className="mt-2 w-fit rounded-lg border border-border bg-muted/30 px-3 py-2">
                                                <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                    Subject
                                                </div>
                                                <div className="text-xs font-semibold text-foreground">
                                                    {activeConv.subject}
                                                </div>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {role !== 'Student' && activeConv?.student?.Id ? (
                                        <Button
                                            onClick={viewStudent}
                                            variant="secondary"
                                            size="sm"
                                        >
                                            View Profile
                                        </Button>
                                    ) : null}
                                <select
                                    value={activeConv?.status}
                                    onChange={(e) => updateStatus(e.target.value)}
                                    className="h-8 rounded-lg border border-border bg-background px-3 text-xs"
                                >
                                    <option value="open">Open</option>
                                    <option value="pending">Pending</option>
                                    <option value="resolved">Resolved</option>
                                    <option value="closed">Closed</option>
                                </select>
                                </div>
                            </div>

                            {/* Messages */}
                            <div
                                ref={messagesContainerRef}
                                onScroll={() => {
                                    const el = messagesContainerRef.current;
                                    if (!el) return;
                                    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                                    shouldStickToBottomRef.current = distanceFromBottom < 120;
                                }}
                                className="flex-1 overflow-y-auto p-4 space-y-4"
                            >
                                {messages.map((msg, idx) => {
                                    const isStaff = msg.senderType === 'staff';
                                    const showTime = !messages[idx + 1] || messages[idx + 1].senderType !== msg.senderType;
                                    const prev = messages[idx - 1];
                                    const showSenderName =
                                        !prev ||
                                        prev.senderType !== msg.senderType ||
                                        prev.sender?.Name !== msg.sender?.Name;
                                    const hasText = String(msg.message ?? '').trim().length > 0;
                                    
                                    return (
                                        <motion.div
                                            key={msg.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className={`flex w-full ${isStaff ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div className={`relative max-w-[80%] ${isStaff ? 'items-end' : 'items-start'} flex flex-col`}>
                                                {showSenderName && (
                                                    <span className="mb-1 text-[11px] font-semibold text-muted-foreground">
                                                        {msg.sender?.Name ?? (isStaff ? 'Staff' : 'Student')}
                                                    </span>
                                                )}
                                                {msg.attachments?.map((att, i) => (
                                                    <div key={i} className="mb-2 overflow-hidden rounded-lg border border-border">
                                                        {att.type === 'image' ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => setImageViewer({ url: att.url, name: att.name })}
                                                                className="block w-full"
                                                            >
                                                                <img src={att.url} alt={att.name || 'attachment'} className="max-h-60 w-full object-cover" />
                                                            </button>
                                                        ) : att.type === 'video' ? (
                                                            <video
                                                                src={att.url}
                                                                controls
                                                                playsInline
                                                                className="max-h-60 w-full bg-black object-contain"
                                                            />
                                                        ) : att.type === 'voice' ? (
                                                            <VoiceMessage src={att.url} isSender={isStaff} />
                                                        ) : (
                                                            <a href={att.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 bg-card p-3 text-xs">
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
                                                        className={`group relative px-4 py-2 text-sm shadow-sm ${
                                                        isStaff
                                                            ? 'bg-indigo-600 text-white rounded-2xl rounded-tr-sm'
                                                            : 'bg-card text-foreground border border-border rounded-2xl rounded-tl-sm'
                                                    }`}>
                                                        <p className="whitespace-pre-wrap">{msg.message}</p>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setReactionPopoverId((v) => (v === msg.id ? null : msg.id))
                                                            }
                                                            className={`absolute -bottom-3 ${isStaff ? 'right-2' : 'left-2'} hidden h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground group-hover:flex`}
                                                        >
                                                            <Smile className="h-4 w-4" />
                                                        </button>
                                                        {reactionPopoverId === msg.id && (
                                                            <div
                                                                className={`absolute -bottom-14 ${isStaff ? 'right-0' : 'left-0'} z-50 rounded-2xl border border-border bg-card px-2 py-2 shadow-2xl`}
                                                            >
                                                                <div className="flex items-center gap-1.5">
                                                                    {reactionOptions.map((emoji) => (
                                                                        <button
                                                                            key={emoji}
                                                                            type="button"
                                                                            onClick={async () => {
                                                                                await toggleReaction(msg.id, emoji);
                                                                                setReactionPopoverId(null);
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
                                                            <div className="absolute -bottom-2 right-0 flex gap-0.5">
                                                                {msg.reactions.map((r, i) => (
                                                                    <span key={i} className="bg-background rounded-full px-1 py-0.5 text-[10px] border border-border shadow-sm">
                                                                        {r.emoji} {r.count}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                
                                                {timestampMessageId === msg.id && hasText ? (
                                                    <span className="mt-1 text-[10px] text-muted-foreground">
                                                        {formatClockTime(msg.createdAt)}
                                                    </span>
                                                ) : showTime && hasText ? (
                                                    <span className="mt-1 text-[10px] text-muted-foreground">
                                                        {formatTime(msg.createdAt)}
                                                    </span>
                                                ) : null}
                                                {showTime && !hasText && (
                                                    <div className="relative mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                                                        <span>{formatTime(msg.createdAt)}</span>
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
                                                                className={`absolute -bottom-12 ${isStaff ? 'right-0' : 'left-0'} z-50 rounded-2xl border border-border bg-card px-2 py-2 shadow-2xl`}
                                                            >
                                                                <div className="flex items-center gap-1.5">
                                                                    {reactionOptions.map((emoji) => (
                                                                        <button
                                                                            key={emoji}
                                                                            type="button"
                                                                            onClick={async () => {
                                                                                await toggleReaction(msg.id, emoji);
                                                                                setReactionPopoverId(null);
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
                                                                    <span key={i} className="bg-background rounded-full px-1 py-0.5 text-[10px] border border-border shadow-sm">
                                                                        {r.emoji} {r.count}
                                                                    </span>
                                                                ))}
                                                            </div>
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
                            <div className="border-t border-border bg-card p-4">
                                {attachments.length > 0 && (
                                    <div className="mb-3 flex flex-wrap gap-2">
                                        {attachments.map((att, i) => (
                                            <div key={i} className="relative">
                                                {att.type === 'image' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setImageViewer({ url: att.url, name: att.name })}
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
                                    <div className="flex gap-1">
                                        <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                                        <input type="file" accept="image/*" ref={imageInputRef} className="hidden" onChange={handleImageUpload} />
                                        <input type="file" accept="video/*" ref={videoInputRef} className="hidden" onChange={handleVideoUpload} />
                                        <Button variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()}>
                                            <Paperclip className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => imageInputRef.current?.click()}>
                                            <ImageIcon className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => videoInputRef.current?.click()}>
                                            <Play className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={isRecording ? stopRecording : startRecording} className={isRecording ? 'text-red-500 animate-pulse' : ''}>
                                            <Mic className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                    </div>
                                    <Input
                                        value={newMessage}
                                        onChange={handleMessageChange}
                                        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                                        placeholder="Type your reply..."
                                        className="flex-1"
                                    />
                                    <Button onClick={sendMessage} disabled={isSending || (!newMessage.trim() && attachments.length === 0)} size="icon" className="bg-indigo-600 text-white hover:bg-indigo-700">
                                        {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                                    </Button>
                                </div>
                            </div>
                        </>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            <AnimatePresence>
                {imageViewer && (
                    <motion.div
                        key="image-viewer"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
                        onClick={() => setImageViewer(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.98, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.98, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                            className="relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                onClick={() => setImageViewer(null)}
                                className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white shadow-lg"
                            >
                                <X className="h-5 w-5" />
                            </button>
                            <img
                                src={imageViewer.url}
                                alt={imageViewer.name || 'image'}
                                className="max-h-[85vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
                            />
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </AuthenticatedLayout>
    );
}
