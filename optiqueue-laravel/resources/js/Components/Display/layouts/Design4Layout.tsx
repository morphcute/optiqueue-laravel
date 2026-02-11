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

export default function Design4Layout({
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
        <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#f5f5f5]">
            <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

            <Header
                currentTime={currentTime}
                variant="red"
                weather={weather}
                branding={branding}
            />

            <div className="flex flex-1 gap-3 overflow-hidden px-3 py-2">
                <div className="flex w-[45%] flex-col gap-3">
                    <VideoPlayer
                        videoRef={videoRef}
                        videos={videos}
                        currentVideoIndex={currentVideoIndex}
                        variant="maroon"
                    />

                    <WaitingTickets
                        departmentTickets={departmentTickets}
                        variant="maroon"
                    />
                </div>

                <div className="flex w-[55%] items-stretch">
                    <div className="flex flex-1 flex-col overflow-hidden rounded-xl border-8 border-[#800000] bg-white">
                        <div className="flex bg-[#800000] text-white">
                            <div className="w-1/2 border-r border-white/20 px-6 py-5 text-center">
                                <span className="text-3xl font-extrabold tracking-wide">
                                    TELLER
                                </span>
                            </div>
                            <div className="w-1/2 px-6 py-5 text-center">
                                <span className="text-3xl font-extrabold tracking-wide">
                                    TICKET NO.
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto bg-[#f4f4f4]">
                            <table className="h-full w-full border-collapse">
                                <tbody>
                                    {counters.map((counter, index) => {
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
                                                <tr
                                                    key={counter.CountersID}
                                                    className="border-b border-[#e1e1e1] bg-linear-to-r from-orange-100 to-orange-200 last:border-b-0"
                                                    style={{
                                                        height:
                                                            counters.length > 0
                                                                ? `${100 / counters.length}%`
                                                                : undefined,
                                                    }}
                                                >
                                                    <td className="w-1/2 px-6 py-6 text-center align-middle">
                                                        <div className="flex items-center justify-center gap-2">
                                                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-500">
                                                                <span className="text-2xl font-bold text-white">
                                                                    {index + 1}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="w-1/2 px-6 py-6 align-middle">
                                                        <div className="flex flex-col items-center justify-center gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <Coffee className="h-6 w-6 animate-coffee-blink text-orange-600" />
                                                                <span className="text-2xl font-black uppercase text-orange-900">
                                                                    On Break
                                                                </span>
                                                            </div>
                                                            {breakInfo?.breakReason ? (
                                                                <span className="text-sm font-semibold text-orange-700">
                                                                    {breakInfo.breakReason}
                                                                </span>
                                                            ) : null}
                                                            {timeRemaining ? (
                                                                <div className="mt-1 flex items-center gap-2 rounded-lg bg-orange-300/50 px-3 py-1">
                                                                    <Clock className="h-4 w-4 text-orange-700" />
                                                                    <span className="font-mono text-sm font-bold text-orange-800">
                                                                        {timeRemaining}
                                                                    </span>
                                                                </div>
                                                            ) : null}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        }

                                        return (
                                            <tr
                                                key={counter.CountersID}
                                                className="border-b border-[#e1e1e1] last:border-b-0"
                                                style={{
                                                    height:
                                                        counters.length > 0
                                                            ? `${100 / counters.length}%`
                                                            : undefined,
                                                }}
                                            >
                                                <td className="w-1/2 bg-[#f8f8f8] px-6 py-6 text-center align-middle">
                                                    <span className="text-4xl font-bold text-[#333333]">
                                                        {index + 1}
                                                    </span>
                                                </td>
                                                <td className="w-1/2 bg-[#f8f8f8] px-6 py-6 text-center align-middle">
                                                    <span
                                                        id={`prionumber-${index}`}
                                                        className={`text-4xl font-extrabold tracking-[0.18em] transition-all duration-300 ${
                                                            blinkTickets[index]
                                                                ? 'animate-ticket-blink text-[#800000]'
                                                                : 'text-[#333333]'
                                                        }`}
                                                    >
                                                        {ticket}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <Footer
                variant="slate"
                newsItems={newsItems}
                newsEnabled={newsEnabled}
                branding={branding}
            />
        </div>
    );
}
