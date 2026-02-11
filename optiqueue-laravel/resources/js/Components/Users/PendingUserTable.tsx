import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Table, TBody, THead } from '@/Components/ui/Table';
import Modal from '@/Components/Modal';
import axios from 'axios';
import { useMemo, useState } from 'react';
import { PendingUser } from './types';

export default function PendingUserTable({
    pending,
    onChanged,
}: {
    pending: PendingUser[];
    onChanged: () => Promise<void>;
}) {
    const [search, setSearch] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [rejecting, setRejecting] = useState<PendingUser | null>(null);
    const [rejectReason, setRejectReason] = useState('');

    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();
        if (!s) return pending;
        return pending.filter((p) =>
            [p.name, p.email, p.username].some((v) =>
                (v ?? '').toLowerCase().includes(s),
            ),
        );
    }, [pending, search]);

    const approve = async (id: number) => {
        setError(null);
        setBusy(true);
        try {
            await axios.post('/api/users/approve', { id });
            await onChanged();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setBusy(false);
        }
    };

    const startReject = (p: PendingUser) => {
        setRejecting(p);
        setRejectReason('');
        setError(null);
    };

    const reject = async () => {
        if (!rejecting) return;
        setError(null);
        setBusy(true);
        try {
            await axios.post('/api/users/reject', {
                id: rejecting.id,
                reason: rejectReason,
            });
            setRejecting(null);
            await onChanged();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Card>
                <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <CardTitle>Pending Approvals</CardTitle>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Review student registrations before they can access the
                            system.
                        </div>
                    </div>
                    <div className="w-full md:w-[320px]">
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search pending users…"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    {error && (
                        <div className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                            {error}
                        </div>
                    )}
                    <div className="overflow-hidden rounded-lg border border-border">
                        <Table>
                            <THead>
                                <tr>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3">Username</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">
                                        Actions
                                    </th>
                                </tr>
                            </THead>
                            <TBody>
                                {filtered.map((p) => (
                                    <tr key={p.id}>
                                        <td className="px-4 py-3 font-medium">
                                            {p.name}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {p.email}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {p.username}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge variant="warning">
                                                Pending
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        approve(p.id)
                                                    }
                                                >
                                                    Approve
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        startReject(p)
                                                    }
                                                >
                                                    Reject
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            colSpan={5}
                                        >
                                            No pending users.
                                        </td>
                                    </tr>
                                )}
                            </TBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Modal
                show={!!rejecting}
                onClose={() => (busy ? null : setRejecting(null))}
                maxWidth="lg"
            >
                <div className="border-b border-border px-6 py-4">
                    <div className="text-lg font-semibold">Reject user</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        Provide a reason. The student will see this on email.
                    </div>
                </div>
                <div className="px-6 py-4 space-y-3">
                    <div className="text-sm text-muted-foreground">
                        {rejecting?.name} ({rejecting?.email})
                    </div>
                    <Input
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Reason"
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => setRejecting(null)}
                            disabled={busy}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={reject}
                            disabled={busy || !rejectReason.trim()}
                        >
                            Reject
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}

