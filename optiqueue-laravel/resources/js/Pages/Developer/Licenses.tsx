import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useState } from 'react';

type License = {
    id: number;
    key: string;
    client_name: string;
    email: string | null;
    plan_type: string;
    is_active: boolean;
    activated_at: string;
    expires_at: string | null;
};

type Issued = {
    id: number;
    key: string;
    client_email: string | null;
    plan_type: string;
    days_valid: number;
    is_redeemed: boolean;
    created_at: string;
};

export default function DeveloperLicenses() {
    const [licenses, setLicenses] = useState<License[]>([]);
    const [issued, setIssued] = useState<Issued[]>([]);
    const [clientEmail, setClientEmail] = useState('');
    const [planType, setPlanType] = useState('TRIAL');
    const [daysValid, setDaysValid] = useState(30);
    const [error, setError] = useState<string | null>(null);

    const load = async () => {
        const res = await axios.get<{ status: string; licenses: License[]; issued: Issued[] }>(
            '/api/developer/licenses',
        );
        setLicenses(res.data.licenses ?? []);
        setIssued(res.data.issued ?? []);
    };

    useEffect(() => {
        load().catch((e) => setError(e?.message ?? 'Failed to load'));
    }, []);

    const generate = async () => {
        setError(null);
        try {
            await axios.post('/api/developer/licenses', {
                client_email: clientEmail || null,
                plan_type: planType,
                days_valid: daysValid,
            });
            setClientEmail('');
            await load();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Developer Licenses
                </h2>
            }
        >
            <Head title="Developer Licenses" />
            <div className="py-8">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8 space-y-6">
                    {error && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="rounded-lg border bg-white p-6 shadow-sm">
                        <div className="text-lg font-semibold text-gray-900">
                            Issue License Key
                        </div>
                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                                <div className="text-sm font-medium text-gray-700">
                                    Client Email (optional)
                                </div>
                                <input
                                    className="mt-2 w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    value={clientEmail}
                                    onChange={(e) => setClientEmail(e.target.value)}
                                />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-gray-700">
                                    Plan Type
                                </div>
                                <input
                                    className="mt-2 w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    value={planType}
                                    onChange={(e) => setPlanType(e.target.value)}
                                />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-gray-700">
                                    Days Valid
                                </div>
                                <input
                                    type="number"
                                    className="mt-2 w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    value={daysValid}
                                    onChange={(e) => setDaysValid(Number(e.target.value || 0))}
                                />
                            </div>
                            <div className="flex items-end sm:col-span-2">
                                <button
                                    className="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                                    onClick={generate}
                                >
                                    Generate
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
                        <div className="border-b px-6 py-4">
                            <div className="text-lg font-semibold text-gray-900">
                                Issued Keys
                            </div>
                        </div>
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Key</th>
                                    <th className="px-4 py-3">Plan</th>
                                    <th className="px-4 py-3">Redeemed</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {issued.map((k) => (
                                    <tr key={k.id}>
                                        <td className="px-4 py-3 font-mono text-xs text-gray-900">
                                            {k.key}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {k.plan_type} • {k.days_valid} days
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {k.is_redeemed ? 'Yes' : 'No'}
                                        </td>
                                    </tr>
                                ))}
                                {issued.length === 0 && (
                                    <tr>
                                        <td className="px-4 py-6 text-sm text-gray-600" colSpan={3}>
                                            No issued keys.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
                        <div className="border-b px-6 py-4">
                            <div className="text-lg font-semibold text-gray-900">
                                Activated Licenses
                            </div>
                        </div>
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Key</th>
                                    <th className="px-4 py-3">Client</th>
                                    <th className="px-4 py-3">Active</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {licenses.map((l) => (
                                    <tr key={l.id}>
                                        <td className="px-4 py-3 font-mono text-xs text-gray-900">
                                            {l.key}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {l.client_name} {l.email ? `• ${l.email}` : ''}
                                        </td>
                                        <td className="px-4 py-3 text-gray-700">
                                            {l.is_active ? 'Yes' : 'No'}
                                        </td>
                                    </tr>
                                ))}
                                {licenses.length === 0 && (
                                    <tr>
                                        <td className="px-4 py-6 text-sm text-gray-600" colSpan={3}>
                                            No activated licenses.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

