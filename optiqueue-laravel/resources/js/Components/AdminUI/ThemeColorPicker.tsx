import { useEffect, useRef, useState } from 'react';
import { Laptop, Moon, Palette, Sun } from 'lucide-react';

const colors = [
    { name: 'Zinc', className: 'theme-zinc', color: 'bg-zinc-500' },
    { name: 'Blue', className: 'theme-blue', color: 'bg-blue-500' },
    { name: 'Green', className: 'theme-green', color: 'bg-green-500' },
    { name: 'Orange', className: 'theme-orange', color: 'bg-orange-500' },
    { name: 'Rose', className: 'theme-rose', color: 'bg-rose-500' },
    { name: 'Violet', className: 'theme-violet', color: 'bg-violet-500' },
    { name: 'Yellow', className: 'theme-yellow', color: 'bg-yellow-500' },
] as const;

type Mode = 'light' | 'dark' | 'system';

function applyMode(mode: Mode) {
    const root = document.documentElement;
    const prefersDark =
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;

    const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
}

export default function ThemeColorPicker() {
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState<Mode>('system');
    const [colorTheme, setColorTheme] = useState<string>('theme-zinc');
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = document.documentElement;
        const savedMode = (localStorage.getItem('theme-mode') as Mode) || 'system';
        const savedColor = localStorage.getItem('theme-color') || 'theme-zinc';

        setMode(savedMode);
        setColorTheme(savedColor);

        applyMode(savedMode);
        root.classList.add(savedColor);
        colors.forEach((c) => {
            if (c.className !== savedColor) root.classList.remove(c.className);
        });
    }, []);

    useEffect(() => {
        const onChange = () => {
            const savedMode = (localStorage.getItem('theme-mode') as Mode) || mode;
            applyMode(savedMode);
        };
        const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
        mq?.addEventListener?.('change', onChange);
        return () => mq?.removeEventListener?.('change', onChange);
    }, [mode]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const setThemeMode = (next: Mode) => {
        setMode(next);
        localStorage.setItem('theme-mode', next);
        applyMode(next);
    };

    const setThemeColor = (next: string) => {
        const root = document.documentElement;
        colors.forEach((c) => root.classList.remove(c.className));
        root.classList.add(next);
        setColorTheme(next);
        localStorage.setItem('theme-color', next);
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen((s) => !s)}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-muted"
            >
                <Palette className="h-4 w-4 text-muted-foreground" />
                <span className="hidden text-sm font-medium md:inline">Theme</span>
            </button>

            {isOpen && (
                <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-border bg-background p-4 text-foreground shadow-2xl">
                    <div className="space-y-4">
                        <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Mode
                            </p>
                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    onClick={() => setThemeMode('light')}
                                    className={
                                        'flex items-center justify-center gap-2 rounded-md border px-2 py-1.5 text-xs font-medium transition ' +
                                        (mode === 'light'
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border hover:bg-muted')
                                    }
                                >
                                    <Sun className="h-3.5 w-3.5" />
                                    Light
                                </button>
                                <button
                                    onClick={() => setThemeMode('dark')}
                                    className={
                                        'flex items-center justify-center gap-2 rounded-md border px-2 py-1.5 text-xs font-medium transition ' +
                                        (mode === 'dark'
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border hover:bg-muted')
                                    }
                                >
                                    <Moon className="h-3.5 w-3.5" />
                                    Dark
                                </button>
                                <button
                                    onClick={() => setThemeMode('system')}
                                    className={
                                        'flex items-center justify-center gap-2 rounded-md border px-2 py-1.5 text-xs font-medium transition ' +
                                        (mode === 'system'
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border hover:bg-muted')
                                    }
                                >
                                    <Laptop className="h-3.5 w-3.5" />
                                    System
                                </button>
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Primary Color
                            </p>
                            <div className="grid grid-cols-4 gap-2">
                                {colors.map((c) => (
                                    <button
                                        key={c.name}
                                        onClick={() => setThemeColor(c.className)}
                                        className={
                                            'group relative flex aspect-square w-full items-center justify-center rounded-full border-2 transition ' +
                                            (colorTheme === c.className
                                                ? 'border-primary ring-2 ring-primary'
                                                : 'border-transparent hover:scale-105')
                                        }
                                        title={c.name}
                                    >
                                        <div
                                            className={
                                                'h-8 w-8 rounded-full shadow-sm border border-border ' +
                                                c.color
                                            }
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
