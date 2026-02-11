import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { Bell, Edit2, MessageCircle, Plus, Settings, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

type Item = {
    id: number;
    message: string;
    active: boolean;
    order: number;
    created_at: string;
};

export default function NewsFlash() {
    const [items, setItems] = useState<Item[]>([]);
    const [globalEnabled, setGlobalEnabled] = useState(false);
    const [marqueeSpeed, setMarqueeSpeed] = useState<number>(160); // words per minute
    const [newMessage, setNewMessage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingItem, setEditingItem] = useState<Item | null>(null);
    const [editMessage, setEditMessage] = useState('');
    const channelRef = useRef<BroadcastChannel | null>(null);

    const load = async () => {
        setError(null);
        setLoading(true);
        try {
            const res = await axios.get<{
                status: string;
                enabled: boolean;
                items: Item[];
                speed?: number;
            }>('/api/display/news-flash', {
                headers: { 'Cache-Control': 'no-store' },
            });
            setGlobalEnabled(!!res.data.enabled);
            setItems(res.data.items ?? []);
            // Load speed setting from localStorage or use default
            const savedSpeed = localStorage.getItem('newsFlashSpeed');
            setMarqueeSpeed(savedSpeed ? parseInt(savedSpeed, 10) : (res.data.speed ?? 160));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load().catch((e: any) =>
            setError(e?.message ?? 'Failed to load'),
        );
    }, []);

    useEffect(() => {
        try {
            channelRef.current = new BroadcastChannel('optiqueue-newsflash');
        } catch {
            channelRef.current = null;
        }
        return () => {
            if (channelRef.current) channelRef.current.close();
        };
    }, []);

    const notifyDisplays = () => {
        localStorage.setItem('optiqueue:newsflash:updated', String(Date.now()));
        if (channelRef.current) {
            try {
                channelRef.current.postMessage({ type: 'NEWSFLASH_UPDATED' });
            } catch {
            }
        }
    };

    const toggleEnabled = async () => {
        const next = !globalEnabled;
        setGlobalEnabled(next);
        setSaving(true);
        setError(null);
        try {
            await axios.post('/api/display/news-flash/enabled', { enabled: next });
            notifyDisplays();
        } catch (e: any) {
            setGlobalEnabled(!next);
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    const updateSpeed = (speed: number) => {
        setMarqueeSpeed(speed);
        localStorage.setItem('newsFlashSpeed', speed.toString());
        notifyDisplays();
    };

    const add = async () => {
        if (!newMessage.trim()) return;
        setSaving(true);
        setError(null);
        try {
            await axios.post('/api/display/news-flash', {
                message: newMessage.trim(),
                active: true,
                order: 0,
            });
            setNewMessage('');
            await load();
            notifyDisplays();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    const remove = async (id: number) => {
        if (!confirm('Delete this announcement?')) return;
        setSaving(true);
        setError(null);
        try {
            await axios.delete(`/api/display/news-flash/${id}`);
            await load();
            notifyDisplays();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    const toggleItem = async (item: Item) => {
        setSaving(true);
        setError(null);
        try {
            await axios.put(`/api/display/news-flash/${item.id}`, {
                active: !item.active,
            });
            await load();
            notifyDisplays();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    const openEdit = (item: Item) => {
        setEditingItem(item);
        setEditMessage(item.message);
    };

    const saveEdit = async () => {
        if (!editingItem) return;
        if (!editMessage.trim()) return;
        setSaving(true);
        setError(null);
        try {
            await axios.put(`/api/display/news-flash/${editingItem.id}`, {
                message: editMessage.trim(),
            });
            setEditingItem(null);
            setEditMessage('');
            await load();
            notifyDisplays();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    const activeCount = useMemo(
        () => items.filter((i) => i.active).length,
        [items],
    );

    return (
        <AuthenticatedLayout>
            <Head title="News Flash" />
            <div className="mx-auto w-full max-w-4xl space-y-6 py-6 sm:space-y-8 sm:py-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                            News Flash
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Manage the scrolling news ticker for the queue display
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            globalEnabled 
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                        }`}>
                            {globalEnabled ? '🟢 Enabled' : '🔴 Disabled'}
                        </span>
                    </div>
                </div>

                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-4 border-b border-border pb-4">
                        <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                                <Bell className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-base font-semibold text-foreground sm:text-lg">
                                    Ticker Settings
                                </h2>
                                <p className="text-xs text-muted-foreground sm:text-sm">
                                    {items.length} announcement{items.length !== 1 ? 's' : ''} • {activeCount} active • {globalEnabled ? 'Showing' : 'Hidden'} on display
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-muted-foreground">
                                {globalEnabled ? 'Enabled' : 'Disabled'}
                            </span>
                            <button
                                type="button"
                                onClick={toggleEnabled}
                                disabled={saving}
                                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors disabled:opacity-50 ${
                                    globalEnabled ? 'bg-primary' : 'bg-muted'
                                }`}
                                title="Toggle ticker"
                            >
                                <span
                                    className={`inline-block h-5 w-5 transform rounded-full bg-background shadow transition-transform ${
                                        globalEnabled ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="flex-1">
                            <label className="mb-2 block text-sm font-medium text-foreground">
                                Add New Announcement
                            </label>
                            <input
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                                placeholder="Enter message..."
                                disabled={saving}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={add}
                            disabled={saving || !newMessage.trim()}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
                        >
                            <Plus className="h-4 w-4" />
                            Add
                        </button>
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
                    <div className="mb-4 border-b border-border pb-4">
                        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground sm:text-lg">
                            <Settings className="h-5 w-5 text-primary" />
                            Display Settings
                        </h2>
                        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                            Control how the news ticker appears on the queue display
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-foreground">
                                Scrolling Speed
                            </label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="range"
                                    min="50"
                                    max="250"
                                    step="10"
                                    value={marqueeSpeed}
                                    onChange={(e) => updateSpeed(parseInt(e.target.value, 10))}
                                    className="flex-1"
                                />
                                <span className="text-sm text-muted-foreground min-w-[80px]">
                                    {marqueeSpeed} WPM
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Words per minute - {marqueeSpeed <= 100 ? 'Slow' : marqueeSpeed <= 150 ? 'Normal' : marqueeSpeed <= 200 ? 'Fast' : 'Very Fast'} reading speed
                            </p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-card shadow-sm">
                    <div className="border-b border-border p-4 sm:p-6">
                        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground sm:text-lg">
                            <MessageCircle className="h-5 w-5 text-primary" />
                            Announcements
                        </h2>
                    </div>

                    {loading ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                            Loading...
                        </div>
                    ) : items.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                            No announcements yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-border">
                            {items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-foreground">
                                            {item.message}
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Status:{' '}
                                            <span
                                                className={
                                                    item.active
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : ''
                                                }
                                            >
                                                {item.active ? 'Active' : 'Inactive'}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => toggleItem(item)}
                                            disabled={saving}
                                            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50 ${
                                                item.active
                                                    ? 'bg-secondary text-foreground hover:bg-secondary/80'
                                                    : 'bg-primary/10 text-primary hover:bg-primary/15'
                                            }`}
                                        >
                                            {item.active ? 'Disable' : 'Enable'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openEdit(item)}
                                            disabled={saving}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary/80 disabled:opacity-50"
                                        >
                                            <Edit2 className="h-3.5 w-3.5" />
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => remove(item.id)}
                                            disabled={saving}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-2 text-xs font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {editingItem ? (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
                        <div className="w-full max-w-lg rounded-xl border border-border bg-card p-4 shadow-2xl sm:p-6">
                            <h3 className="text-base font-semibold text-foreground">
                                Edit Announcement
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Make changes to the announcement text.
                            </p>
                            <div className="mt-4">
                                <label className="mb-2 block text-sm font-medium text-foreground">
                                    Message
                                </label>
                                <input
                                    value={editMessage}
                                    onChange={(e) => setEditMessage(e.target.value)}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                                    disabled={saving}
                                />
                            </div>
                            <div className="mt-6 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingItem(null)}
                                    className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary/80"
                                    disabled={saving}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={saveEdit}
                                    disabled={saving || !editMessage.trim()}
                                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </AuthenticatedLayout>
    );
}
