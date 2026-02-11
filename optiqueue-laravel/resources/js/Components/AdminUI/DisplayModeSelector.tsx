import { useEffect, useRef, useState } from 'react';
import { Activity, ChevronDown, ListChecks, Monitor, Users } from 'lucide-react';

export default function DisplayModeSelector() {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const open = (path: string) => {
        window.open(path, '_blank');
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen((s) => !s)}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-muted"
            >
                <Monitor className="h-4 w-4 text-muted-foreground" />
                <span className="hidden text-sm font-medium md:inline">
                    Display Mode
                </span>
                <ChevronDown
                    className={
                        'h-4 w-4 text-muted-foreground transition-transform ' +
                        (isOpen ? 'rotate-180' : '')
                    }
                />
            </button>

            {isOpen && (
                <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border border-border bg-background text-foreground shadow-2xl">
                    <button
                        onClick={() => open('/display/users-ticket')}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-muted"
                    >
                        <Users className="h-4 w-4" />
                        <div className="flex flex-col">
                            <span>Display Users View</span>
                            <span className="text-xs text-muted-foreground">
                                Opens in new tab
                            </span>
                        </div>
                    </button>
                    <button
                        onClick={() => open('/display/queue')}
                        className="flex w-full items-center gap-3 border-t border-border px-4 py-3 text-left text-sm transition-colors hover:bg-muted"
                    >
                        <ListChecks className="h-4 w-4" />
                        <div className="flex flex-col">
                            <span>Display Queue View</span>
                            <span className="text-xs text-muted-foreground">
                                Opens in new tab
                            </span>
                        </div>
                    </button>
                    <button
                        onClick={() => open('/public-queue')}
                        className="flex w-full items-center gap-3 border-t border-border px-4 py-3 text-left text-sm transition-colors hover:bg-muted"
                    >
                        <Activity className="h-4 w-4" />
                        <div className="flex flex-col">
                            <span>Display Queue Status</span>
                            <span className="text-xs text-muted-foreground">
                                Opens in new tab
                            </span>
                        </div>
                    </button>
                </div>
            )}
        </div>
    );
}
