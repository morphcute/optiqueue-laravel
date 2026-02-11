import { PropsWithChildren } from 'react';
import { Link, usePage } from '@inertiajs/react';
import ApplicationLogo from '@/Components/ApplicationLogo';
import UserMenu from '@/Components/AdminUI/UserMenu';
import ThemeColorPicker from '@/Components/AdminUI/ThemeColorPicker';
import NotificationBell from '@/Components/Student/NotificationBell';
import ChatSupport from '@/Components/Student/ChatSupport';
import usePresenceHeartbeat from '@/hooks/usePresenceHeartbeat';

export default function StudentLayout({ children }: PropsWithChildren) {
    const user = (usePage().props.auth as any).user;
    usePresenceHeartbeat(!!user?.id);

    return (
        <div className="min-h-screen bg-background">
            <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/student/dashboard"
                            className="flex items-center gap-2"
                        >
                            <ApplicationLogo className="h-8 w-8 text-primary" />
                            <span className="font-bold text-foreground hidden sm:block">
                                OptiQueue
                            </span>
                        </Link>
                        <div className="h-4 w-px bg-border hidden sm:block" />
                        <span className="text-sm font-medium text-muted-foreground">
                            Student Portal
                        </span>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4">
                        <NotificationBell />

                        <ThemeColorPicker />

                        <UserMenu
                            userName={user.name}
                            role="Student"
                            counterName=""
                        />
                    </div>
                </div>
            </header>
            <main>{children}</main>
            <ChatSupport />
        </div>
    );
}
