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
import { EllipsisVertical, Pencil, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type Row = {
    ServiceID: number;
    Name: string;
    departmentId: number;
    departmentName: string;
    Prefix: string;
    status: string;
    DefaultNumber: number;
    created?: string | null;
};

export default function ServicesIndex() {
    const [rows, setRows] = useState<Row[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [lastUpdated, setLastUpdated] = useState<string | null>(null);
    const [deleteSvc, setDeleteSvc] = useState<Row | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const run = async () => {
            try {
                const res = await axios.get<{
                    status: string;
                    services: Row[];
                    total: number;
                    lastUpdated: string | null;
                }>('/api/services');
                setRows(res.data.services ?? []);
                setLastUpdated(res.data.lastUpdated ?? null);
            } catch (e: any) {
                setError(e?.message ?? 'Failed to load');
            }
        };
        run();
    }, []);

    const reload = async () => {
        const res = await axios.get<{
            status: string;
            services: Row[];
            total: number;
            lastUpdated: string | null;
        }>('/api/services');
        setRows(res.data.services ?? []);
        setLastUpdated(res.data.lastUpdated ?? null);
    };

    const confirmDelete = async () => {
        if (!deleteSvc) return;
        setBusy(true);
        setError(null);
        try {
            await axios.delete(`/api/services/${deleteSvc.ServiceID}`);
            setDeleteSvc(null);
            await reload();
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed');
        } finally {
            setBusy(false);
        }
    };

    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();
        if (!s) return rows;
        return rows.filter((r) =>
            [r.Name, r.departmentName, r.Prefix].some((v) =>
                (v ?? '').toLowerCase().includes(s),
            ),
        );
    }, [rows, search]);

    return (
        <AuthenticatedLayout>
            <Head title="Services" />
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                        <div className="text-2xl font-semibold">Services</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Manage services offered by each department.
                        </div>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                        <div>
                            {lastUpdated
                                ? `Last update: ${lastUpdated} (${rows.length} services)`
                                : `(${rows.length} services)`}
                        </div>
                        <div>{`Showing ${filtered.length} of ${rows.length}`}</div>
                    </div>
                </div>

                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <Card>
                    <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <CardTitle>Service List</CardTitle>
                        <div className="w-full md:w-[340px]">
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') setSearch('');
                                    }}
                                    placeholder="Search services…"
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
                                        <th className="px-4 py-3">Service</th>
                                        <th className="px-4 py-3">
                                            Department
                                        </th>
                                        <th className="px-4 py-3">Prefix</th>
                                        <th className="px-4 py-3">Default #</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Created</th>
                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </THead>
                                <TBody>
                                    {filtered.map((r) => (
                                        <tr key={r.ServiceID}>
                                            <td className="px-4 py-3 font-semibold">
                                                {r.Name}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant="secondary">
                                                    {r.departmentName}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge>{r.Prefix}</Badge>
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {r.DefaultNumber}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={
                                                        r.status === 'Active'
                                                            ? 'success'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {r.status}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {r.created ?? '—'}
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
                                                            href={`/services/edit/${r.ServiceID}`}
                                                            className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                            Edit
                                                        </a>
                                                        <button
                                                            type="button"
                                                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-muted"
                                                            onClick={() =>
                                                                setDeleteSvc(r)
                                                            }
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                            Delete
                                                        </button>
                                                    </Dropdown.Content>
                                                </Dropdown>
                                            </td>
                                        </tr>
                                    ))}
                                    {filtered.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                No services.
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
                show={!!deleteSvc}
                onClose={() => (busy ? null : setDeleteSvc(null))}
                maxWidth="lg"
            >
                <div className="border-b border-border px-6 py-4">
                    <div className="text-lg font-semibold">Delete service</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        This action cannot be undone.
                    </div>
                </div>
                <div className="px-6 py-4 space-y-3">
                    <div className="text-sm text-muted-foreground">
                        Service:{' '}
                        <span className="font-semibold text-foreground">
                            {deleteSvc?.Name}
                        </span>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => setDeleteSvc(null)}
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
