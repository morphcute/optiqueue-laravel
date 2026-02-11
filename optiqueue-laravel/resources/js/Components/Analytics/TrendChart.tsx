import { cn } from '@/lib/utils';
import { useMemo } from 'react';

type Point = {
    label: string;
    value: number;
};

export default function TrendChart({
    points,
    variant,
    className,
}: {
    points: Point[];
    variant: 'area' | 'line' | 'bar';
    className?: string;
}) {
    const stats = useMemo(() => {
        const values = points.map((p) => p.value);
        const max = values.length ? Math.max(...values) : 0;
        const avg = values.length
            ? Math.round(
                  (values.reduce((a, b) => a + b, 0) / values.length) * 100,
              ) / 100
            : 0;
        return { max, avg };
    }, [points]);

    const dims = {
        w: 900,
        h: 320,
        p: { l: 48, r: 20, t: 18, b: 58 },
    };
    const innerW = dims.w - dims.p.l - dims.p.r;
    const innerH = dims.h - dims.p.t - dims.p.b;

    const maxY = Math.max(1, stats.max);
    const ticks = 4;

    const x = (idx: number) => {
        if (points.length <= 1) return dims.p.l + innerW / 2;
        return dims.p.l + (idx / (points.length - 1)) * innerW;
    };

    const y = (v: number) => {
        const clamped = Math.max(0, v);
        return dims.p.t + innerH - (clamped / maxY) * innerH;
    };

    const linePath = useMemo(() => {
        if (!points.length) return '';
        return points
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${x(idx)} ${y(p.value)}`)
            .join(' ');
    }, [points, stats.max]);

    const areaPath = useMemo(() => {
        if (!points.length) return '';
        const top = points
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${x(idx)} ${y(p.value)}`)
            .join(' ');
        const baseline = dims.p.t + innerH;
        return `${top} L ${x(points.length - 1)} ${baseline} L ${x(0)} ${baseline} Z`;
    }, [points, stats.max]);

    const bars = useMemo(() => {
        if (!points.length) return [];
        const slot = innerW / Math.max(1, points.length);
        const barW = Math.min(36, Math.max(12, slot * 0.55));
        return points.map((p, idx) => {
            const cx = dims.p.l + slot * idx + slot / 2;
            const x0 = cx - barW / 2;
            const y0 = y(p.value);
            const h = dims.p.t + innerH - y0;
            return { x: x0, y: y0, w: barW, h, idx, value: p.value };
        });
    }, [points, stats.max]);

    return (
        <div className={cn('w-full', className)}>
            <svg
                viewBox={`0 0 ${dims.w} ${dims.h}`}
                className="h-[340px] w-full"
                role="img"
            >
                <defs>
                    <linearGradient
                        id="trendAreaFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <stop
                            offset="0%"
                            stopColor="currentColor"
                            stopOpacity="0.35"
                        />
                        <stop
                            offset="100%"
                            stopColor="currentColor"
                            stopOpacity="0"
                        />
                    </linearGradient>
                </defs>

                {Array.from({ length: ticks + 1 }).map((_, i) => {
                    const yy =
                        dims.p.t + (i / ticks) * innerH;
                    return (
                        <line
                            key={i}
                            x1={dims.p.l}
                            x2={dims.w - dims.p.r}
                            y1={yy}
                            y2={yy}
                            stroke="currentColor"
                            opacity={0.08}
                        />
                    );
                })}

                {variant === 'bar' ? (
                    <>
                        {bars.map((b) => (
                            <rect
                                key={b.idx}
                                x={b.x}
                                y={b.y}
                                width={b.w}
                                height={b.h}
                                rx={6}
                                fill="currentColor"
                                opacity={0.35}
                            />
                        ))}
                        <path
                            d={linePath}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.5}
                            opacity={0.85}
                        />
                    </>
                ) : (
                    <>
                        {variant === 'area' && (
                            <path
                                d={areaPath}
                                fill="url(#trendAreaFill)"
                                opacity={0.9}
                            />
                        )}
                        <path
                            d={linePath}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.75}
                            opacity={0.85}
                        />
                    </>
                )}

                {points.map((p, idx) => (
                    <text
                        key={idx}
                        x={x(idx)}
                        y={dims.h - 18}
                        fontSize="11"
                        fill="currentColor"
                        opacity={0.55}
                        textAnchor="end"
                        transform={`rotate(-35 ${x(idx)} ${dims.h - 18})`}
                    >
                        {p.label}
                    </text>
                ))}
            </svg>

            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <div />
                <div className="flex items-center gap-6">
                    <div className="text-right">
                        <div>Highest</div>
                        <div className="font-semibold text-foreground">
                            {stats.max}
                        </div>
                    </div>
                    <div className="text-right">
                        <div>Average</div>
                        <div className="font-semibold text-foreground">
                            {stats.avg}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

