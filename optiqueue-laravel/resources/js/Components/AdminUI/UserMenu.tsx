import { Link, router } from '@inertiajs/react';
import { ChevronDown, LogOut, Settings, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Props = {
    userName?: string;
    counterName?: string;
    role?: string;
};

export default function UserMenu({
    userName = 'Administrator',
    counterName = '',
    role = '',
}: Props) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const logout = () => {
        router.post(route('logout'));
    };

    const isAdmin = role === 'Administrator';

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen((s) => !s)}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-muted"
            >
                <User className="h-4 w-4 text-muted-foreground" />
                <div className="hidden text-left md:block">
                    <p className="text-sm font-medium">{userName}</p>
                    {!!counterName && (
                        <p className="text-xs text-muted-foreground">{counterName}</p>
                    )}
                </div>
                <ChevronDown
                    className={
                        'h-4 w-4 text-muted-foreground transition-transform ' +
                        (isOpen ? 'rotate-180' : '')
                    }
                />
            </button>

            {isOpen && (
                <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border border-border bg-background text-foreground shadow-2xl">
                    <div className="border-b border-border px-4 py-3">
                        <p className="text-sm font-medium">{userName}</p>
                        {!!counterName && (
                            <p className="text-xs text-muted-foreground">{counterName}</p>
                        )}
                    </div>

                    {isAdmin && (
                        <div className="border-b border-border">
                            <Link
                                href="/settings/login"
                                onClick={() => setIsOpen(false)}
                                className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors hover:bg-muted"
                            >
                                <Settings className="h-4 w-4" />
                                <span>Login Settings</span>
                            </Link>
                        </div>
                    )}

                    <div className="border-b border-border">
                        <Link
                            href={route('account.settings')}
                            onClick={() => setIsOpen(false)}
                            className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors hover:bg-muted"
                        >
                            <User className="h-4 w-4" />
                            <span>Account Settings</span>
                        </Link>
                    </div>

                    <button
                        onClick={logout}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-muted"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                    </button>
                </div>
            )}
        </div>
    );
}
