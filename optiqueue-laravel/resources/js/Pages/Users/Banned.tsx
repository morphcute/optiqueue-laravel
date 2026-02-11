import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import { Table, TBody, THead } from '@/Components/ui/Table';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';

type User = {
    id: number;
    name: string;
    email: string;
    is_suspended: boolean;
    suspended_until: string | null;
    suspension_reason: string | null;
};

export default function BannedUsers() {
    const [users, setUsers] = useState<User[]>([]);
    const [error, setError] = useState<string | null>(null);

    const formatUntil = (value?: string | null) => {
        if (!value) return '—';
        const d = new Date(value);
        if (!Number.isFinite(d.getTime())) return value;
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: 'numeric',
            minute: '2-digit',
        }).format(d);
    };

    const banned = useMemo(
        () => users.filter((u) => u.is_suspended),
        [users],
    );

    const load = async () => {
        const res = await axios.get<{ status: string; students: User[] }>(
            '/api/users',
        );
        setUsers(res.data.students ?? []);
    };

    useEffect(() => {
        load().catch((e) => setError(e?.message ?? 'Failed'));
    }, []);

    const lift = async (id: number) => {
        setError(null);
        try {
            await axios.post('/api/users/lift-ban', { id });
            await load();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <div className="text-xl font-semibold leading-tight">
                        Banned Users
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                        Manage currently suspended students. Lifting a ban resets
                        their no-show count.
                    </div>
                </div>
            }
        >
            <Head title="Banned Users" />
            <div className="mx-auto max-w-4xl space-y-4">
                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <Card className="border-destructive/30">
                    <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                        <div>
                            <CardTitle>Suspended accounts</CardTitle>
                            <div className="mt-1 text-xs text-muted-foreground">
                                Total banned: {banned.length}
                            </div>
                        </div>
                        <Badge variant={banned.length ? 'danger' : 'secondary'}>
                            {banned.length ? 'Active bans' : 'No active bans'}
                        </Badge>
                    </CardHeader>
                    <CardContent>
                        {banned.length === 0 ? (
                            <div className="rounded-lg border border-border bg-muted/30 p-10 text-center">
                                <div className="text-sm font-semibold">
                                    No Active Bans
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground">
                                    There are currently no suspended users.
                                </div>
                            </div>
                        ) : (
                            <div className="overflow-hidden rounded-lg border border-border">
                                <Table>
                                    <THead>
                                        <tr>
                                            <th className="px-4 py-3">
                                                Name
                                            </th>
                                            <th className="px-4 py-3">
                                                Until
                                            </th>
                                            <th className="px-4 py-3">
                                                Reason
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                Actions
                                            </th>
                                        </tr>
                                    </THead>
                                    <TBody>
                                        {banned.map((u) => (
                                            <tr key={u.id}>
                                                <td className="px-4 py-3 font-semibold">
                                                    {u.name}
                                                    <div className="text-xs text-muted-foreground">
                                                        {u.email}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {formatUntil(u.suspended_until)}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {u.suspension_reason ?? '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            lift(u.id)
                                                        }
                                                    >
                                                        Lift ban
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </TBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
