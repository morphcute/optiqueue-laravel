import { cn } from '@/lib/utils';
import { forwardRef, InputHTMLAttributes } from 'react';

const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
    ({ className, ...props }, ref) => {
        return (
            <input
                ref={ref}
                className={cn(
                    'h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20',
                    className,
                )}
                {...props}
            />
        );
    },
);

Input.displayName = 'Input';

export default Input;

