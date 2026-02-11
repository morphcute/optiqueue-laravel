import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Table, TBody, THead } from '@/Components/ui/Table';
import Dropdown from '@/Components/Dropdown';
import Modal from '@/Components/Modal';
import axios from 'axios';
import { EllipsisVertical, Pencil, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { UserRow } from './types';

export default function StaffUserTable({
    users,
    onChanged,
}: {
    users: UserRow[];
    onChanged: () => Promise<void>;
}) {
    const [search, setSearch] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const [deleteUser, setDeleteUser] = useState<UserRow | null>(null);
    const [adminPassword, setAdminPassword] = useState('');

    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();
        if (!s) return users;
        return users.filter((u) =>
            [u.name, u.username, u.email].some((v) =>
                (v ?? '').toLowerCase().includes(s),
            ),
        );
    }, [users, search]);

    const remove = async () => {
        if (!deleteUser) return;
        setBusy(true);
        setError(null);
        try {
            await axios.delete(`/api/users/${deleteUser.id}`, {
                data: { adminPassword },
            });
            setDeleteUser(null);
            setAdminPassword('');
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
                        <CardTitle>Staff list</CardTitle>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Administrators & staff accounts
                        </div>
                    </div>
                    <div className="w-full md:w-[320px]">
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search users…"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    {error && (
                        <div className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                            {error}
                        </div>
                    )}
                    <div className="overflow-visible rounded-lg border border-border">
                        <Table>
                            <THead>
                                <tr>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3">Role</th>
                                    <th className="px-4 py-3">Assigned Counter</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">
                                        Actions
                                    </th>
                                </tr>
                            </THead>
                            <TBody>
                                {filtered.map((u) => (
                                    <tr key={u.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold">
                                                {u.name}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {u.username}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {u.email}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                variant={
                                                    u.role === 'Administrator'
                                                        ? 'warning'
                                                        : 'default'
                                                }
                                            >
                                                {u.role}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                            {u.assigned_counter_name ? (
                                                <Badge variant="success">
                                                    {u.assigned_counter_name}
                                                </Badge>
                                            ) : (
                                                <span className="text-sm text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                variant={
                                                    u.status === 'Active'
                                                        ? 'success'
                                                        : 'secondary'
                                                }
                                            >
                                                {u.status}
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
                                                        href={`/users/edit/${u.id}`}
                                                        className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                        Edit
                                                    </a>
                                                    <button
                                                        type="button"
                                                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-muted"
                                                        onClick={() => {
                                                            setDeleteUser(u);
                                                            setAdminPassword('');
                                                        }}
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
                                            colSpan={6}
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                        >
                                            No users found.
                                        </td>
                                    </tr>
                                )}
                            </TBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Modal
                show={!!deleteUser}
                onClose={() => (busy ? null : setDeleteUser(null))}
                maxWidth="lg"
            >
                <div className="border-b border-border px-6 py-4">
                    <div className="text-lg font-semibold">Delete user</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        Enter any Administrator password to confirm.
                    </div>
                </div>
                <div className="px-6 py-4 space-y-3">
                    <div className="text-sm text-muted-foreground">
                        {deleteUser?.name} ({deleteUser?.email})
                    </div>
                    <Input
                        type="password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Administrator password"
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => setDeleteUser(null)}
                            disabled={busy}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={remove}
                            disabled={busy || !adminPassword.trim()}
                        >
                            Delete
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
