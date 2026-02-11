import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler, useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        login: '',
        password: '',
        remember: false as boolean,
    });

    const [title, setTitle] = useState('Sign In');
    const [subtitle, setSubtitle] = useState(
        'Access your OptiQueue account to manage queues and services.',
    );
    const [showPassword, setShowPassword] = useState(false);
    const [loginMode, setLoginMode] = useState<'email' | 'username'>('email');
    const [googleAuthUrl, setGoogleAuthUrl] = useState<string>('');
    const [enableGoogleAuth, setEnableGoogleAuth] = useState(true);
    const [enableUsernameLogin, setEnableUsernameLogin] = useState(true);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await fetch('/api/settings/login', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const s = payload?.settings ?? {};
                if (cancelled) return;
                const headline =
                    (typeof s.loginHeadline === 'string' && s.loginHeadline.trim()
                        ? s.loginHeadline
                        : null) ||
                    (typeof s.loginTitle === 'string' && s.loginTitle.trim()
                        ? s.loginTitle
                        : null);
                const subheadline =
                    (typeof s.loginSubheadline === 'string' &&
                    s.loginSubheadline.trim()
                        ? s.loginSubheadline
                        : null) ||
                    (typeof s.loginSubtitle === 'string' && s.loginSubtitle.trim()
                        ? s.loginSubtitle
                        : null);
                if (headline) setTitle(headline);
                if (subheadline) setSubtitle(subheadline);
                if (typeof s.googleAuthUrl === 'string' && s.googleAuthUrl.trim()) {
                    setGoogleAuthUrl(s.googleAuthUrl);
                }
                if (typeof s.enableGoogleAuth === 'boolean') {
                    setEnableGoogleAuth(s.enableGoogleAuth);
                }
                if (typeof s.enableUsernameLogin === 'boolean') {
                    setEnableUsernameLogin(s.enableUsernameLogin);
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

    useEffect(() => {
        if (!enableUsernameLogin) setLoginMode('email');
    }, [enableUsernameLogin]);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout variant="split">
            <Head title="Log in" />

            {status && (
                <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-200">
                    {status}
                </div>
            )}

            <div className="mb-6 text-center">
                <h2 className="text-2xl font-bold tracking-tight text-white">
                    {title}
                </h2>
                <p className="mt-2 text-sm text-white/70">{subtitle}</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
                {enableGoogleAuth && googleAuthUrl ? (
                    <>
                        <a
                            href={googleAuthUrl}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-bold text-white/90 hover:bg-white/10"
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 48 48"
                                aria-hidden="true"
                            >
                                <path
                                    fill="#FFC107"
                                    d="M43.611 20.083H42V20H24v8h11.303C33.652 32.66 29.243 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.047 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
                                />
                                <path
                                    fill="#FF3D00"
                                    d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.047 6.053 29.268 4 24 4c-7.682 0-14.354 4.337-17.694 10.691z"
                                />
                                <path
                                    fill="#4CAF50"
                                    d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.221 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
                                />
                                <path
                                    fill="#1976D2"
                                    d="M43.611 20.083H42V20H24v8h11.303c-.792 2.244-2.231 4.149-4.094 5.57h.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
                                />
                            </svg>
                            Continue with Google
                        </a>

                        <div className="flex items-center gap-3">
                            <div className="h-px flex-1 bg-white/10" />
                            <div className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                                or continue with
                            </div>
                            <div className="h-px flex-1 bg-white/10" />
                        </div>
                    </>
                ) : null}

                <div>
                    <div className="flex items-center justify-between gap-3">
                        <label
                            htmlFor="login"
                            className="text-xs font-bold uppercase tracking-wide text-white/70"
                        >
                            {loginMode === 'email' ? 'Email address' : 'Username'}
                        </label>
                        {enableUsernameLogin ? (
                            <div className="inline-flex overflow-hidden rounded-lg border border-white/10 bg-white/5">
                                <button
                                    type="button"
                                    onClick={() => setLoginMode('email')}
                                    className={`px-3 py-1.5 text-xs font-bold transition-colors ${
                                        loginMode === 'email'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    Email
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLoginMode('username')}
                                    className={`px-3 py-1.5 text-xs font-bold transition-colors ${
                                        loginMode === 'username'
                                            ? 'bg-blue-600 text-white'
                                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    Username
                                </button>
                            </div>
                        ) : null}
                    </div>
                    <input
                        id="login"
                        type="text"
                        name="login"
                        value={data.login}
                        className="mt-2 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 outline-none ring-0 focus:border-white/20 focus:bg-white/15"
                        autoComplete={loginMode === 'email' ? 'email' : 'username'}
                        onChange={(e) => setData('login', e.target.value)}
                        autoFocus
                        placeholder={
                            loginMode === 'email'
                                ? 'student@university.edu'
                                : 'your_username'
                        }
                    />
                    {errors.login ? (
                        <p className="mt-2 text-sm font-semibold text-red-200">
                            {errors.login}
                        </p>
                    ) : null}
                </div>

                <div>
                    <div className="flex items-center justify-between">
                        <label
                            htmlFor="password"
                            className="text-xs font-bold uppercase tracking-wide text-white/70"
                        >
                            Password
                        </label>
                        {canResetPassword ? (
                            <Link
                                href={route('password.request')}
                                className="text-xs font-semibold text-white/70 underline hover:text-white"
                            >
                                Forgot password?
                            </Link>
                        ) : null}
                    </div>
                    <div className="relative mt-2">
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            className="w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 pr-11 text-sm text-white placeholder-white/40 outline-none ring-0 focus:border-white/20 focus:bg-white/15"
                            autoComplete="current-password"
                            onChange={(e) => setData('password', e.target.value)}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-white"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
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

                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="h-4 w-4 rounded border-white/20 bg-white/10 text-white"
                    />
                    <span className="text-sm text-white/70">Remember me</span>
                </label>

                <button
                    type="submit"
                    disabled={processing}
                    className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 disabled:opacity-60"
                >
                    Sign In
                </button>

                <div className="pt-2 text-center text-sm text-white/70">
                    Don&apos;t have an account?{' '}
                    <Link
                        href={route('register')}
                        className="font-semibold text-white underline hover:text-white/90"
                    >
                        Register
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
