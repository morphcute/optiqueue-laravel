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

export default function Design3Layout({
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
    const prevTicketsRef = useRef<Record<number, string>>({});
    const [blinkTickets, setBlinkTickets] = useState<Record<number, boolean>>(
        {},
    );

    useEffect(() => {
        if (lastCalledParams?.counterId) {
            const index = counters.findIndex(
                (c) => c.CountersID === lastCalledParams.counterId,
            );
            if (index !== -1) {
                setBlinkTickets((prev) => ({ ...prev, [index]: true }));
                const timer = window.setTimeout(() => {
                    setBlinkTickets((prev) => ({ ...prev, [index]: false }));
                }, 5000);
                return () => window.clearTimeout(timer);
            }
        }
    }, [lastCalledParams, counters]);

    useEffect(() => {
        const newBlinks: Record<number, boolean> = {};
        let changed = false;

        counters.forEach((_, index) => {
            const current = displayData[index]?.ticket || '';
            const previous = prevTicketsRef.current[index] || '';
            if (current !== '' && current !== previous) {
                newBlinks[index] = true;
                changed = true;
            }
            prevTicketsRef.current[index] = current;
        });

        if (changed) {
            setBlinkTickets(newBlinks);
            const timer = window.setTimeout(
                () => setBlinkTickets({}),
                5000,
            );
            return () => window.clearTimeout(timer);
        }
    }, [displayData, counters]);

    return (
        <div className="flex h-screen w-screen flex-col overflow-hidden bg-gray-100">
            <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

            <Header
                currentTime={currentTime}
                variant="red"
                weather={weather}
                branding={branding}
            />

            <div className="flex flex-1 gap-3 overflow-hidden p-3">
                <div className="flex w-[35%] flex-col gap-3">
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

                <div className="flex min-w-0 flex-1 overflow-hidden">
                    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border-2 border-red-900 bg-white shadow-xl">
                        <div className="border-b-2 border-red-900 bg-gradient-to-r from-red-800 via-red-700 to-red-800 px-2 py-3">
                            <div className="text-center text-base font-bold uppercase tracking-wide text-white sm:text-lg md:text-xl">
                                Service Status
                            </div>
                        </div>

                        <div className="flex flex-1 flex-col overflow-hidden">
                            <div className="grid grid-cols-3 gap-px bg-red-700 text-sm font-bold uppercase text-white sm:text-base md:text-lg">
                                <div className="bg-red-700 px-3 py-3 text-center">
                                    Counter
                                </div>
                                <div className="bg-red-700 px-3 py-3 text-center">
                                    Service
                                </div>
                                <div className="bg-red-700 px-3 py-3 text-center">
                                    Queue #
                                </div>
                            </div>

                            <div className="custom-scrollbar flex-1 overflow-y-auto bg-red-200">
                                {counters.map((counter, index) => {
                                    const service =
                                        displayData[index]?.service || '—';
                                    const ticket =
                                        displayData[index]?.ticket || '—';
                                    const onBreak = isCounterOnBreak?.(
                                        counter.CountersID,
                                    );
                                    const breakInfo = getCounterBreakInfo?.(
                                        counter.CountersID,
                                    );
                                    const timeRemaining =
                                        getBreakTimeRemaining?.(
                                            counter.CountersID,
                                        );

                                    if (onBreak) {
                                        return (
                                            <div
                                                key={counter.CountersID}
                                                className="grid grid-cols-3 items-center gap-0 border-b-2 border-orange-300 bg-gradient-to-r from-orange-100 to-orange-200 last:border-b-0"
                                                style={{
                                                    minHeight: `${100 / Math.max(1, counters.length)}%`,
                                                }}
                                            >
                                                <div className="flex h-full items-center justify-center">
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-700 shadow-lg sm:h-14 sm:w-14 md:h-16 md:w-16">
                                                        <span className="text-lg font-black text-white sm:text-xl md:text-2xl">
                                                            {index + 1}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex h-full flex-col items-center justify-center px-2 text-center">
                                                    <div className="flex items-center gap-2">
                                                        <Coffee className="h-6 w-6 text-orange-600 animate-coffee-blink" />
                                                        <p className="text-xl font-black uppercase text-orange-900 md:text-2xl">
                                                            On Break
                                                        </p>
                                                    </div>
                                                    {breakInfo?.breakReason ? (
                                                        <p className="text-sm font-semibold italic text-orange-700">
                                                            {breakInfo.breakReason}
                                                        </p>
                                                    ) : null}
                                                </div>

                                                <div className="flex h-full items-center justify-center px-2">
                                                    {timeRemaining ? (
                                                        <div className="flex flex-col items-center gap-1">
                                                            <div className="flex items-center gap-1">
                                                                <Clock className="h-4 w-4 text-orange-700" />
                                                                <span className="text-xs font-bold uppercase text-orange-800">
                                                                    Returns in
                                                                </span>
                                                            </div>
                                                            <p className="font-mono text-lg font-black text-orange-900">
                                                                {timeRemaining}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <div className="text-xl font-bold text-orange-400">
                                                            —
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    }

                                    return (
                                        <div
                                            key={counter.CountersID}
                                            className="grid grid-cols-3 items-center gap-px border-b border-red-200 bg-white last:border-b-0"
                                            style={{
                                                minHeight: `${100 / Math.max(1, counters.length)}%`,
                                            }}
                                        >
                                            <div className="flex h-full items-center justify-center">
                                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-red-700 to-red-900 sm:h-14 sm:w-14 md:h-16 md:w-16">
                                                    <span className="text-lg font-black text-white sm:text-xl md:text-2xl">
                                                        {index + 1}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex h-full items-center justify-center px-2 text-center font-bold text-red-900">
                                                {service}
                                            </div>
                                            <div className="flex h-full items-center justify-center">
                                                {ticket !== '—' ? (
                                                    <div
                                                        className={`rounded-lg bg-gradient-to-r from-red-700 to-red-900 px-4 py-2.5 text-lg font-black tracking-wider text-white sm:text-xl md:text-2xl ${
                                                            blinkTickets[index]
                                                                ? 'animate-ticket-blink shadow-lg shadow-red-500/50'
                                                                : ''
                                                        }`}
                                                    >
                                                        {ticket}
                                                    </div>
                                                ) : (
                                                    <div className="text-xl font-bold text-gray-400">
                                                        —
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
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
