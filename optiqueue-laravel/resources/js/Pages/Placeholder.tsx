import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';

type Props = {
    title: string;
    description?: string;
};

export default function Placeholder({ title, description }: Props) {
    const page = usePage<PageProps<Record<string, unknown>>>();
    const user = (page.props as any).auth?.user ?? null;

    const content = (
        <div className="py-12">
            <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
                    <div className="p-6 text-gray-900">
                        <div className="text-lg font-semibold">{title}</div>
                        <div className="mt-2 text-sm text-gray-600">
                            {description ?? 'This page is scaffolded for the OptiQueue Next.js → Laravel (Inertia) migration.'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    if (user) {
        return (
            <AuthenticatedLayout
                header={
                    <h2 className="text-xl font-semibold leading-tight text-gray-800">
                        {title}
                    </h2>
                }
            >
                <Head title={title} />
                {content}
            </AuthenticatedLayout>
        );
    }

    return (
        <GuestLayout>
            <Head title={title} />
            {content}
        </GuestLayout>
    );
}

