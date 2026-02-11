import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Table, TBody, THead } from '@/Components/ui/Table';
import { formatManilaDateTime } from '@/lib/time';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type LogRow = {
    id: number;
    action: string;
    details: string | null;
    ip_address: string | null;
    created_at: string | null;
    user: { id: number; name: string; email: string; role: string | null } | null;
};

export default function AdminLogs() {
    const [logs, setLogs] = useState<LogRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');

    useEffect(() => {
        const run = async () => {
            try {
                const res = await axios.get<{ status: string; logs: LogRow[] }>(
                    '/api/admin/logs',
                );
                setLogs(res.data.logs ?? []);
            } catch (e: any) {
                setError(e?.message ?? 'Failed to load logs');
            }
        };
        run();
    }, []);

    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();
        if (!s) return logs;
        return logs.filter((l) => {
            const user = l.user
                ? `${l.user.name} ${l.user.email} ${l.user.role ?? ''}`
                : '';
            return [
                l.action,
                l.details ?? '',
                l.ip_address ?? '',
                user,
            ].some((v) => (v ?? '').toLowerCase().includes(s));
        });
    }, [logs, search]);

    const actionVariant = (action: string) => {
        const a = (action ?? '').toUpperCase();
        if (a === 'LOGIN') return 'success';
        if (a === 'LOGOUT') return 'secondary';
        if (a.startsWith('DELETE_')) return 'danger';
        if (a.startsWith('UPDATE_')) return 'warning';
        return 'default';
    };

    return (
        <AuthenticatedLayout>
            <Head title="Logs" />
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                        <div className="text-2xl font-semibold">
                            Log History
                        </div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Monitor user actions and system events.
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <Card>
                    <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <CardTitle>Logs</CardTitle>
                        <div className="w-full md:w-[340px]">
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') setSearch('');
                                    }}
                                    placeholder="Search logs…"
                                    className="pl-9 pr-14"
                                />
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground">
                                    esc
                                </div>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-hidden rounded-lg border border-border">
                            <Table>
                                <THead>
                                    <tr>
                                        <th className="px-4 py-3">
                                            Timestamp
                                        </th>
                                        <th className="px-4 py-3">User</th>
                                        <th className="px-4 py-3">Action</th>
                                        <th className="px-4 py-3">Details</th>
                                        <th className="px-4 py-3">
                                            IP Address
                                        </th>
                                    </tr>
                                </THead>
                                <TBody>
                                    {filtered.map((l) => (
                                        <tr key={l.id}>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {l.created_at
                                                    ? formatManilaDateTime(
                                                          new Date(l.created_at),
                                                      )
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {l.user ? (
                                                    <div>
                                                        <div className="font-semibold">
                                                            {l.user.name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {l.user.email}
                                                            {l.user.role
                                                                ? ` · ${l.user.role}`
                                                                : ''}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={actionVariant(
                                                        l.action,
                                                    ) as any}
                                                >
                                                    {l.action}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {l.details ?? '—'}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {l.ip_address ?? '—'}
                                            </td>
                                        </tr>
                                    ))}
                                    {filtered.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                No logs.
                                            </td>
                                        </tr>
                                    )}
                                </TBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
