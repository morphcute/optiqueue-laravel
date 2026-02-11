import axios from 'axios';
import { useEffect } from 'react';

export default function usePresenceHeartbeat(enabled: boolean) {
    useEffect(() => {
        if (!enabled) return;
        let stopped = false;

        const ping = async () => {
            if (stopped) return;
            try {
                await axios.post('/api/presence/heartbeat');
            } catch {
            }
        };

        ping();
        const interval = window.setInterval(ping, 30_000);

        const onVisibility = () => {
            ping();
        };
        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            stopped = true;
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [enabled]);
}
