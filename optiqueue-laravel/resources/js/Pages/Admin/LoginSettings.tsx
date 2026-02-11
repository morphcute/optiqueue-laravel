import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import {
    Check,
    Eye,
    Image as ImageIcon,
    RefreshCw,
    Save,
    Upload,
    X,
} from 'lucide-react';
import { ChangeEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import RichTextEditor from '@/Components/ui/RichTextEditor';

type SettingsResponse = {
    status: 'success';
    settings: Record<string, any>;
};

type UploadSignature = {
    signature: string;
    timestamp: number;
    cloudName: string;
    apiKey: string;
    folder: string;
};

type TabId =
    | 'general'
    | 'login'
    | 'register'
    | 'email'
    | 'cron'
    | 'users-ticket';

type PreviewId = 'login' | 'ticket';

const tabList: { id: TabId; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'login', label: 'Login page' },
    { id: 'register', label: 'Register page' },
    { id: 'email', label: 'Email' },
    { id: 'cron', label: 'Cron Jobs' },
    { id: 'users-ticket', label: 'Users-ticket' },
];

function safeString(v: unknown) {
    return typeof v === 'string' ? v : '';
}

function safeBoolean(v: unknown, fallback: boolean) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true;
        if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false;
    }
    return fallback;
}

function TextField({
    label,
    description,
    value,
    onChange,
    placeholder,
}: {
    label: string;
    description?: string;
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
}) {
    return (
        <div>
            <div className="text-sm font-semibold text-foreground">{label}</div>
            {description ? (
                <div className="mt-1 text-xs text-muted-foreground">
                    {description}
                </div>
            ) : null}
            <input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
        </div>
    );
}

function TextAreaField({
    label,
    description,
    value,
    onChange,
    rows = 3,
    placeholder,
}: {
    label: string;
    description?: string;
    value: string;
    onChange: (v: string) => void;
    rows?: number;
    placeholder?: string;
}) {
    return (
        <div>
            <div className="text-sm font-semibold text-foreground">{label}</div>
            {description ? (
                <div className="mt-1 text-xs text-muted-foreground">
                    {description}
                </div>
            ) : null}
            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                rows={rows}
                placeholder={placeholder}
                className="mt-2 w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
        </div>
    );
}

function ColorField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
}) {
    return (
        <div>
            <div className="text-sm font-semibold text-foreground">{label}</div>
            <div className="mt-2 flex items-center gap-3">
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-input bg-background"
                />
                <input
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
            </div>
        </div>
    );
}

function ToggleField({
    label,
    description,
    checked,
    onChange,
}: {
    label: string;
    description?: string;
    checked: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-muted/20 p-4">
            <div>
                <div className="text-sm font-semibold text-foreground">{label}</div>
                {description ? (
                    <div className="mt-1 text-xs text-muted-foreground">
                        {description}
                    </div>
                ) : null}
            </div>
            <label className="inline-flex items-center">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    className="h-5 w-5 rounded border border-input bg-background"
                />
            </label>
        </div>
    );
}

function ImageField({
    label,
    value,
    onChange,
    uploadType,
    getSignature,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    uploadType: 'logo' | 'banner' | 'favicon' | 'background';
    getSignature: (type: string) => Promise<UploadSignature>;
}) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [uploading, setUploading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    const pick = () => inputRef.current?.click();

    const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setErr(null);
        setUploading(true);
        try {
            const sig = await getSignature(uploadType);
            const url = `https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`;
            const form = new FormData();
            form.append('file', file);
            form.append('api_key', sig.apiKey);
            form.append('timestamp', String(sig.timestamp));
            form.append('signature', sig.signature);
            form.append('folder', sig.folder);
            const res = await fetch(url, { method: 'POST', body: form });
            if (!res.ok) throw new Error('Upload failed');
            const data = await res.json();
            const secureUrl = safeString(data?.secure_url);
            if (!secureUrl) throw new Error('Upload failed');
            onChange(secureUrl);
        } catch (e: any) {
            setErr(e?.message ?? 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div>
            <div className="text-sm font-semibold text-foreground">{label}</div>
            <div className="mt-2 grid grid-cols-[84px_1fr] gap-3">
                <div className="relative h-[84px] w-[84px] overflow-hidden rounded-xl border border-border bg-muted/30">
                    {value ? (
                        <img
                            src={value}
                            alt={label}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center">
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                        </div>
                    )}
                    {value ? (
                        <button
                            type="button"
                            onClick={() => onChange('')}
                            className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background/90 text-foreground hover:bg-background"
                            aria-label="Remove image"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    ) : null}
                </div>

                <div className="min-w-0">
                    <input
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="https://…"
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                    />
                    <div className="mt-2 flex items-center gap-2">
                        <button
                            type="button"
                            onClick={pick}
                            disabled={uploading}
                            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-60"
                        >
                            <Upload className="h-4 w-4" />
                            {uploading ? 'Uploading…' : 'Upload Image'}
                        </button>
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            onChange={onFile}
                            className="hidden"
                        />
                        <div className="text-xs text-muted-foreground">
                            Supports JPG, PNG, WEBP. Max 5MB.
                        </div>
                    </div>
                    {err ? (
                        <div className="mt-2 text-xs font-semibold text-destructive">
                            {err}
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

function Card({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle?: string;
    children: ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-4">
                <div className="text-base font-bold text-card-foreground">
                    {title}
                </div>
                {subtitle ? (
                    <div className="mt-1 text-sm text-muted-foreground">
                        {subtitle}
                    </div>
                ) : null}
            </div>
            <div className="space-y-4">{children}</div>
        </div>
    );
}

export default function AdminLoginSettings() {
    const [tab, setTab] = useState<TabId>('general');
    const [preview, setPreview] = useState<PreviewId>('login');

    const [initial, setInitial] = useState<Record<string, any> | null>(null);
    const [draft, setDraft] = useState<Record<string, any>>({});

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [savedAt, setSavedAt] = useState<number | null>(null);
    const [cronScheduleOutput, setCronScheduleOutput] = useState<string | null>(
        null,
    );
    const [cronRunOutput, setCronRunOutput] = useState<string | null>(null);
    const [cronBusy, setCronBusy] = useState(false);

    const load = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get<SettingsResponse>('/api/settings/login');
            const s = res.data.settings ?? {};
            setInitial(s);
            setDraft(s);
        } catch (e: any) {
            setError(e?.message ?? 'Failed to load');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const dirty = useMemo(() => {
        if (!initial) return false;
        return JSON.stringify(initial) !== JSON.stringify(draft);
    }, [initial, draft]);

    const setField = (key: string, value: any) =>
        setDraft((prev) => ({ ...prev, [key]: value }));

    const save = async (publish: boolean) => {
        setSaving(true);
        setError(null);
        try {
            const settingsToSave = publish
                ? {
                      ...draft,
                      isPublished: true,
                      publishedAt: new Date().toISOString(),
                  }
                : { ...draft };
            const res = await axios.put('/api/settings/login', {
                settings: settingsToSave,
            });
            const next = res.data?.settings ?? settingsToSave;
            setInitial(next);
            setDraft(next);
            setSavedAt(Date.now());
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    const loadCronSchedule = async () => {
        setCronBusy(true);
        try {
            const res = await axios.get('/api/settings/cron/schedule-list');
            setCronScheduleOutput(String(res.data?.output ?? ''));
        } catch (e: any) {
            setCronScheduleOutput(null);
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed to load schedule');
        } finally {
            setCronBusy(false);
        }
    };

    const runCreditsResetNow = async () => {
        setCronBusy(true);
        setCronRunOutput(null);
        setError(null);
        try {
            if (dirty) {
                await save(false);
            }
            const res = await axios.post('/api/settings/cron/run/credits-reset');
            setCronRunOutput(String(res.data?.output ?? ''));
            await load();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed to run credits reset');
        } finally {
            setCronBusy(false);
        }
    };

    const generateCronToken = async () => {
        setCronBusy(true);
        setError(null);
        try {
            const res = await axios.post('/api/settings/cron/generate-token');
            const token = String(res.data?.token ?? '');
            if (token) {
                setField('cronWebhookToken', token);
            }
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed to generate token');
        } finally {
            setCronBusy(false);
        }
    };

    const testCronWebhook = async () => {
        setCronBusy(true);
        setCronRunOutput(null);
        setError(null);
        try {
            const token = String(s.cronWebhookToken || '');
            if (!token) {
                setError('Webhook token is required');
                return;
            }
            const res = await axios.get('/api/cron/run', {
                params: { token, verbose: 1 },
            });
            const output = String(res.data?.output ?? '');
            setCronRunOutput(output || 'OK');
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed to call webhook');
        } finally {
            setCronBusy(false);
        }
    };

    const cancel = () => {
        if (!initial) return;
        setDraft(initial);
        setError(null);
    };

    const getSignature = async (type: string) => {
        const res = await axios.post<UploadSignature>(
            '/api/uploads/cloudinary/signature',
            { type },
        );
        return res.data;
    };

    const s = useMemo(() => {
        const nowYear = new Date().getUTCFullYear();
        return {
            appName: safeString(draft.appName) || 'OptiQueue',
            logoUrl: safeString(draft.logoUrl),
            bannerUrl: safeString(draft.bannerUrl),
            faviconUrl: safeString(draft.faviconUrl),
            backgroundUrl: safeString(draft.backgroundUrl),

            bannerHeadline1: safeString(draft.bannerHeadline1) || 'Welcome to',
            bannerHeadline2: safeString(draft.bannerHeadline2) || 'OptiQueue',
            bannerSubtext:
                safeString(draft.bannerSubtext) ||
                'Sign in to manage queues, counters, and analytics.',

            loginHeadline: safeString(draft.loginHeadline) || 'Sign In',
            loginSubheadline:
                safeString(draft.loginSubheadline) ||
                'Access your OptiQueue account to manage queues and services',
            description:
                safeString(draft.description) ||
                'Sign in to manage queues, counters, and analytics.',
            googleAuthUrl: safeString(draft.googleAuthUrl),
            enableGoogleAuth: safeBoolean(draft.enableGoogleAuth, true),
            enableUsernameLogin: safeBoolean(draft.enableUsernameLogin, true),

            feature1Title: safeString(draft.feature1Title),
            feature1Desc: safeString(draft.feature1Desc),
            feature1Icon: safeString(draft.feature1Icon),
            feature2Title: safeString(draft.feature2Title),
            feature2Desc: safeString(draft.feature2Desc),
            feature2Icon: safeString(draft.feature2Icon),
            feature3Title: safeString(draft.feature3Title),
            feature3Desc: safeString(draft.feature3Desc),
            feature3Icon: safeString(draft.feature3Icon),

            primaryColor: safeString(draft.primaryColor) || '#2563eb',
            accentColor: safeString(draft.accentColor) || '#22c55e',

            registerTitle: safeString(draft.registerTitle) || 'Student Registration',
            registerSubtitle:
                safeString(draft.registerSubtitle) ||
                'Join OptiQueue and say goodbye to long waiting lines at school service counters',
            termsUrl: safeString(draft.termsUrl) || '/terms-of-service',
            privacyUrl: safeString(draft.privacyUrl) || '/privacy-policy',
            enableLegalLinks: safeBoolean(draft.enableLegalLinks, true),

            emailFromAddress: safeString(draft.emailFromAddress),
            emailFromName: safeString(draft.emailFromName),
            adminEmail: safeString(draft.adminEmail),
            enableApprovalEmail: safeBoolean(draft.enableApprovalEmail, true),
            approvalEmailSubject:
                safeString(draft.approvalEmailSubject) ||
                'Your OptiQueue account has been approved',
            approvalEmailHtml:
                safeString(draft.approvalEmailHtml) ||
                '<p>Hello {{name}},</p><p>Your OptiQueue account has been approved. You can now sign in using your email or username.</p><p><a href="{{loginUrl}}">Sign in</a></p>',
            enableRegisterEmail: safeBoolean(draft.enableRegisterEmail, true),
            registerEmailSubject:
                safeString(draft.registerEmailSubject) ||
                'We received your OptiQueue registration',
            registerEmailHtml:
                safeString(draft.registerEmailHtml) ||
                '<p>Hello {{name}},</p><p>We received your registration and it is pending administrator approval.</p><p>Student ID: {{aid}}</p><p>You will receive another email once your account is approved.</p>',

            kioskStep1Title:
                safeString(draft.kioskStep1Title) || 'OptiQueue - Optimize Your Flow',
            kioskWelcomeText:
                safeString(draft.kioskWelcomeText) || 'Welcome to the Queue System.',
            kioskSubtext:
                safeString(draft.kioskSubtext) ||
                'We are committed to providing efficient and courteous service.',

            ticketHeaderLine1:
                safeString(draft.ticketHeaderLine1) || 'MANUEL S. ENVERGA UNIVERSITY',
            ticketHeaderLine2:
                safeString(draft.ticketHeaderLine2) ||
                'FOUNDATION - CANDELARIA INC.',
            publicQueueUrl: safeString(draft.publicQueueUrl) || '/public-queue',

            displayHeaderLine1:
                safeString(draft.displayHeaderLine1) || 'MANUEL S. ENVERGA UNIVERSITY',
            displayHeaderLine2:
                safeString(draft.displayHeaderLine2) ||
                'FOUNDATION - CANDELARIA INC.',
            displayFooterText:
                safeString(draft.displayFooterText) ||
                `© ${nowYear} OptiQueue. All rights reserved.`,

            cronCreditsResetEnabled: safeBoolean(draft.cronCreditsResetEnabled, true),
            cronCreditsResetTime: safeString(draft.cronCreditsResetTime) || '00:00',
            cronTimezone: safeString(draft.cronTimezone) || 'Asia/Manila',
            cronCreditsPerDay:
                typeof draft.cronCreditsPerDay === 'number'
                    ? draft.cronCreditsPerDay
                    : Number(draft.cronCreditsPerDay) || 5,
            cronLastCreditsResetRanAt: safeString(draft.cronLastCreditsResetRanAt),
            cronWebhookToken: safeString(draft.cronWebhookToken),
        };
    }, [draft]);

    return (
        <AuthenticatedLayout>
            <Head title="Login Settings" />

            <div className="min-h-[calc(100vh-64px)] bg-background px-3 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto w-full max-w-6xl space-y-5">
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <div className="text-2xl font-bold text-foreground">
                                    Login Settings
                                </div>
                                <div className="mt-1 text-sm text-muted-foreground">
                                    Customize the logo and the text shown on your
                                    Login and Ticket screens.
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                {!dirty && savedAt ? (
                                    <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-bold text-foreground">
                                        <Check className="h-4 w-4 text-emerald-400" />
                                        Saved
                                    </div>
                                ) : null}

                                <button
                                    type="button"
                                    onClick={cancel}
                                    disabled={!dirty || saving}
                                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-60"
                                >
                                    <X className="h-4 w-4" />
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={() => save(false)}
                                    disabled={saving || loading}
                                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-60"
                                >
                                    <Save className="h-4 w-4" />
                                    Save
                                </button>

                                <button
                                    type="button"
                                    onClick={() => save(true)}
                                    disabled={saving || loading}
                                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                                >
                                    <Save className="h-4 w-4" />
                                    Save/Publish
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-1.5">
                        {tabList.map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setTab(t.id)}
                                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                                    tab === t.id
                                        ? 'bg-background text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {error ? (
                        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">
                            {error}
                        </div>
                    ) : null}

                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            {loading ? (
                                <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                                    <div className="flex items-center gap-2">
                                        <RefreshCw className="h-4 w-4 animate-spin" />
                                        Loading…
                                    </div>
                                </div>
                            ) : tab === 'general' ? (
                                <div className="space-y-5">
                                    <Card
                                        title="App Branding"
                                        subtitle="Shared across login, kiosk, display, and tickets."
                                    >
                                        <TextField
                                            label="App title"
                                            value={s.appName}
                                            onChange={(v) => setField('appName', v)}
                                        />

                                        <ImageField
                                            label="Logo"
                                            value={s.logoUrl}
                                            onChange={(v) => setField('logoUrl', v)}
                                            uploadType="logo"
                                            getSignature={getSignature}
                                        />

                                        <ImageField
                                            label="Banner"
                                            value={s.bannerUrl}
                                            onChange={(v) => setField('bannerUrl', v)}
                                            uploadType="banner"
                                            getSignature={getSignature}
                                        />

                                        <ImageField
                                            label="Favicon"
                                            value={s.faviconUrl}
                                            onChange={(v) => setField('faviconUrl', v)}
                                            uploadType="favicon"
                                            getSignature={getSignature}
                                        />
                                    </Card>

                                    <Card
                                        title="Display Header"
                                        subtitle="Shown on the live queue display page."
                                    >
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <TextField
                                                label="Header line 1"
                                                value={s.displayHeaderLine1}
                                                onChange={(v) =>
                                                    setField('displayHeaderLine1', v)
                                                }
                                            />
                                            <TextField
                                                label="Header line 2"
                                                value={s.displayHeaderLine2}
                                                onChange={(v) =>
                                                    setField('displayHeaderLine2', v)
                                                }
                                            />
                                        </div>
                                    </Card>

                                    <Card
                                        title="Display Footer"
                                        subtitle="Shown at the bottom of the live queue display."
                                    >
                                        <TextField
                                            label="Footer text"
                                            value={s.displayFooterText}
                                            onChange={(v) => setField('displayFooterText', v)}
                                        />
                                    </Card>
                                </div>
                            ) : tab === 'login' ? (
                                <div className="space-y-5">
                                    <Card
                                        title="App Messaging"
                                        subtitle="Text shown on the login/registration marketing panel."
                                    >
                                        <TextField
                                            label="Banner headline line 1"
                                            value={s.bannerHeadline1}
                                            onChange={(v) =>
                                                setField('bannerHeadline1', v)
                                            }
                                            placeholder="Welcome to"
                                        />
                                        <TextField
                                            label="Banner headline line 2"
                                            value={s.bannerHeadline2}
                                            onChange={(v) =>
                                                setField('bannerHeadline2', v)
                                            }
                                            placeholder="OptiQueue"
                                        />
                                        <TextAreaField
                                            label="Banner subtext"
                                            value={s.bannerSubtext}
                                            onChange={(v) =>
                                                setField('bannerSubtext', v)
                                            }
                                            rows={2}
                                        />
                                        <TextAreaField
                                            label="Description"
                                            value={s.description}
                                            onChange={(v) => setField('description', v)}
                                            rows={3}
                                        />
                                    </Card>

                                    <Card
                                        title="Background"
                                        subtitle="Used as the login page background image."
                                    >
                                        <ImageField
                                            label="Background"
                                            value={s.backgroundUrl}
                                            onChange={(v) => setField('backgroundUrl', v)}
                                            uploadType="background"
                                            getSignature={getSignature}
                                        />
                                    </Card>

                                    <Card title="Login Text" subtitle="Controls the login screen copy.">
                                        <TextField
                                            label="Login headline"
                                            value={s.loginHeadline}
                                            onChange={(v) => setField('loginHeadline', v)}
                                            placeholder="Sign In"
                                        />
                                        <TextAreaField
                                            label="Login subheadline"
                                            value={s.loginSubheadline}
                                            onChange={(v) => setField('loginSubheadline', v)}
                                            rows={2}
                                            placeholder="Access your OptiQueue account…"
                                        />
                                        <ToggleField
                                            label="Enable username login"
                                            description="Shows the Email/Username toggle on the login form."
                                            checked={s.enableUsernameLogin}
                                            onChange={(v) => setField('enableUsernameLogin', v)}
                                        />
                                        <TextField
                                            label="Google Auth URL"
                                            description="Leave blank to hide the Google sign-in button."
                                            value={s.googleAuthUrl}
                                            onChange={(v) => setField('googleAuthUrl', v)}
                                            placeholder="/auth/google/redirect"
                                        />
                                        <ToggleField
                                            label="Enable Google sign-in"
                                            description="Shows the Google sign-in button when a Google Auth URL is set."
                                            checked={s.enableGoogleAuth}
                                            onChange={(v) => setField('enableGoogleAuth', v)}
                                        />
                                    </Card>

                                    <Card title="Feature Cards" subtitle="Shown on the left-side marketing panel.">
                                        <TextField
                                            label="Feature 1 title"
                                            value={s.feature1Title}
                                            onChange={(v) => setField('feature1Title', v)}
                                        />
                                        <TextAreaField
                                            label="Feature 1 description"
                                            value={s.feature1Desc}
                                            onChange={(v) => setField('feature1Desc', v)}
                                            rows={2}
                                        />
                                        <TextField
                                            label="Feature 1 icon"
                                            value={s.feature1Icon}
                                            onChange={(v) => setField('feature1Icon', v)}
                                            placeholder="clock"
                                        />

                                        <div className="h-px w-full bg-white/10" />

                                        <TextField
                                            label="Feature 2 title"
                                            value={s.feature2Title}
                                            onChange={(v) => setField('feature2Title', v)}
                                        />
                                        <TextAreaField
                                            label="Feature 2 description"
                                            value={s.feature2Desc}
                                            onChange={(v) => setField('feature2Desc', v)}
                                            rows={2}
                                        />
                                        <TextField
                                            label="Feature 2 icon"
                                            value={s.feature2Icon}
                                            onChange={(v) => setField('feature2Icon', v)}
                                            placeholder="clipboard"
                                        />

                                        <div className="h-px w-full bg-white/10" />

                                        <TextField
                                            label="Feature 3 title"
                                            value={s.feature3Title}
                                            onChange={(v) => setField('feature3Title', v)}
                                        />
                                        <TextAreaField
                                            label="Feature 3 description"
                                            value={s.feature3Desc}
                                            onChange={(v) => setField('feature3Desc', v)}
                                            rows={2}
                                        />
                                        <TextField
                                            label="Feature 3 icon"
                                            value={s.feature3Icon}
                                            onChange={(v) => setField('feature3Icon', v)}
                                            placeholder="chart"
                                        />
                                    </Card>

                                    <Card title="Colors" subtitle="Used for buttons and accents.">
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <ColorField
                                                label="Primary color"
                                                value={s.primaryColor}
                                                onChange={(v) => setField('primaryColor', v)}
                                            />
                                            <ColorField
                                                label="Accent color"
                                                value={s.accentColor}
                                                onChange={(v) => setField('accentColor', v)}
                                            />
                                        </div>
                                    </Card>
                                </div>
                            ) : tab === 'register' ? (
                                <Card
                                    title="Register Text"
                                    subtitle="Controls the register screen copy."
                                >
                                    <TextField
                                        label="Register headline"
                                        value={s.registerTitle}
                                        onChange={(v) => setField('registerTitle', v)}
                                    />
                                    <TextAreaField
                                        label="Register subheadline"
                                        value={s.registerSubtitle}
                                        onChange={(v) => setField('registerSubtitle', v)}
                                        rows={2}
                                    />
                                    <ToggleField
                                        label="Enable Terms and Privacy links"
                                        description="Shows the Terms of Service and Privacy Policy section on registration."
                                        checked={s.enableLegalLinks}
                                        onChange={(v) => setField('enableLegalLinks', v)}
                                    />
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <TextField
                                            label="Terms of Service URL"
                                            value={s.termsUrl}
                                            onChange={(v) => setField('termsUrl', v)}
                                        />
                                        <TextField
                                            label="Privacy Policy URL"
                                            value={s.privacyUrl}
                                            onChange={(v) => setField('privacyUrl', v)}
                                        />
                                    </div>
                                </Card>
                            ) : tab === 'email' ? (
                                <div className="space-y-5">
                                    <Card
                                        title="Email Addresses"
                                        subtitle="These settings affect outgoing emails. SMTP still comes from your server mail configuration."
                                    >
                                        <ToggleField
                                            label="Enable approval email"
                                            description="Sends an email to the student when their account is approved."
                                            checked={s.enableApprovalEmail}
                                            onChange={(v) => setField('enableApprovalEmail', v)}
                                        />
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <TextField
                                                label="Email From address"
                                                description="Overrides the default FROM address for approval emails."
                                                value={s.emailFromAddress}
                                                onChange={(v) => setField('emailFromAddress', v)}
                                                placeholder="no-reply@yourdomain.com"
                                            />
                                            <TextField
                                                label="Email From name"
                                                description="Optional display name for the FROM address."
                                                value={s.emailFromName}
                                                onChange={(v) => setField('emailFromName', v)}
                                                placeholder="OptiQueue"
                                            />
                                        </div>
                                        <TextField
                                            label="Admin email (BCC)"
                                            description="Optional BCC for approval emails."
                                            value={s.adminEmail}
                                            onChange={(v) => setField('adminEmail', v)}
                                            placeholder="admin@yourdomain.com"
                                        />
                                    </Card>

                                    <Card
                                        title="Approval Email Template"
                                        subtitle="Use placeholders: {{name}}, {{username}}, {{email}}, {{loginUrl}}, {{appName}}"
                                    >
                                        <TextField
                                            label="Subject"
                                            value={s.approvalEmailSubject}
                                            onChange={(v) => setField('approvalEmailSubject', v)}
                                        />
                                        <div>
                                            <div className="text-sm font-semibold text-foreground">
                                                Email body (HTML)
                                            </div>
                                            <div className="mt-1 text-xs text-muted-foreground">
                                                This content is sent as an HTML email when a student is approved.
                                            </div>
                                            <div className="mt-2">
                                                <RichTextEditor
                                                    value={s.approvalEmailHtml}
                                                    onChange={(v) => setField('approvalEmailHtml', v)}
                                                    placeholder="<p>Hello {{name}},</p><p>Your account has been approved.</p>"
                                                />
                                            </div>
                                        </div>
                                    </Card>

                                    <Card
                                        title="Registration Email Template"
                                        subtitle="Use placeholders: {{name}}, {{username}}, {{email}}, {{aid}}, {{loginUrl}}, {{appName}}"
                                    >
                                        <ToggleField
                                            label="Enable registration email"
                                            description="Sends an email to the student immediately after registration submission."
                                            checked={s.enableRegisterEmail}
                                            onChange={(v) => setField('enableRegisterEmail', v)}
                                        />
                                        <TextField
                                            label="Subject"
                                            value={s.registerEmailSubject}
                                            onChange={(v) => setField('registerEmailSubject', v)}
                                        />
                                        <div>
                                            <div className="text-sm font-semibold text-foreground">
                                                Email body (HTML)
                                            </div>
                                            <div className="mt-1 text-xs text-muted-foreground">
                                                This content is sent as an HTML email after a student submits registration.
                                            </div>
                                            <div className="mt-2">
                                                <RichTextEditor
                                                    value={s.registerEmailHtml}
                                                    onChange={(v) => setField('registerEmailHtml', v)}
                                                    placeholder="<p>Hello {{name}},</p><p>We received your registration.</p>"
                                                />
                                            </div>
                                        </div>
                                    </Card>
                                </div>
                            ) : tab === 'cron' ? (
                                <div className="space-y-5">
                                    <Card
                                        title="Credits Reset Schedule"
                                        subtitle="This config controls when the daily credits reset job is due. Your server must still run the Laravel scheduler (schedule:run) every minute."
                                    >
                                        <ToggleField
                                            label="Enable daily credits reset"
                                            checked={s.cronCreditsResetEnabled}
                                            onChange={(v) => setField('cronCreditsResetEnabled', v)}
                                        />

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <TextField
                                                label="Run time (HH:MM)"
                                                description="Example: 00:00"
                                                value={String(s.cronCreditsResetTime ?? '00:00')}
                                                onChange={(v) => setField('cronCreditsResetTime', v)}
                                            />
                                            <TextField
                                                label="Timezone"
                                                description="Example: Asia/Manila"
                                                value={String(s.cronTimezone ?? 'Asia/Manila')}
                                                onChange={(v) => setField('cronTimezone', v)}
                                            />
                                        </div>

                                        <div>
                                            <div className="text-sm font-semibold text-foreground">
                                                Credits per day
                                            </div>
                                            <div className="mt-1 text-xs text-muted-foreground">
                                                How many queue credits each student gets after reset.
                                            </div>
                                            <input
                                                type="number"
                                                min={1}
                                                max={999}
                                                value={Number(s.cronCreditsPerDay ?? 5)}
                                                onChange={(e) =>
                                                    setField(
                                                        'cronCreditsPerDay',
                                                        Number(e.target.value) || 0,
                                                    )
                                                }
                                                className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                                            />
                                        </div>

                                        <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm">
                                            <div className="font-semibold text-foreground">
                                                Last manual run
                                            </div>
                                            <div className="mt-1 text-xs text-muted-foreground">
                                                {s.cronLastCreditsResetRanAt
                                                    ? new Date(
                                                          String(s.cronLastCreditsResetRanAt),
                                                      ).toLocaleString()
                                                    : '—'}
                                            </div>
                                        </div>

                                        <Card
                                            title="cron-job.org Webhook"
                                            subtitle="Use this when you are on shared hosting without real cron. Add a cron-job.org task calling this URL every 1 minute."
                                        >
                                            <TextField
                                                label="Webhook token"
                                                description="Required in the URL. Keep this secret."
                                                value={s.cronWebhookToken}
                                                onChange={(v) => setField('cronWebhookToken', v)}
                                                placeholder="Click Generate to create a token"
                                            />

                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={generateCronToken}
                                                    disabled={cronBusy || saving}
                                                    className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm hover:bg-muted/40 disabled:opacity-50"
                                                >
                                                    Generate token
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={testCronWebhook}
                                                    disabled={cronBusy || saving}
                                                    className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm hover:bg-muted/40 disabled:opacity-50"
                                                >
                                                    Test webhook now
                                                </button>
                                            </div>

                                            <div className="rounded-xl border border-border bg-background p-4 text-xs text-foreground">
                                                <div className="font-semibold">
                                                    Webhook URL (example)
                                                </div>
                                                <div className="mt-1 break-all text-muted-foreground">
                                                    {`https://YOUR-DOMAIN.com/api/cron/run?token=${s.cronWebhookToken || 'YOUR_TOKEN'}`}
                                                </div>
                                                <div className="mt-2 text-muted-foreground">
                                                    Optional: add <span className="font-mono">verbose=1</span> for more output.
                                                </div>
                                            </div>
                                        </Card>

                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={runCreditsResetNow}
                                                disabled={cronBusy || saving}
                                                className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 disabled:opacity-50"
                                            >
                                                Run credits reset now
                                            </button>
                                            <button
                                                type="button"
                                                onClick={loadCronSchedule}
                                                disabled={cronBusy || saving}
                                                className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm hover:bg-muted/40 disabled:opacity-50"
                                            >
                                                View schedule list
                                            </button>
                                        </div>

                                        {cronRunOutput ? (
                                            <pre className="whitespace-pre-wrap rounded-xl border border-border bg-background p-4 text-xs text-foreground">
                                                {cronRunOutput}
                                            </pre>
                                        ) : null}

                                        {cronScheduleOutput ? (
                                            <pre className="whitespace-pre-wrap rounded-xl border border-border bg-background p-4 text-xs text-foreground">
                                                {cronScheduleOutput}
                                            </pre>
                                        ) : null}
                                    </Card>
                                </div>
                            ) : tab === 'users-ticket' ? (
                                <div className="space-y-5">
                                    <Card
                                        title="Kiosk Step 1"
                                        subtitle="Header and welcome text on the kiosk flow."
                                    >
                                        <TextField
                                            label="Step 1 title"
                                            value={s.kioskStep1Title}
                                            onChange={(v) => setField('kioskStep1Title', v)}
                                        />
                                        <TextAreaField
                                            label="Welcome text"
                                            value={s.kioskWelcomeText}
                                            onChange={(v) => setField('kioskWelcomeText', v)}
                                            rows={2}
                                        />
                                        <TextAreaField
                                            label="Subtext"
                                            value={s.kioskSubtext}
                                            onChange={(v) => setField('kioskSubtext', v)}
                                            rows={2}
                                        />
                                    </Card>

                                    <Card
                                        title="Printable Ticket"
                                        subtitle="Header lines and the public queue tracking URL."
                                    >
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <TextField
                                                label="Header line 1"
                                                value={s.ticketHeaderLine1}
                                                onChange={(v) =>
                                                    setField('ticketHeaderLine1', v)
                                                }
                                            />
                                            <TextField
                                                label="Header line 2"
                                                value={s.ticketHeaderLine2}
                                                onChange={(v) =>
                                                    setField('ticketHeaderLine2', v)
                                                }
                                            />
                                        </div>
                                        <TextField
                                            label="Public queue URL"
                                            value={s.publicQueueUrl}
                                            onChange={(v) => setField('publicQueueUrl', v)}
                                        />
                                    </Card>
                                </div>
                            ) : null}
                        </div>

                        <div className="lg:col-span-5">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                                    <Eye className="h-4 w-4 text-muted-foreground" />
                                    Live Preview
                                </div>
                            </div>

                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-card p-1.5">
                                <button
                                    type="button"
                                    onClick={() => setPreview('login')}
                                    className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${
                                        preview === 'login'
                                            ? 'bg-background text-foreground shadow-sm'
                                            : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                                    }`}
                                >
                                    Login preview
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreview('ticket')}
                                    className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${
                                        preview === 'ticket'
                                            ? 'bg-background text-foreground shadow-sm'
                                            : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                                    }`}
                                >
                                    Ticket preview
                                </button>
                            </div>

                            <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                                <div
                                    className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950"
                                    style={{
                                        backgroundImage: s.backgroundUrl
                                            ? `url(${s.backgroundUrl})`
                                            : undefined,
                                        backgroundSize: 'cover',
                                        backgroundPosition: 'center',
                                    }}
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-black/65 via-slate-950/70 to-black/75" />

                                    <div className="relative z-10 flex h-full w-full items-center justify-center p-5">
                                        <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70 shadow-2xl backdrop-blur-xl">
                                            <div className="flex items-center gap-3 bg-red-800 px-4 py-3">
                                                <div className="h-9 w-9 overflow-hidden rounded-xl bg-white/10">
                                                    {s.logoUrl ? (
                                                        <img
                                                            src={s.logoUrl}
                                                            alt="Logo"
                                                            className="h-9 w-9 object-contain"
                                                        />
                                                    ) : (
                                                        <div className="h-9 w-9" />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="truncate text-sm font-bold text-white">
                                                        {s.appName}
                                                    </div>
                                                    <div className="truncate text-[10px] font-semibold text-white/80">
                                                        {s.bannerSubtext}
                                                    </div>
                                                </div>
                                            </div>

                                            {preview === 'login' ? (
                                                <div className="p-4">
                                                    <div className="text-lg font-bold text-white">
                                                        {s.loginHeadline}
                                                    </div>
                                                    <div className="mt-1 text-xs font-semibold text-white/70">
                                                        {s.loginSubheadline}
                                                    </div>

                                                    <div className="mt-4 space-y-3">
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div className="h-8 rounded-lg bg-white/10" />
                                                            <div className="h-8 rounded-lg bg-white/10" />
                                                        </div>
                                                        <div className="h-9 rounded-lg bg-white/10" />
                                                        <div className="h-9 rounded-lg bg-white/10" />
                                                        <div
                                                            className="h-10 rounded-lg"
                                                            style={{
                                                                backgroundColor:
                                                                    s.primaryColor,
                                                            }}
                                                        />
                                                    </div>

                                                    <div className="mt-4 text-center text-[10px] font-semibold text-white/40">
                                                        © {new Date().getUTCFullYear()}{' '}
                                                        {s.appName}. All rights reserved.
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="p-4">
                                                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                                                        <div className="text-center text-[10px] font-bold uppercase tracking-widest text-white/70">
                                                            {s.ticketHeaderLine1}
                                                        </div>
                                                        <div className="mt-1 text-center text-[10px] font-bold uppercase tracking-widest text-white/50">
                                                            {s.ticketHeaderLine2}
                                                        </div>

                                                        <div className="mt-4 space-y-2">
                                                            <div className="flex items-center justify-between">
                                                                <div className="h-7 w-24 rounded bg-white/10" />
                                                                <div className="h-7 w-28 rounded bg-white/10" />
                                                            </div>
                                                            <div className="h-12 rounded bg-white/10" />
                                                            <div className="h-10 rounded bg-white/10" />
                                                        </div>
                                                    </div>

                                                    <div className="mt-4 text-center text-[10px] font-semibold text-white/40">
                                                        {s.displayFooterText}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
