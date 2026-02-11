import ApplicationLogo from '@/Components/ApplicationLogo';
import { formatManilaLongDate } from '@/lib/time';
import { Calendar, CloudSun } from 'lucide-react';
import { useEffect, useState } from 'react';

type DisplayBranding = {
    logoUrl?: string | null;
    kioskBannerUrl?: string | null;
    appName?: string;
    ticketHeaderLine1?: string;
    ticketHeaderLine2?: string;
};

type Props = {
    currentTime: string;
    variant?: 'red' | 'purple' | 'glass';
    weather?: {
        temperature: number;
        locationName: string;
        loading: boolean;
        error: boolean;
    };
    branding?: {
        logoUrl?: string;
        appName?: string;
        ticketHeaderLine1?: string;
        ticketHeaderLine2?: string;
    };
};

export default function Header({ currentTime, variant = 'red', weather, branding: passedBranding }: Props) {
    const [dateString, setDateString] = useState('');
    const [branding, setBranding] = useState<DisplayBranding | null>(passedBranding ? {
        logoUrl: passedBranding.logoUrl || null,
        kioskBannerUrl: null,
        appName: passedBranding.appName || 'OptiQueue',
        ticketHeaderLine1: passedBranding.ticketHeaderLine1 || 'Manuel S. Enverga University Foundation',
        ticketHeaderLine2: passedBranding.ticketHeaderLine2 || 'Candelaria Inc.',
    } : null);

    useEffect(() => {
        if (passedBranding) {
            setBranding({
                logoUrl: passedBranding.logoUrl || null,
                kioskBannerUrl: null,
                appName: passedBranding.appName || 'OptiQueue',
                ticketHeaderLine1: passedBranding.ticketHeaderLine1 || 'Manuel S. Enverga University Foundation',
                ticketHeaderLine2: passedBranding.ticketHeaderLine2 || 'Candelaria Inc.',
            });
        }
    }, [passedBranding]);

    useEffect(() => {
        setDateString(formatManilaLongDate(new Date()));
    }, [currentTime]);

    const gradients = {
        red: 'from-red-950 via-red-900 to-red-950',
        purple: 'from-slate-950 via-purple-950 to-slate-950',
        glass: 'from-black/40 via-black/20 to-black/40 backdrop-blur-xl border-b border-white/10',
    };

    const borders = {
        red: 'border-b-4 border-red-700',
        purple: 'border-b-4 border-purple-600',
        glass: 'border-b border-white/10',
    };

    const logoUrl =
        branding?.logoUrl?.trim() || branding?.kioskBannerUrl?.trim() || null;
    const appTitle = branding?.appName?.trim() || 'OptiQueue';
    const headerLine1 =
        branding?.ticketHeaderLine1 ||
        'Manuel S. Enverga University Foundation';
    const headerLine2 = branding?.ticketHeaderLine2 || 'Candelaria Inc.';

    return (
        <div
            className={`z-50 shrink-0 ${borders[variant]} bg-linear-to-r ${gradients[variant]} px-6 py-4 shadow-2xl`}
        >
            <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                    <div className="relative h-16 w-16 drop-shadow-2xl filter">
                        {logoUrl ? (
                            <img
                                src={logoUrl}
                                alt="Logo"
                                className="h-16 w-16 object-contain drop-shadow-lg"
                            />
                        ) : (
                            <ApplicationLogo className="h-16 w-16 fill-current text-white drop-shadow-lg" />
                        )}
                    </div>
                    <div className="hidden h-10 w-0.5 bg-white/10 lg:block" />
                    <div className="min-w-0 flex flex-col justify-center">
                        <h1 className="text-4xl font-black leading-none tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                            {appTitle}
                        </h1>
                        <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-white opacity-70">
                            {headerLine1}
                        </p>
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white opacity-60">
                            {headerLine2}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-8">
                    {weather && !weather.loading && !weather.error && (
                        <div className="hidden flex-col items-end justify-center text-white md:flex">
                            <div className="mb-0.5 flex items-center gap-2">
                                <CloudSun className="h-5 w-5 text-yellow-400 drop-shadow-lg" />
                                <span className="text-2xl font-black tracking-tight drop-shadow-md">
                                    {weather.temperature}°C
                                </span>
                            </div>
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider opacity-60">
                                {weather.locationName}
                            </span>
                        </div>
                    )}

                    <div className="hidden h-12 w-px bg-linear-to-b from-transparent via-white/20 to-transparent md:block" />

                    <div className="flex flex-col items-end justify-center text-white">
                        <div className="font-mono text-5xl font-black leading-none tracking-widest tabular-nums drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
                            {currentTime}
                        </div>
                        <div className="mt-1 flex items-center gap-2 opacity-80">
                            <Calendar className="h-3 w-3" />
                            <span className="text-right text-xs font-bold uppercase tracking-[0.15em]">
                                {dateString}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
