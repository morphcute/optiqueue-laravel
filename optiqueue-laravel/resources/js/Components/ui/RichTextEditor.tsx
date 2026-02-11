import { cn } from '@/lib/utils';
import { Bold, Italic, Link2, List, Underline } from 'lucide-react';
import { useEffect, useRef } from 'react';

export default function RichTextEditor({
    value,
    onChange,
    placeholder,
    className,
}: {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    className?: string;
}) {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const lastValueRef = useRef<string>('');

    useEffect(() => {
        const el = editorRef.current;
        if (!el) return;
        if (value === lastValueRef.current) return;
        el.innerHTML = value || '';
        lastValueRef.current = value || '';
    }, [value]);

    const exec = (command: string) => {
        const el = editorRef.current;
        if (!el) return;
        el.focus();
        try {
            document.execCommand(command);
        } catch {
        }
        const html = el.innerHTML || '';
        lastValueRef.current = html;
        onChange(html);
    };

    const createLink = () => {
        const el = editorRef.current;
        if (!el) return;
        el.focus();
        const url = window.prompt('Enter link URL');
        if (!url) return;
        try {
            document.execCommand('createLink', false, url);
        } catch {
        }
        const html = el.innerHTML || '';
        lastValueRef.current = html;
        onChange(html);
    };

    const onInput = () => {
        const el = editorRef.current;
        if (!el) return;
        const html = el.innerHTML || '';
        lastValueRef.current = html;
        onChange(html);
    };

    return (
        <div className={cn('rounded-xl border border-border bg-background', className)}>
            <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/20 p-2">
                <button
                    type="button"
                    onClick={() => exec('bold')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
                    aria-label="Bold"
                >
                    <Bold className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    onClick={() => exec('italic')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
                    aria-label="Italic"
                >
                    <Italic className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    onClick={() => exec('underline')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
                    aria-label="Underline"
                >
                    <Underline className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    onClick={() => exec('insertUnorderedList')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
                    aria-label="Bullet list"
                >
                    <List className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    onClick={createLink}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
                    aria-label="Insert link"
                >
                    <Link2 className="h-4 w-4" />
                </button>
            </div>

            <div className="relative">
                {!value && placeholder ? (
                    <div className="pointer-events-none absolute left-3 top-3 text-sm text-muted-foreground">
                        {placeholder}
                    </div>
                ) : null}
                <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={onInput}
                    className="min-h-[180px] px-3 py-3 text-sm text-foreground outline-none"
                />
            </div>
        </div>
    );
}

