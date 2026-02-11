import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <GuestLayout variant="center">
            <Head title="Forgot Password" />

            <div className="mb-6 text-center">
                <h2 className="text-2xl font-bold tracking-tight text-white">
                    Forgot password?
                </h2>
                <p className="mt-2 text-sm text-white/70">
                    Enter your email to receive a password reset link.
                </p>
            </div>

            {status && (
                <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-200">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="email"
                        className="text-xs font-bold uppercase tracking-wide text-white/70"
                    >
                        Email address
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="mt-2 w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 outline-none focus:border-white/20 focus:bg-white/15"
                        autoComplete="username"
                        onChange={(e) => setData('email', e.target.value)}
                        autoFocus
                    />
                    {errors.email ? (
                        <p className="mt-2 text-sm font-semibold text-red-200">
                            {errors.email}
                        </p>
                    ) : null}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 disabled:opacity-60"
                >
                    Send reset link
                </button>

                <div className="pt-2 text-center">
                    <Link
                        href={route('login')}
                        className="text-sm font-semibold text-white/70 underline hover:text-white"
                    >
                        Back to login
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
