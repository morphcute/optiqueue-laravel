import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link } from '@inertiajs/react';

export default function Unauthorized() {
    return (
        <GuestLayout>
            <Head title="Unauthorized" />
            <div className="mx-auto max-w-2xl px-4 py-12">
                <div className="rounded-lg border bg-white p-8">
                    <div className="text-2xl font-semibold text-gray-900">
                        Access denied
                    </div>
                    <div className="mt-2 text-sm text-gray-600">
                        Your account does not have permission to view this page.
                    </div>
                    <div className="mt-6">
                        <Link
                            href="/"
                            className="inline-flex items-center rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
                        >
                            Go back
                        </Link>
                    </div>
                </div>
            </div>
        </GuestLayout>
    );
}

