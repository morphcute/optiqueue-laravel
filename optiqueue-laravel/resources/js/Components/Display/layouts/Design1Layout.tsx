import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Coffee, Clock } from 'lucide-react';
import type {
    CounterData,
    DepartmentTickets,
    DisplayData,
    Video,
} from '@/types/display';
import Header from '@/Components/Display/Header';
import Footer from '@/Components/Display/Footer';
import VideoPlayer from '@/Components/Display/VideoPlayer';
import WaitingTickets from '@/Components/Display/WaitingTickets';

interface LoginSettings {
    appName?: string;
    logoUrl?: string;
    bannerUrl?: string;
    faviconUrl?: string;
    footerText?: string;
    ticketHeaderLine1?: string;
    ticketHeaderLine2?: string;
}

type Props = {
    counters: CounterData[];
    displayData: DisplayData;
    videos: Video[];
    currentVideoIndex: number;
    departmentTickets: DepartmentTickets;
    currentTime: string;
    videoRef: RefObject<HTMLVideoElement>;
    audioRef: RefObject<HTMLAudioElement>;
    isCounterOnBreak?: (counterId: number) => boolean;
    getCounterBreakInfo?: (counterId: number) => any;
    getBreakTimeRemaining?: (counterId: number) => string;
    lastCalledParams?: {
        counterId: number;
        ticketNumber: string;
        timestamp: number;
    } | null;
    weather?: {
        temperature: number;
        locationName: string;
        loading: boolean;
        error: boolean;
    };
    newsItems?: string[];
    newsEnabled?: boolean;
    branding?: LoginSettings;
};

function CounterCollageRed({
    counters,
    displayData,
    isCounterOnBreak,
    getCounterBreakInfo,
    getBreakTimeRemaining,
    lastCalledParams,
}: {
    counters: CounterData[];
    displayData: DisplayData;
    isCounterOnBreak?: (counterId: number) => boolean;
    getCounterBreakInfo?: (counterId: number) => any;
    getBreakTimeRemaining?: (counterId: number) => string;
    lastCalledParams?: {
        counterId: number;
        ticketNumber: string;
        timestamp: number;
    } | null;
}) {
    const prevTicketsRef = useRef<Record<number, string>>({});
    const [blinkTickets, setBlinkTickets] = useState<Record<number, boolean>>({});

    // Blinking disabled - remove blinking effects
    useEffect(() => {
        // No blinking logic - keep empty
    }, [lastCalledParams, counters]);

    useEffect(() => {
        // No blinking logic - just update prev tickets reference
        counters.forEach((_, index) => {
            const current = displayData[index]?.ticket || '';
            prevTicketsRef.current[index] = current;
        });
    }, [displayData, counters]);

    return (
        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border bg-white px-4 py-2">
                <h2 className="text-center text-sm font-bold uppercase tracking-[0.25em] text-red-800 md:text-lg">
                    Service Status
                </h2>
            </div>

            <div className="flex-1 overflow-hidden bg-slate-50 p-3">
                <div className="grid h-full w-full grid-cols-1 gap-3">
                    {counters.map((counter, index) => {
                        const service = displayData[index]?.service || '—';
                        const ticket = displayData[index]?.ticket || '';
                        const onBreak = isCounterOnBreak?.(counter.CountersID);
                        const breakInfo = getCounterBreakInfo?.(counter.CountersID);
                        const timeRemaining = getBreakTimeRemaining?.(
                            counter.CountersID,
                        );

                        if (onBreak) {
                            return (
                                <div
                                    key={counter.CountersID}
                                    className="relative flex h-full items-center rounded-2xl border-2 border-orange-400 bg-gradient-to-br from-orange-50 to-orange-100 px-5 py-2 shadow-sm"
                                    style={{
                                        minHeight: `${100 / Math.max(1, counters.length)}%`,
                                    }}
                                >
                                    <div className="flex min-w-[70px] flex-col items-center justify-center">
                                        <span className="text-[10px] font-bold uppercase text-orange-700">
                                            Counter
                                        </span>
                                        <span className="mt-1 inline-flex h-12 w-12 items-center justify-center rounded-full bg-orange-500 text-xl font-bold text-white shadow-md">
                                            {index + 1}
                                        </span>
                                    </div>

                                    <div className="flex flex-1 flex-col items-center justify-center text-center">
                                        <div className="flex items-center gap-4">
                                            <Coffee className="h-8 w-8 text-orange-600" />
                                            <div>
                                                <p className="text-xl font-black uppercase leading-none text-orange-900 md:text-3xl">
                                                    On Break
                                                </p>
                                                {breakInfo?.breakReason ? (
                                                    <p className="mt-1 text-sm font-bold uppercase tracking-wide text-orange-700">
                                                        {breakInfo.breakReason}
                                                    </p>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>

                                    {timeRemaining ? (
                                        <div className="flex min-w-[140px] items-center justify-center gap-3 rounded-xl bg-orange-600 px-5 py-2 text-white shadow-md">
                                            <Clock className="h-6 w-6" />
                                            <div className="text-center">
                                                <p className="mb-1 text-[10px] font-bold uppercase leading-none opacity-80">
                                                    Returns in
                                                </p>
                                                <p className="font-mono text-2xl font-black leading-none">
                                                    {timeRemaining}
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="min-w-[140px]" />
                                    )}
                                </div>
                            );
                        }

                        return (
                            <div
                                key={counter.CountersID}
                                className="flex h-full items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-2 shadow-sm"
                                style={{
                                    minHeight: `${100 / Math.max(1, counters.length)}%`,
                                }}
                            >
                                <div className="flex min-w-[70px] flex-col items-center justify-center">
                                    <span className="text-[10px] font-bold uppercase text-slate-500">
                                        Counter
                                    </span>
                                    <span className="mt-1 inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-800 text-2xl font-black text-white shadow-md">
                                        {index + 1}
                                    </span>
                                </div>

                                <div className="flex h-full flex-1 items-center gap-6">
                                    <div className="flex h-full flex-1 items-center justify-center">
                                        {ticket ? (
                                            <div
                                                id={`prionumber-${index}`}
                                                className={`text-5xl font-black tracking-widest transition-all duration-300 md:text-7xl text-red-800`}
                                            >
                                                {ticket}
                                            </div>
                                        ) : (
                                            <div className="text-5xl font-black tracking-widest text-slate-300 md:text-7xl">
                                                —
                                            </div>
                                        )}
                                    </div>

                                    <div className="h-full w-[40%] min-w-[200px]">
                                        <div className="flex h-full w-full items-center">
                                            <p className="w-full truncate text-center text-lg font-bold uppercase text-slate-800 md:text-2xl">
                                                {service}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export default function Design1Layout({
    counters,
    displayData,
    videos,
    currentVideoIndex,
    departmentTickets,
    currentTime,
    videoRef,
    audioRef,
    isCounterOnBreak,
    getCounterBreakInfo,
    getBreakTimeRemaining,
    lastCalledParams,
    weather,
    newsItems,
    newsEnabled,
    branding,
}: Props) {
    return (
        <div className="flex h-screen w-screen flex-col overflow-hidden bg-black antialiased">
            <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

            <Header
                currentTime={currentTime}
                variant="red"
                weather={weather}
                branding={branding}
            />

            <div className="flex flex-1 gap-3 overflow-hidden p-2">
                <div className="flex w-1/3 flex-col gap-3 overflow-hidden">
                    <VideoPlayer
                        videoRef={videoRef}
                        videos={videos}
                        currentVideoIndex={currentVideoIndex}
                        variant="default"
                    />

                    <WaitingTickets
                        departmentTickets={departmentTickets}
                        variant="red"
                    />
                </div>

                <div className="h-full w-2/3 min-w-0 overflow-hidden">
                    <CounterCollageRed
                        counters={counters}
                        displayData={displayData}
                        isCounterOnBreak={isCounterOnBreak}
                        getCounterBreakInfo={getCounterBreakInfo}
                        getBreakTimeRemaining={getBreakTimeRemaining}
                        lastCalledParams={lastCalledParams}
                    />
                </div>
            </div>

            <Footer
                variant="red"
                newsItems={newsItems}
                newsEnabled={newsEnabled}
                branding={branding}
            />
        </div>
    );
}
