import AppSidebar from '@/Components/AdminUI/AppSidebar';
import HeaderBar from '@/Components/AdminUI/HeaderBar';
import usePresenceHeartbeat from '@/hooks/usePresenceHeartbeat';
import { usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useEffect, useMemo, useState } from 'react';

export default function Authenticated({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const page: any = usePage();
    const user = page.props.auth.user;

    const role: string = user?.role ?? '';
    usePresenceHeartbeat(!!user?.id);
    const counterName = useMemo(() => {
        if (role === 'Staff') {
            const id = user?.assigned_counter_id ?? null;
            return `Counter ${id ?? '-'}`;
        }
        return '';
    }, [role, user?.assigned_counter_id]);

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const closeSidebar = () => setSidebarOpen(false);

    useEffect(() => {
        try {
            const stored = localStorage.getItem('sidebar-collapsed');
            if (stored === '1') setSidebarCollapsed(true);
        } catch {
            return;
        }
    }, []);

    const toggleSidebar = () => {
        const isDesktop = window.matchMedia?.('(min-width: 768px)')?.matches;
        if (isDesktop) {
            setSidebarCollapsed((v) => {
                const next = !v;
                try {
                    localStorage.setItem('sidebar-collapsed', next ? '1' : '0');
                } catch {
                    return next;
                }
                return next;
            });
            return;
        }
        setSidebarOpen((s) => !s);
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            {sidebarOpen && (
                <button
                    aria-label="Close sidebar"
                    className="fixed inset-0 z-40 bg-black/40 md:hidden"
                    onClick={closeSidebar}
                />
            )}

            <div className="flex min-h-screen w-full">
                <AppSidebar
                    isOpen={sidebarOpen}
                    isCollapsed={sidebarCollapsed}
                    onNavigate={closeSidebar}
                />

                <div className="flex min-w-0 flex-1 flex-col">
                    <HeaderBar
                        isSidebarOpen={sidebarOpen}
                        isSidebarCollapsed={sidebarCollapsed}
                        toggleSidebar={toggleSidebar}
                        userName={user?.name ?? 'User'}
                        counterName={counterName}
                        role={role}
                        title={typeof header === 'string' ? header : undefined}
                    />

                    <main className="min-w-0 flex-1">
                        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 md:px-6">
                            <div className="min-h-[calc(100vh-4rem)]">
                                {children}
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}
