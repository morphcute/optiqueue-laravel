import { Link, usePage } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Badge from '@/Components/ui/Badge';
import { navGroups, type NavGroup, type NavItem } from './nav';

type Props = {
    isOpen: boolean;
    isCollapsed: boolean;
    onNavigate?: () => void;
};

export default function AppSidebar({ isOpen, isCollapsed, onNavigate }: Props) {
    const page: any = usePage();
    const user = page.props.auth?.user ?? null;
    const url: string = page.url ?? '/';
    const role: string = user?.role ?? '';
    const sidebarRef = useRef<HTMLElement | null>(null);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);

    const [openSections, setOpenSections] = useState<Record<string, boolean>>(
        {},
    );
    const [openFlyout, setOpenFlyout] = useState<string | null>(null);
    const [chatUnread, setChatUnread] = useState(0);

    const groups: NavGroup[] = useMemo(() => {
        return navGroups
            .map((g) => ({
                ...g,
                items: g.items.filter((it) => it.roles.includes(role)),
            }))
            .filter((g) => g.items.length > 0);
    }, [role]);

    const isActive = (href: string) => url === href || url.startsWith(href + '/');

    useEffect(() => {
        const next: Record<string, boolean> = {};
        for (const group of groups) {
            for (const item of group.items) {
                if ('items' in item) {
                    if (item.items.some((c) => isActive(c.href))) {
                        next[item.id] = true;
                        break;
                    }
                }
            }
        }
        if (Object.keys(next).length) setOpenSections(next);
        setOpenFlyout(null);
    }, [url, groups]);

    useEffect(() => {
        const onDown = (event: MouseEvent) => {
            if (
                sidebarRef.current &&
                !sidebarRef.current.contains(event.target as Node)
            ) {
                setOpenFlyout(null);
            }
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, []);

    useEffect(() => {
        if (!(role === 'Administrator' || role === 'Staff')) return;

        const isLocalHost =
            typeof window !== 'undefined' &&
            (window.location.hostname === '127.0.0.1' ||
                window.location.hostname === 'localhost');

        if (isLocalHost) {
            let mounted = true;
            const fetchUnread = async () => {
                try {
                    const res = await fetch('/api/chat/unread', { cache: 'no-store' });
                    if (!res.ok) return;
                    const data = await res.json();
                    const count = Number(data?.unread ?? 0);
                    if (mounted) setChatUnread(Number.isFinite(count) ? count : 0);
                } catch {
                    return;
                }
            };

            void fetchUnread();
            const id = window.setInterval(fetchUnread, 3000);
            return () => {
                mounted = false;
                window.clearInterval(id);
            };
        }

        const es = new EventSource('/api/chat/unread/sse');
        const onUnread = (event: MessageEvent) => {
            try {
                const payload = JSON.parse(event.data);
                setChatUnread(Number(payload?.unread ?? 0));
            } catch {
                setChatUnread(0);
            }
        };

        es.addEventListener('unread', onUnread as any);
        es.onerror = () => es.close();

        return () => {
            es.removeEventListener('unread', onUnread as any);
            es.close();
        };
    }, [role]);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await fetch('/api/settings/login', { cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                const settings = data?.settings ?? {};
                const logoUrlRaw = settings?.logoUrl;
                const nextLogoUrl =
                    typeof logoUrlRaw === 'string' && logoUrlRaw.trim().length > 0
                        ? logoUrlRaw
                        : null;
                if (!cancelled) setLogoUrl(nextLogoUrl);
            } catch {
                return;
            }
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, []);

    const toggleSection = (id: string) => {
        setOpenSections((prev) => {
            const next: Record<string, boolean> = {};
            const nextValue = !prev[id];
            if (nextValue) next[id] = true;
            return next;
        });
    };

    const renderExpandedItem = (item: NavItem) => {
        const Icon = item.icon;
        if ('href' in item) {
            const active = isActive(item.href);
            const showChatBadge = item.id === 'chat' && chatUnread > 0;
            return (
                <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                        setOpenFlyout(null);
                        onNavigate?.();
                    }}
                    className={
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ' +
                        (active
                            ? 'bg-primary/10 text-primary'
                            : 'text-foreground/80 hover:bg-muted')
                    }
                >
                    <Icon className="h-4 w-4" />
                    <span className="flex-1">{item.title}</span>
                    {showChatBadge && (
                        <Badge variant="danger" className="ml-auto px-2 py-0.5 text-[10px]">
                            {chatUnread > 99 ? '99+' : chatUnread}
                        </Badge>
                    )}
                </Link>
            );
        }

        const open = !!openSections[item.id];
        const anyActive = item.items.some((c) => isActive(c.href));

        return (
            <div key={item.id} className="space-y-1">
                <button
                    type="button"
                    onClick={() => toggleSection(item.id)}
                    className={
                        'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ' +
                        (anyActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-foreground/80 hover:bg-muted')
                    }
                >
                    <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        {item.title}
                    </span>
                    <ChevronRight
                        className={
                            'h-4 w-4 transition-transform ' +
                            (open ? 'rotate-90' : '')
                        }
                    />
                </button>
                {open && (
                    <div className="ml-7 space-y-1">
                        {item.items.map((c) => (
                            <Link
                                key={c.href}
                                href={c.href}
                                onClick={() => {
                                    setOpenFlyout(null);
                                    onNavigate?.();
                                }}
                                className={
                                    'block rounded-md px-3 py-2 text-sm transition ' +
                                    (isActive(c.href)
                                        ? 'bg-muted text-foreground'
                                        : 'text-muted-foreground hover:bg-muted')
                                }
                            >
                                {c.title}
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const renderCollapsedItem = (item: NavItem) => {
        const Icon = item.icon;
        if ('href' in item) {
            const active = isActive(item.href);
            const showChatBadge = item.id === 'chat' && chatUnread > 0;
            return (
                <Link
                    key={item.id}
                    href={item.href}
                    onClick={onNavigate}
                    className={
                        'group relative flex h-11 w-11 items-center justify-center rounded-xl border transition ' +
                        (active
                            ? 'border-primary/30 bg-primary/10 text-primary'
                            : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground')
                    }
                    aria-label={item.title}
                    title={item.title}
                >
                    <Icon className="h-5 w-5" />
                    {showChatBadge && (
                        <span className="absolute -right-1 -top-1">
                            <Badge variant="danger" className="px-1.5 py-0 text-[10px]">
                                {chatUnread > 9 ? '9+' : chatUnread}
                            </Badge>
                        </span>
                    )}
                    <span className="pointer-events-none absolute left-14 top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-border bg-popover px-3 py-1.5 text-xs font-semibold text-popover-foreground shadow-2xl md:group-hover:block">
                        {item.title}
                    </span>
                </Link>
            );
        }

        const active = item.items.some((c) => isActive(c.href));
        const open = openFlyout === item.id;

        return (
            <div key={item.id} className="relative">
                <button
                    type="button"
                    onClick={() => setOpenFlyout((v) => (v === item.id ? null : item.id))}
                    className={
                        'group relative flex h-11 w-11 items-center justify-center rounded-xl border transition ' +
                        (active
                            ? 'border-primary/30 bg-primary/10 text-primary'
                            : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground')
                    }
                    aria-label={item.title}
                    title={item.title}
                >
                    <Icon className="h-5 w-5" />
                    <span className="pointer-events-none absolute left-14 top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-border bg-popover px-3 py-1.5 text-xs font-semibold text-popover-foreground shadow-2xl md:group-hover:block">
                        {item.title}
                    </span>
                </button>

                {open ? (
                    <div className="absolute left-14 top-0 z-50 w-56 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl">
                        <div className="border-b border-border px-4 py-3 text-sm font-semibold">
                            {item.title}
                        </div>
                        <div className="py-2">
                            {item.items.map((c) => (
                                <Link
                                    key={c.href}
                                    href={c.href}
                                    onClick={() => {
                                        setOpenFlyout(null);
                                        onNavigate?.();
                                    }}
                                    className={
                                        'block px-4 py-2 text-sm transition-colors hover:bg-muted ' +
                                        (isActive(c.href) ? 'text-foreground' : 'text-muted-foreground')
                                    }
                                >
                                    {c.title}
                                </Link>
                            ))}
                        </div>
                    </div>
                ) : null}
            </div>
        );
    };

    return (
        <aside
            ref={sidebarRef}
            className={
                'fixed inset-y-0 left-0 z-50 flex w-72 transform flex-col border-r border-border bg-card transition-transform md:static md:translate-x-0 ' +
                (isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0') +
                (isCollapsed ? ' md:w-16' : ' md:w-72')
            }
        >
            <div className="border-b border-border p-4">
                <Link
                    href="/"
                    className={
                        'block ' + (isCollapsed ? 'mx-auto w-10' : 'w-full')
                    }
                >
                    {logoUrl ? (
                        isCollapsed ? (
                            <img
                                src={logoUrl}
                                alt="Logo"
                                className="h-12 w-12 rounded-xl object-contain"
                            />
                        ) : (
                            <div className="rounded-2xl border border-border bg-muted/30 p-4 shadow-sm">
                                <div className="flex flex-col items-center text-center">
                                    <div className="h-40 w-full overflow-hidden rounded-2xl bg-background">
                                        <img
                                            src={logoUrl}
                                            alt="Logo"
                                            className="h-full w-full object-cover object-center"
                                        />
                                    </div>
                                </div>
                            </div>
                        )
                    ) : null}
                </Link>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 md:px-2">
                <div className="space-y-6 md:hidden">
                    {groups.map((group) => (
                        <div key={group.label}>
                            <div className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {group.label}
                            </div>
                            <div className="mt-2 space-y-1">
                                {group.items.map(renderExpandedItem)}
                            </div>
                        </div>
                    ))}
                </div>

                {isCollapsed ? (
                    <div className="hidden space-y-3 md:block">
                        {groups.map((group) => (
                            <div key={group.label} className="space-y-3">
                                <div className="space-y-2">
                                    {group.items.map(renderCollapsedItem)}
                                </div>
                                <div className="h-px w-full bg-border" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="hidden space-y-6 md:block">
                        {groups.map((group) => (
                            <div key={group.label}>
                                <div className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    {group.label}
                                </div>
                                <div className="mt-2 space-y-1">
                                    {group.items.map(renderExpandedItem)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </nav>
        </aside>
    );
}
