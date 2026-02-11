import { cn } from '@/lib/utils';
import { HTMLAttributes } from 'react';

export default function Badge({
    className,
    ...props
}: HTMLAttributes<HTMLSpanElement> & {
    variant?: 'default' | 'secondary' | 'success' | 'warning' | 'danger';
}) {
    const variant = (props as any).variant ?? 'default';
    const variantClass =
        variant === 'success'
            ? 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20'
            : variant === 'warning'
              ? 'bg-amber-500/10 text-amber-400 ring-amber-500/20'
              : variant === 'danger'
                ? 'bg-red-500/10 text-red-400 ring-red-500/20'
                : variant === 'secondary'
                  ? 'bg-muted text-muted-foreground ring-border'
                  : 'bg-primary/10 text-primary ring-primary/20';

    const { variant: _variant, ...rest } = props as any;

    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
                variantClass,
                className,
            )}
            {...rest}
        />
    );
}

