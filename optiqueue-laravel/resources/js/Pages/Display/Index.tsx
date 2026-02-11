import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link } from '@inertiajs/react';

export default function DisplayIndex() {
    return (
        <GuestLayout>
            <Head title="Display" />
            <div className="mx-auto max-w-3xl px-4 py-12">
                <div className="rounded-lg border bg-white p-8">
                    <div className="text-2xl font-semibold text-gray-900">
                        Display
                    </div>
                    <div className="mt-2 text-sm text-gray-600">
                        Open the live queue display screens.
                    </div>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link
                            href="/display/queue"
                            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
                        >
                            Queue Screen
                        </Link>
                        <Link
                            href="/public-queue"
                            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-200"
                        >
                            Public Queue (compact)
                        </Link>
                    </div>
                </div>
            </div>
        </GuestLayout>
    );
}

