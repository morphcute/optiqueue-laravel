import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler, useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import TosPrivacyModal from '@/Components/Legal/TosPrivacyModal';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        username: '',
        birthday: '',
        aid: '',
        password: '',
        password_confirmation: '',
    });

    const [title, setTitle] = useState('Student Registration');
    const [subtitle, setSubtitle] = useState(
        'Enter details below to create your account',
    );
    const [noticeTitle, setNoticeTitle] = useState('Verification Required');
    const [noticeMessage, setNoticeMessage] = useState(
        'Your Full Name, Birthday, and Student ID must match school records.',
    );
    const [termsUrl, setTermsUrl] = useState('/terms-of-service');
    const [privacyUrl, setPrivacyUrl] = useState('/privacy-policy');
    const [enableLegalLinks, setEnableLegalLinks] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [legalOpen, setLegalOpen] = useState(false);
    const [legalTab, setLegalTab] = useState<'tos' | 'privacy'>('tos');

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await fetch('/api/settings/login', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const s = payload?.settings ?? {};
                if (cancelled) return;
                if (typeof s.registerTitle === 'string' && s.registerTitle.trim()) {
                    setTitle(s.registerTitle);
                }
                if (typeof s.registerSubtitle === 'string' && s.registerSubtitle.trim()) {
                    setSubtitle(s.registerSubtitle);
                }
                if (
                    typeof s.registerNoticeTitle === 'string' &&
                    s.registerNoticeTitle.trim()
                ) {
                    setNoticeTitle(s.registerNoticeTitle);
                }
                if (
                    typeof s.registerNoticeMessage === 'string' &&
                    s.registerNoticeMessage.trim()
                ) {
                    setNoticeMessage(s.registerNoticeMessage);
                }
                if (typeof s.termsUrl === 'string' && s.termsUrl.trim()) {
                    setTermsUrl(s.termsUrl);
                }
                if (typeof s.privacyUrl === 'string' && s.privacyUrl.trim()) {
                    setPrivacyUrl(s.privacyUrl);
                }
                if (typeof s.enableLegalLinks === 'boolean') {
                    setEnableLegalLinks(s.enableLegalLinks);
                }
            } catch {
                return;
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, []);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout variant="center">
            <Head title="Register" />

            <div className="mb-6 text-center">
                <h2 className="text-2xl font-bold tracking-tight text-white">
                    {title}
                </h2>
                <p className="mt-2 text-sm text-white/70">{subtitle}</p>
            </div>

            <div className="mb-4 rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
                <p className="text-sm font-bold text-orange-200">{noticeTitle}</p>
                <p className="mt-1 text-xs text-orange-100/80">
                    {noticeMessage}
                </p>
            </div>

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label className="text-xs font-bold uppercase tracking-wide text-white/70">
                        Full name
                    </label>
                    <input
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        className="mt-2 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white outline-none focus:border-white/20 focus:bg-white/15"
                        required
                    />
                    {errors.name ? (
                        <p className="mt-2 text-sm font-semibold text-red-200">
                            {errors.name}
                        </p>
                    ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wide text-white/70">
                            Birthday
                        </label>
                        <input
                            type="date"
                            value={data.birthday}
                            onChange={(e) => setData('birthday', e.target.value)}
                            className="mt-2 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white outline-none focus:border-white/20 focus:bg-white/15"
                            required
                        />
                        {errors.birthday ? (
                            <p className="mt-2 text-sm font-semibold text-red-200">
                                {errors.birthday}
                            </p>
                        ) : null}
                    </div>
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wide text-white/70">
                            Student ID
                        </label>
                        <input
                            value={data.aid}
                            onChange={(e) => setData('aid', e.target.value)}
                            className="mt-2 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white outline-none focus:border-white/20 focus:bg-white/15"
                            required
                        />
                        {errors.aid ? (
                            <p className="mt-2 text-sm font-semibold text-red-200">
                                {errors.aid}
                            </p>
                        ) : null}
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wide text-white/70">
                            Email
                        </label>
                        <input
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className="mt-2 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white outline-none focus:border-white/20 focus:bg-white/15"
                            required
                        />
                        {errors.email ? (
                            <p className="mt-2 text-sm font-semibold text-red-200">
                                {errors.email}
                            </p>
                        ) : null}
                    </div>

                    <div>
                        <label className="text-xs font-bold uppercase tracking-wide text-white/70">
                            Username
                        </label>
                        <input
                            value={data.username}
                            onChange={(e) => setData('username', e.target.value)}
                            className="mt-2 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white outline-none focus:border-white/20 focus:bg-white/15"
                            required
                        />
                        {errors.username ? (
                            <p className="mt-2 text-sm font-semibold text-red-200">
                                {errors.username}
                            </p>
                        ) : null}
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wide text-white/70">
                            Password
                        </label>
                        <div className="relative mt-2">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 pr-11 text-sm text-white outline-none focus:border-white/20 focus:bg-white/15"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-white"
                                aria-label={
                                    showPassword ? 'Hide password' : 'Show password'
                                }
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        {errors.password ? (
                            <p className="mt-2 text-sm font-semibold text-red-200">
                                {errors.password}
                            </p>
                        ) : null}
                    </div>
                    <div>
                        <label className="text-xs font-bold uppercase tracking-wide text-white/70">
                            Confirm password
                        </label>
                        <div className="relative mt-2">
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={data.password_confirmation}
                                onChange={(e) =>
                                    setData('password_confirmation', e.target.value)
                                }
                                className="w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 pr-11 text-sm text-white outline-none focus:border-white/20 focus:bg-white/15"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((v) => !v)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-white"
                                aria-label={
                                    showConfirmPassword
                                        ? 'Hide password'
                                        : 'Show password'
                                }
                            >
                                {showConfirmPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        {errors.password_confirmation ? (
                            <p className="mt-2 text-sm font-semibold text-red-200">
                                {errors.password_confirmation}
                            </p>
                        ) : null}
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 disabled:opacity-60"
                >
                    Submit Registration
                </button>

                {enableLegalLinks ? (
                    <div className="text-center text-xs text-white/60">
                        By registering, you agree to our{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setLegalTab('tos');
                                setLegalOpen(true);
                            }}
                            className="font-semibold text-white/75 underline hover:text-white"
                        >
                            Terms of Service
                        </button>{' '}
                        and{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setLegalTab('privacy');
                                setLegalOpen(true);
                            }}
                            className="font-semibold text-white/75 underline hover:text-white"
                        >
                            Privacy Policy
                        </button>
                        .
                        <TosPrivacyModal
                            open={legalOpen}
                            tab={legalTab}
                            onTabChange={setLegalTab}
                            onClose={() => setLegalOpen(false)}
                        />
                    </div>
                ) : null}

                <div className="pt-2 text-center text-sm text-white/70">
                    Already have an account?{' '}
                    <Link
                        href={route('login')}
                        className="font-semibold text-white underline hover:text-white/90"
                    >
                        Sign in here
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
