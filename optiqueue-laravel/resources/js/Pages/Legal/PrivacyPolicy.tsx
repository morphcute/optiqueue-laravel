import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link } from '@inertiajs/react';
import { PrivacyPolicyContent } from '@/Components/Legal/TosPrivacyModal';
import { X } from 'lucide-react';

export default function PrivacyPolicyPage() {
    return (
        <GuestLayout variant="center">
            <Head title="Privacy Policy" />
            <div className="relative rounded-2xl border border-white/10 bg-white/5 p-5">
                <Link
                    href={route('register')}
                    className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white hover:bg-white/10"
                    aria-label="Close"
                >
                    <X className="h-4 w-4" />
                </Link>

                <div className="mb-6 text-center">
                    <h2 className="text-2xl font-bold tracking-tight text-white">
                        Privacy Policy
                    </h2>
                    <p className="mt-2 text-sm text-white/70">
                        Legal information for OptiQueue
                    </p>
                </div>

                <div className="prose prose-invert max-w-none">
                    <PrivacyPolicyContent />
                </div>
            </div>
        </GuestLayout>
    );
}
