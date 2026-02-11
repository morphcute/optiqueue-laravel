import DisplayModeSelector from './DisplayModeSelector';
import ThemeColorPicker from './ThemeColorPicker';
import UserMenu from './UserMenu';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

type Props = {
    isSidebarOpen: boolean;
    isSidebarCollapsed: boolean;
    toggleSidebar: () => void;
    userName: string;
    counterName: string;
    role: string;
    title?: string;
};

export default function HeaderBar({
    isSidebarOpen,
    isSidebarCollapsed,
    toggleSidebar,
    userName,
    counterName,
    role,
    title,
}: Props) {
    return (
        <header className="sticky top-0 z-40 w-full border-b border-border bg-background">
            <div className="flex h-16 items-center justify-between gap-4 px-4 md:px-6">
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        className="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                        aria-label="Toggle sidebar"
                    >
                        <span className="md:hidden">
                            {isSidebarOpen ? (
                                <PanelLeftClose className="h-5 w-5" />
                            ) : (
                                <PanelLeftOpen className="h-5 w-5" />
                            )}
                        </span>
                        <span className="hidden md:inline">
                            {isSidebarCollapsed ? (
                                <PanelLeftOpen className="h-5 w-5" />
                            ) : (
                                <PanelLeftClose className="h-5 w-5" />
                            )}
                        </span>
                    </button>

                    <div className="hidden md:flex items-center text-sm font-medium text-muted-foreground">
                        <span className="text-foreground">Admin</span>
                        <span className="mx-2">/</span>
                        <span>{title ?? 'Dashboard'}</span>
                    </div>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                    <div className="hidden sm:block">
                        <DisplayModeSelector />
                    </div>

                    <ThemeColorPicker />

                    <div className="mx-1 h-6 w-px bg-border" />

                    <UserMenu
                        userName={userName}
                        counterName={counterName}
                        role={role}
                    />
                </div>
            </div>
        </header>
    );
}
