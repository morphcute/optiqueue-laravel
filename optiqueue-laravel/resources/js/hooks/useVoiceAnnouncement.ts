import type { RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { CounterData } from '@/types/display';

type LastCalledParams = {
    counterId: number;
    ticketNumber: string;
    timestamp: number;
};

type Props = {
    audioRef: RefObject<HTMLAudioElement>;
    videoRef: RefObject<HTMLVideoElement>;
    counters: CounterData[];
    lastCalledParams: LastCalledParams | null;
};

function numberToEnglish(numStr: string): string {
    const num = parseInt(numStr, 10);
    if (!Number.isFinite(num)) return numStr;
    if (num === 0) return 'zero';

    const ones = [
        '',
        'one',
        'two',
        'three',
        'four',
        'five',
        'six',
        'seven',
        'eight',
        'nine',
    ];
    const tens = [
        '',
        '',
        'twenty',
        'thirty',
        'forty',
        'fifty',
        'sixty',
        'seventy',
        'eighty',
        'ninety',
    ];
    const teens = [
        'ten',
        'eleven',
        'twelve',
        'thirteen',
        'fourteen',
        'fifteen',
        'sixteen',
        'seventeen',
        'eighteen',
        'nineteen',
    ];

    if (num < 10) return ones[num];
    if (num < 20) return teens[num - 10];
    if (num < 100)
        return (
            tens[Math.floor(num / 10)] + (num % 10 ? ` ${ones[num % 10]}` : '')
        );
    if (num < 1000)
        return (
            `${ones[Math.floor(num / 100)]} hundred` +
            (num % 100 ? ` ${numberToEnglish(String(num % 100))}` : '')
        );
    if (num < 10000)
        return (
            `${ones[Math.floor(num / 1000)]} thousand` +
            (num % 1000 ? ` ${numberToEnglish(String(num % 1000))}` : '')
        );
    return String(num);
}

function normalizeForSpeech(message: string): string {
    const spaced = message
        .replace(/([A-Za-z])(\d)/g, '$1 $2')
        .replace(/(\d)([A-Za-z])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim();

    return spaced.replace(/\b\d+\b/g, (match) => {
        if (match.length > 1 && match.startsWith('0')) {
            return match
                .split('')
                .map((d) => numberToEnglish(d))
                .join(' ');
        }
        return numberToEnglish(match);
    });
}

function pickPreferredVoice(voices: SpeechSynthesisVoice[], selectedUri: string | null) {
    const selected = selectedUri
        ? voices.find((v) => v.voiceURI === selectedUri)
        : undefined;
    if (selected) return selected;

    const usFemale = voices.find(
        (v) =>
            v.lang === 'en-US' &&
            (v.name.toLowerCase().includes('zira') ||
                v.name.toLowerCase().includes('female')),
    );
    if (usFemale) return usFemale;

    const us = voices.find((v) => v.lang === 'en-US');
    if (us) return us;

    const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith('en-'));
    if (anyEn) return anyEn;

    return voices[0];
}

export function useVoiceAnnouncement({
    audioRef,
    videoRef,
    counters,
    lastCalledParams,
}: Props) {
    const queueRef = useRef<string[]>([]);
    const playingRef = useRef(false);
    const selectedVoiceUriRef = useRef<string | null>(null);
    const channelRef = useRef<BroadcastChannel | null>(null);

    const counterLabelById = useMemo(() => {
        const m = new Map<number, string>();
        counters.forEach((c, idx) => {
            m.set(c.CountersID, `Counter ${idx + 1}`);
        });
        return m;
    }, [counters]);

    useEffect(() => {
        selectedVoiceUriRef.current = localStorage.getItem('selectedVoiceURI');
        try {
            channelRef.current = new BroadcastChannel('video-volume');
        } catch {
            channelRef.current = null;
        }

        const onStorage = (e: StorageEvent) => {
            if (e.key === 'selectedVoiceURI' && e.newValue) {
                selectedVoiceUriRef.current = e.newValue;
            }
        };

        const ch = channelRef.current;
        const onMessage = (event: MessageEvent<any>) => {
            if (event.data?.type === 'VOICE_CHANGE' && event.data.voiceURI) {
                selectedVoiceUriRef.current = event.data.voiceURI;
            }
        };

        if (ch) ch.addEventListener('message', onMessage);
        window.addEventListener('storage', onStorage);

        return () => {
            if (ch) ch.removeEventListener('message', onMessage);
            window.removeEventListener('storage', onStorage);
            if (channelRef.current) channelRef.current.close();
        };
    }, []);

    const playDing = useCallback(async (): Promise<void> => {
        const videoEl = videoRef.current;
        const audioEl = audioRef.current;

        if (videoEl) videoEl.muted = true;
        if (!audioEl || !audioEl.src) {
            await new Promise((r) => window.setTimeout(r, 250));
            return;
        }

        await new Promise<void>((resolve) => {
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                resolve();
            };

            try {
                audioEl.currentTime = 0;
                audioEl.volume = 1;
                const p = audioEl.play();
                if (p)
                    p.catch(() => {
                        window.dispatchEvent(
                            new CustomEvent('optiqueue:audio-blocked'),
                        );
                        finish();
                    });
            } catch {
                window.dispatchEvent(new CustomEvent('optiqueue:audio-blocked'));
                finish();
                return;
            }

            const timer = window.setTimeout(finish, 3000);
            audioEl.addEventListener(
                'ended',
                () => {
                    window.clearTimeout(timer);
                    window.setTimeout(finish, 500);
                },
                { once: true },
            );
        });
    }, [audioRef, videoRef]);

    const speak = useCallback(async (text: string): Promise<void> => {
        if (!('speechSynthesis' in window)) return;
        const synth = window.speechSynthesis;
        synth.cancel();

        const processed = normalizeForSpeech(text);

        await new Promise<void>((resolve) => {
            const utterance = new SpeechSynthesisUtterance(processed);
            utterance.lang = 'en-US';
            utterance.rate = 1;
            utterance.pitch = 1;
            utterance.volume = 1;

            const voices = synth.getVoices();
            const voice = pickPreferredVoice(voices, selectedVoiceUriRef.current);
            if (voice) utterance.voice = voice;

            utterance.onend = () => resolve();
            utterance.onerror = () => resolve();
            synth.speak(utterance);
        });
    }, []);

    const processQueue = useCallback(async () => {
        if (playingRef.current) return;
        if (queueRef.current.length === 0) return;
        playingRef.current = true;

        const videoEl = videoRef.current;
        const prevMuted = videoEl?.muted ?? false;

        try {
            const next = queueRef.current.shift();
            if (!next) return;
            await playDing();
            await speak(next);
        } finally {
            if (videoEl) videoEl.muted = prevMuted;
            playingRef.current = false;
            if (queueRef.current.length) void processQueue();
        }
    }, [playDing, speak, videoRef]);

    useEffect(() => {
        if (!lastCalledParams?.ticketNumber || !lastCalledParams.counterId) return;

        const counterLabel =
            counterLabelById.get(lastCalledParams.counterId) ||
            `Counter ${lastCalledParams.counterId}`;
        const message = `Ticket ${lastCalledParams.ticketNumber}, proceed to ${counterLabel}`;
        queueRef.current.push(message);
        void processQueue();
    }, [counterLabelById, lastCalledParams, processQueue]);
}
