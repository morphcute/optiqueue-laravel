import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import { CloudSun, Coffee, Clock } from 'lucide-react';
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
    branding?: {
        logoUrl?: string;
        appName?: string;
        ticketHeaderLine1?: string;
        ticketHeaderLine2?: string;
        footerText?: string;
    };
};



function CounterCardWithBreak({
    counter,
    index,
    service,
    ticket,
    onBreak,
    breakInfo,
    timeRemaining,
    isBlinking,
    totalCounters,
}: {
    counter: CounterData;
    index: number;
    service: string;
    ticket: string;
    onBreak: boolean;
    breakInfo: any;
    timeRemaining: string;
    isBlinking: boolean;
    totalCounters: number;
}) {
    const counterNumSize =
        totalCounters <= 4 ? 'text-2xl' : totalCounters <= 6 ? 'text-xl' : 'text-lg';

    const ticketSize =
        totalCounters <= 4 ? 'text-3xl' : totalCounters <= 6 ? 'text-2xl' : 'text-xl';

    const serviceSize =
        totalCounters <= 4 ? 'text-sm' : totalCounters <= 6 ? 'text-xs' : 'text-[11px]';

    const breakTitleSize =
        totalCounters <= 4 ? 'text-xl' : totalCounters <= 6 ? 'text-lg' : 'text-base';

    const outerPadding = 'p-3';

    if (onBreak) {
        return (
            <div
                className={`relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-orange-400 bg-linear-to-br from-orange-100 via-orange-50 to-orange-100 shadow-xl ${outerPadding}`}
            >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(251,146,60,0.08)_1px,transparent_1px)] bg-size-[18px_18px]" />

                <div className="relative z-10 flex h-full flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 rounded-lg bg-orange-500 px-3 py-1.5 text-white shadow-md">
                            <span className="text-[11px] font-bold uppercase tracking-wide">
                                Counter
                            </span>
                            <span className={`${counterNumSize} font-black`}>
                                {index + 1}
                            </span>
                        </div>
                        <Coffee className="h-6 w-6 animate-coffee-blink text-orange-600" />
                    </div>

                    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-orange-300 bg-white/85 px-3 py-3 shadow-inner backdrop-blur-sm">
                        <p
                            className={`${breakTitleSize} font-black uppercase tracking-wider text-orange-600`}
                        >
                            On Break
                        </p>
                        {breakInfo?.breakReason ? (
                            <p className="mt-1 w-full truncate text-center text-xs font-semibold uppercase text-orange-700">
                                {breakInfo.breakReason}
                            </p>
                        ) : null}
                    </div>

                    {timeRemaining ? (
                        <div className="flex items-center justify-center gap-2 rounded-lg border border-orange-300 bg-orange-200/80 px-3 py-1.5">
                            <Clock className="h-4 w-4 text-orange-700" />
                            <div className="flex items-baseline gap-1.5">
                                <p className="text-[11px] font-bold uppercase text-orange-700">
                                    Returns in
                                </p>
                                <p className="font-mono text-lg font-black text-orange-900">
                                    {timeRemaining}
                                </p>
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        );
    }

    return (
        <div
            className={`relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-purple-400 bg-linear-to-br from-purple-100 via-purple-50 to-indigo-50 shadow-xl ${outerPadding}`}
        >
            <div className="relative z-10 flex h-full flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                    <div className="shrink-0 rounded-lg bg-linear-to-br from-purple-600 to-indigo-600 px-3 py-1.5 shadow-md">
                        <div className="mb-0.5 text-[11px] font-bold uppercase tracking-wide leading-none text-purple-100">
                            Counter
                        </div>
                        <div
                            className={`text-center ${counterNumSize} font-black leading-none text-white`}
                        >
                            {index + 1}
                        </div>
                    </div>
                    <div className="min-w-0 flex-1 rounded-lg border border-purple-300 bg-white/75 px-3 py-1.5">
                        <div className="mb-0.5 text-[11px] font-bold uppercase tracking-wide leading-none text-purple-700">
                            Service
                        </div>
                        <div
                            className={`truncate ${serviceSize} font-bold text-purple-900`}
                        >
                            {service}
                        </div>
                    </div>
                </div>

                <div
                    className={`flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-purple-300 bg-white/85 px-3 py-3 shadow-inner transition-all duration-300 ${
                        isBlinking ? 'ring-2 ring-purple-500/50' : ''
                    }`}
                >
                    <div
                        className={`mb-1 text-xs font-bold uppercase tracking-wide transition-colors ${
                            isBlinking ? 'text-purple-700' : 'text-purple-600'
                        }`}
                    >
                        Now Serving
                    </div>
                    {ticket ? (
                        <div
                            id={`prionumber-${index}`}
                            className={`rounded-xl px-7 py-3 ${ticketSize} font-black tracking-[0.18em] shadow-md transition-all duration-300 ${
                                isBlinking ? 'bg-linear-to-r from-purple-600 to-indigo-600 text-white animate-ticket-blink scale-110' : 'bg-slate-200 text-slate-800 border border-slate-300'
                            }`}
                        >
                            {ticket}
                        </div>
                    ) : (
                        <div
                            id={`prionumber-${index}`}
                            className={`${ticketSize} font-black tracking-[0.18em] text-purple-300`}
                        >
                            —
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function Design2Layout({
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
    branding: passedBranding,
}: Props) {
    const prevTicketsRef = useRef<Record<number, string>>({});
    const [blinkTickets, setBlinkTickets] = useState<Record<number, boolean>>(
        {},
    );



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



    const totalCounters = counters.length;

    return (
        <div className="fixed inset-0 flex flex-col overflow-hidden bg-linear-to-br from-slate-900 via-slate-800 to-slate-900">
            <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

            <Header currentTime={currentTime} variant="purple" weather={weather} branding={passedBranding} />

            <div className="flex flex-1 gap-4 overflow-hidden p-4">
                <div className="flex w-[40%] flex-col gap-4">
                    <VideoPlayer
                        videoRef={videoRef}
                        videos={videos}
                        currentVideoIndex={currentVideoIndex}
                        variant="purple"
                    />

                    <WaitingTickets
                        departmentTickets={departmentTickets}
                        variant="purple"
                    />
                </div>

                <div className="flex w-[60%] flex-col overflow-hidden">
                    <div className="flex h-full flex-col overflow-hidden rounded-2xl border-4 border-purple-500 bg-white shadow-2xl">
                        <div className="border-b-2 border-purple-100 bg-slate-50 px-4 py-2">
                            <h2 className="text-center text-sm font-black uppercase tracking-[0.3em] text-purple-800">
                                Service Status
                            </h2>
                        </div>

                        <div className="flex-1 bg-slate-50/50 p-4">
                            <div
                                className={`grid h-full w-full gap-3 ${
                                    totalCounters <= 2
                                        ? 'grid-cols-1 auto-rows-fr'
                                        : totalCounters <= 6
                                          ? 'grid-cols-2 auto-rows-fr'
                                          : totalCounters <= 8
                                            ? 'grid-cols-2 grid-rows-4'
                                            : 'grid-cols-3 auto-rows-fr'
                                }`}
                            >
                                {counters.map((counter, index) => {
                                    const service =
                                        displayData[index]?.service || '—';
                                    const ticket =
                                        displayData[index]?.ticket || '';
                                    const onBreak =
                                        isCounterOnBreak?.(counter.CountersID) ||
                                        false;
                                    const breakInfo =
                                        getCounterBreakInfo?.(counter.CountersID) ||
                                        null;
                                    const timeRemaining =
                                        getBreakTimeRemaining?.(counter.CountersID) ||
                                        '';

                                    return (
                                        <CounterCardWithBreak
                                            key={counter.CountersID}
                                            counter={counter}
                                            index={index}
                                            service={service}
                                            ticket={ticket}
                                            onBreak={onBreak}
                                            breakInfo={breakInfo}
                                            timeRemaining={timeRemaining}
                                            isBlinking={false} // Disable blinking
                                            totalCounters={totalCounters}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Footer
                variant="purple"
                newsItems={newsItems}
                newsEnabled={newsEnabled}
                branding={passedBranding}
            />
        </div>
    );
}
