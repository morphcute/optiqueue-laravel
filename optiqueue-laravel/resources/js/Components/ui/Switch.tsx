import { cn } from '@/lib/utils';
import { ButtonHTMLAttributes } from 'react';

export default function Switch({
    checked,
    onCheckedChange,
    disabled,
    className,
    ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & {
    checked: boolean;
    onCheckedChange: (value: boolean) => void;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onCheckedChange(!checked)}
            className={cn(
                'relative inline-flex h-6 w-11 items-center rounded-full border border-border transition',
                checked ? 'bg-primary' : 'bg-muted',
                disabled ? 'opacity-60' : '',
                className,
            )}
            {...props}
        >
            <span
                className={cn(
                    'inline-block h-5 w-5 translate-x-0.5 rounded-full bg-background shadow transition',
                    checked ? 'translate-x-5' : 'translate-x-0.5',
                )}
            />
        </button>
    );
}

