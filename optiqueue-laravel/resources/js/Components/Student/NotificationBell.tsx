import { useState, useRef, useEffect } from 'react';
import Button from '@/Components/ui/Button';
import { Bell } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { formatManilaTime } from '@/lib/time';
import axios from 'axios';

type Notification = {
    id: string;
    type: 'chat' | 'queue';
    title: string;
    message: string;
    link: string;
    time: string;
    priority?: 'high' | 'normal';
};

export default function NotificationBell() {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const fetchNotifications = async () => {
        try {
            const res = await axios.get('/api/student/notifications');
            setNotifications(res.data.notifications || []);
        } catch (error) {
            console.error('Error fetching notifications', error);
        }
    };

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    const hasUnread = notifications.length > 0;

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <Button
                variant="ghost"
                size="md"
                className={`relative h-9 w-9 sm:h-10 sm:w-10 rounded-full transition-all duration-300 p-0 ${
                    isOpen
                        ? 'bg-primary/10 text-primary'
                        : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setIsOpen(!isOpen)}
            >
                <Bell
                    className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-300 ${
                        isOpen ? 'rotate-12 scale-110' : ''
                    }`}
                />
                {hasUnread && (
                    <span className="absolute right-2 top-2 h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-destructive ring-2 ring-background animate-pulse shadow-sm shadow-destructive/50" />
                )}
            </Button>

            <div
                className={`absolute right-0 top-full mt-2 sm:mt-4 w-[85vw] sm:w-96 transform transition-all duration-300 origin-top-right z-50 ${
                    isOpen
                        ? 'opacity-100 scale-100 translate-y-0'
                        : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                }`}
            >
                <div className="rounded-2xl border border-border bg-card shadow-2xl overflow-hidden ring-1 ring-black/5">
                    {/* Header with gradient */}
                    <div className="flex items-center justify-between border-b border-border bg-gradient-to-r from-muted/50 to-primary/10 p-3 sm:p-4">
                        <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-card shadow-sm border border-border">
                                <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                            </div>
                            <h4 className="font-bold text-xs sm:text-sm text-foreground">
                                Notifications
                            </h4>
                        </div>
                        {notifications.length > 0 && (
                            <span className="rounded-full bg-primary/10 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
                                {notifications.length} new
                            </span>
                        )}
                    </div>

                    <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                        {notifications.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                                    <Bell className="h-8 w-8 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-foreground">
                                        All caught up!
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        No new notifications for now.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="divide-y divide-border">
                                {notifications.map((notif) => (
                                    <Link
                                        key={notif.id}
                                        href={notif.link}
                                        onClick={() => setIsOpen(false)}
                                        className={`block p-4 transition-all hover:bg-muted/50 relative overflow-hidden group ${
                                            notif.priority === 'high'
                                                ? 'bg-destructive/10'
                                                : ''
                                        }`}
                                    >
                                        {/* Hover highlight effect */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/0 to-primary/0 group-hover:from-primary/5 group-hover:via-primary/0 group-hover:to-primary/0 transition-all duration-500" />

                                        <div className="flex items-start gap-4 relative z-10">
                                            <div
                                                className={`mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full ring-4 ring-background shadow-sm ${
                                                    notif.type === 'chat'
                                                        ? 'bg-blue-500 shadow-blue-500/30'
                                                        : notif.priority ===
                                                            'high'
                                                          ? 'bg-destructive shadow-destructive/30'
                                                          : 'bg-emerald-500 shadow-emerald-500/30'
                                                }`}
                                            />
                                            <div className="flex-1 space-y-1.5">
                                                <div className="flex items-center justify-between">
                                                    <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                                                        {notif.title}
                                                    </p>
                                                    <span className="text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded-md">
                                                        {formatManilaTime(
                                                            new Date(notif.time),
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                                    {notif.message}
                                                </p>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    {notifications.length > 0 && (
                        <div className="border-t border-border bg-muted/30 p-2 text-center">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-[10px] text-muted-foreground hover:text-primary w-full"
                            >
                                Mark all as read
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
