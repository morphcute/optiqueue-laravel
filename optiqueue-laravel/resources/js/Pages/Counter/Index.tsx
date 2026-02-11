import Dropdown from '@/Components/Dropdown';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Table, TBody, THead } from '@/Components/ui/Table';
import Modal from '@/Components/Modal';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { ArrowRight, EllipsisVertical, Pencil, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type Counter = {
    id: number;
    name: string;
    status: string;
    assigned_service_id: number | null;
    assigned_service1_id: number | null;
    assigned_service2_id: number | null;
    assigned_service3_id: number | null;
    assigned_service4_id: number | null;
    assignedUserName?: string | null;
    mainService?: { id: number; name: string } | null;
    additionalServices?: { id: number; name: string }[];
};

export default function CountersIndex() {
    const [counters, setCounters] = useState<Counter[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [deleteCounter, setDeleteCounter] = useState<Counter | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const run = async () => {
            try {
                const res = await axios.get<{
                    status: string;
                    counters: Counter[];
                    total: number;
                }>('/api/counters');
                setCounters(res.data.counters ?? []);
            } catch (e: any) {
                setError(e?.message ?? 'Failed to load counters');
            }
        };
        run();
    }, []);

    const reload = async () => {
        const res = await axios.get<{
            status: string;
            counters: Counter[];
            total: number;
        }>('/api/counters');
        setCounters(res.data.counters ?? []);
    };

    const confirmDelete = async () => {
        if (!deleteCounter) return;
        setBusy(true);
        setError(null);
        try {
            await axios.delete(`/api/counters/${deleteCounter.id}`);
            setDeleteCounter(null);
            await reload();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setBusy(false);
        }
    };

    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();
        if (!s) return counters;
        return counters.filter((c) => {
            const services = [
                c.mainService?.name,
                ...(c.additionalServices ?? []).map((x) => x.name),
            ]
                .filter(Boolean)
                .join(' ');
            return [c.name, c.assignedUserName ?? '', services].some((v) =>
                (v ?? '').toLowerCase().includes(s),
            );
        });
    }, [counters, search]);

    return (
        <AuthenticatedLayout>
            <Head title="Counters" />
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                        <div className="text-2xl font-semibold">Counters</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Manage counters and their assigned services/users.
                        </div>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                        <div>{`(${counters.length} counters)`}</div>
                        <div>{`Showing ${filtered.length} of ${counters.length}`}</div>
                    </div>
                </div>

                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <Card>
                    <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <CardTitle>Counter List</CardTitle>
                        <div className="w-full md:w-[340px]">
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') setSearch('');
                                    }}
                                    placeholder="Search counters…"
                                    className="pl-9 pr-14"
                                />
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground">
                                    esc
                                </div>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-visible rounded-lg border border-border">
                            <Table>
                                <THead>
                                    <tr>
                                        <th className="px-4 py-3">Counter</th>
                                        <th className="px-4 py-3">Services</th>
                                        <th className="px-4 py-3">
                                            Assigned User
                                        </th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </THead>
                                <TBody>
                                    {filtered.map((c) => {
                                        const all = [
                                            ...(c.mainService
                                                ? [c.mainService]
                                                : []),
                                            ...(c.additionalServices ?? []),
                                        ];
                                        return (
                                            <tr key={c.id}>
                                                <td className="px-4 py-3 font-semibold">
                                                    {c.name}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="text-xs text-muted-foreground">
                                                        All Assigned Services (
                                                        {all.length})
                                                    </div>
                                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                                        {all.length === 0 ? (
                                                            <span className="text-sm text-muted-foreground">
                                                                —
                                                            </span>
                                                        ) : (
                                                            all.map((s, idx) => (
                                                                <div
                                                                    key={s.id}
                                                                    className="inline-flex items-center gap-2"
                                                                >
                                                                    <Badge variant="secondary">
                                                                        {s.name}
                                                                    </Badge>
                                                                    {idx <
                                                                        all.length -
                                                                            1 && (
                                                                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                                                                    )}
                                                                </div>
                                                            ))
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {c.assignedUserName ?? '—'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        variant={
                                                            c.status === 'Active'
                                                                ? 'success'
                                                                : 'secondary'
                                                        }
                                                    >
                                                        {c.status}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Dropdown>
                                                        <Dropdown.Trigger>
                                                            <button
                                                                type="button"
                                                                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted"
                                                            >
                                                                <EllipsisVertical className="h-4 w-4 text-foreground" />
                                                            </button>
                                                        </Dropdown.Trigger>
                                                        <Dropdown.Content
                                                            align="right"
                                                            contentClasses="bg-popover text-foreground border border-border py-1"
                                                        >
                                                            <a
                                                                href={`/counter/edit/${c.id}`}
                                                                className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                                                            >
                                                                <Pencil className="h-4 w-4" />
                                                                Edit Counter
                                                            </a>
                                                            <button
                                                                type="button"
                                                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-muted"
                                                                onClick={() =>
                                                                    setDeleteCounter(
                                                                        c,
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                                Delete
                                                            </button>
                                                        </Dropdown.Content>
                                                    </Dropdown>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {filtered.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                No counters.
                                            </td>
                                        </tr>
                                    )}
                                </TBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Modal
                show={!!deleteCounter}
                onClose={() => (busy ? null : setDeleteCounter(null))}
                maxWidth="lg"
            >
                <div className="border-b border-border px-6 py-4">
                    <div className="text-lg font-semibold">Delete counter</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        This action cannot be undone.
                    </div>
                </div>
                <div className="px-6 py-4 space-y-3">
                    <div className="text-sm text-muted-foreground">
                        Counter:{' '}
                        <span className="font-semibold text-foreground">
                            {deleteCounter?.name}
                        </span>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => setDeleteCounter(null)}
                            disabled={busy}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={confirmDelete}
                            disabled={busy}
                        >
                            Delete
                        </Button>
                    </div>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
