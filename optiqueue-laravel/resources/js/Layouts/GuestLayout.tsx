import ApplicationLogo from '@/Components/ApplicationLogo';
import { Head, Link } from '@inertiajs/react';
import { PropsWithChildren, ReactElement, useEffect, useMemo, useState } from 'react';

type Variant = 'split' | 'center';

type LoginSettings = {
    appName?: string;
    logoUrl?: string | null;
    faviconUrl?: string | null;
    backgroundUrl?: string | null;
    description?: string;
    bannerHeadline1?: string;
    bannerHeadline2?: string;
    bannerSubtext?: string;
    primaryColor?: string;
    accentColor?: string;
    feature1Title?: string;
    feature1Desc?: string;
    feature1Icon?: string;
    feature2Title?: string;
    feature2Desc?: string;
    feature2Icon?: string;
    feature3Title?: string;
    feature3Desc?: string;
    feature3Icon?: string;
};

export default function Guest({
    children,
    variant = 'center',
}: PropsWithChildren<{ variant?: Variant }>) {
    const [settings, setSettings] = useState<LoginSettings | null>(null);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await fetch('/api/settings/login', { cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                const s = (data?.settings ?? {}) as LoginSettings;
                if (!cancelled) setSettings(s);
            } catch {
                return;
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, []);

    const iconMap = useMemo<Record<string, ReactElement>>(
        () => ({
            clock: (
                <svg
                    className="h-5 w-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                </svg>
            ),
            clipboard: (
                <svg
                    className="h-5 w-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                    />
                </svg>
            ),
            chart: (
                <svg
                    className="h-5 w-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                </svg>
            ),
        }),
        [],
    );

    const appName = settings?.appName || 'OptiQueue';
    const logoUrl = settings?.logoUrl || null;
    const faviconUrl = settings?.faviconUrl || null;
    const backgroundUrl = settings?.backgroundUrl || null;
    const description =
        settings?.description ||
        settings?.bannerSubtext ||
        'Sign in to manage queues, counters, and analytics.';
    const bannerHeadline1 = settings?.bannerHeadline1 || 'Welcome to';
    const bannerHeadline2 = settings?.bannerHeadline2 || appName;
    const primaryColor = settings?.primaryColor || '#2563eb';
    const accentColor = settings?.accentColor || '#22c55e';

    const features = [
        {
            title: settings?.feature1Title || 'Real-Time Tracking',
            desc:
                settings?.feature1Desc ||
                'Monitor queue progress and wait times instantly across all services.',
            icon: settings?.feature1Icon || 'clock',
            color: primaryColor,
        },
        {
            title: settings?.feature2Title || 'Multi-Counter Management',
            desc:
                settings?.feature2Desc ||
                'Efficiently register, call, transfer, and end service across counters.',
            icon: settings?.feature2Icon || 'clipboard',
            color: accentColor,
        },
        {
            title: settings?.feature3Title || 'Data & Analytics',
            desc:
                settings?.feature3Desc ||
                'Track peak hours, average wait times, and service efficiency metrics.',
            icon: settings?.feature3Icon || 'chart',
            color: '#a855f7',
        },
    ];

    return (
        <div className="relative min-h-screen">
            {faviconUrl ? (
                <Head>
                    <link rel="icon" href={faviconUrl} />
                </Head>
            ) : null}
            <div
                className="absolute inset-0 bg-cover bg-center"
                style={{
                    backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : undefined,
                }}
            >
                {backgroundUrl ? (
                    <div className="absolute inset-0 bg-black/35" />
                ) : (
                    <div className="oq-fade-in absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-950 to-gray-950" />
                )}
            </div>

            {variant === 'split' ? (
                <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
                    <div className="grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2">
                        <div className="oq-fade-up hidden space-y-8 text-white lg:block">
                            <div className="space-y-8">
                                <div className="flex items-center gap-6">
                                    <div className="flex flex-col space-y-2">
                                        <h1 className="text-6xl font-bold tracking-tight text-white drop-shadow-sm">
                                            {bannerHeadline1}
                                        </h1>
                                        <h1 className="text-6xl font-bold tracking-tight text-white drop-shadow-sm">
                                            {bannerHeadline2}
                                        </h1>
                                    </div>
                                    <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-3xl border border-white/20 bg-slate-950 shadow-2xl ring-1 ring-white/10">
                                        {logoUrl ? (
                                            <img
                                                src={logoUrl}
                                                alt="Logo"
                                                className="h-24 w-24 rounded-xl object-contain drop-shadow-lg"
                                            />
                                        ) : (
                                            <ApplicationLogo className="h-20 w-20 fill-current text-white" />
                                        )}
                                    </div>
                                </div>

                                <p className="max-w-lg text-2xl font-light leading-relaxed text-blue-50/90">
                                    {description}
                                </p>
                            </div>

                            <div className="space-y-5 pt-4">
                                {features.map((f, idx) => (
                                    <div
                                        key={idx}
                                        className="oq-fade-up flex items-start gap-4 rounded-2xl border border-white/10 bg-slate-950 p-5 transition-colors hover:bg-slate-900"
                                        style={{ animationDelay: `${200 + idx * 90}ms` }}
                                    >
                                        <div
                                            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl shadow-inner"
                                            style={{ backgroundColor: f.color }}
                                        >
                                            {iconMap[f.icon] || iconMap.clock}
                                        </div>
                                        <div>
                                            <h3 className="mb-1 text-lg font-semibold">
                                                {f.title}
                                            </h3>
                                            <p className="text-sm leading-relaxed text-blue-100/80">
                                                {f.desc}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex w-full items-center justify-center">
                            <div
                                className="oq-fade-up w-full max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-2xl"
                                style={{ animationDelay: '120ms' }}
                            >
                                <div className="mb-6 flex items-center justify-center">
                                    <Link href="/" className="inline-flex items-center gap-3">
                                        {logoUrl ? (
                                            <img
                                                src={logoUrl}
                                                alt="Logo"
                                                className="h-12 w-12 rounded-xl object-contain"
                                            />
                                        ) : (
                                            <ApplicationLogo className="h-10 w-10 fill-current text-white" />
                                        )}
                                        <span className="text-lg font-bold text-white">
                                            {appName}
                                        </span>
                                    </Link>
                                </div>
                                {children}
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
                    <div className="oq-fade-up w-full max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-2xl">
                        <div className="mb-6 flex items-center justify-center">
                            <Link href="/" className="inline-flex items-center gap-3">
                                {logoUrl ? (
                                    <img
                                        src={logoUrl}
                                        alt="Logo"
                                        className="h-12 w-12 rounded-xl object-contain"
                                    />
                                ) : (
                                    <ApplicationLogo className="h-10 w-10 fill-current text-white" />
                                )}
                                <span className="text-lg font-bold text-white">
                                    {appName}
                                </span>
                            </Link>
                        </div>
                        {children}
                    </div>
                </div>
            )}
        </div>
    );
}
