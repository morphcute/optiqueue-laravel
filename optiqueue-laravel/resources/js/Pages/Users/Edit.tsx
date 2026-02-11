import { CounterRow, UserRow } from '@/Components/Users/types';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';

type Props = { id: string };

export default function UserEdit({ id }: Props) {
    const [user, setUser] = useState<UserRow | null>(null);
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [counters, setCounters] = useState<CounterRow[]>([]);

    useEffect(() => {
        const run = async () => {
            const [uRes, cRes] = await Promise.all([
                axios.get<{ status: string; user: UserRow }>(`/api/users/${id}`),
                axios.get<{ status: string; counters: CounterRow[] }>(`/api/counters`),
            ]);
            setUser(uRes.data.user);
            setCounters((cRes.data.counters ?? []).filter((c) => c.status === 'Active'));
        };
        run().catch((e) => setError(e?.message ?? 'Failed to load'));
    }, [id]);

    const availableCounters = useMemo(() => {
        const current = user?.assigned_counter_id ?? null;
        return counters.filter((c) => c.id === current || !c.assignedUserId);
    }, [counters, user?.assigned_counter_id]);

    const save = async () => {
        if (!user) return;
        setSaving(true);
        setError(null);
        try {
            await axios.put(`/api/users/${user.id}`, {
                name: user.name,
                username: user.username,
                email: user.email,
                role: user.role,
                status: user.status,
                assigned_counter_id: user.assigned_counter_id,
                oldPassword: oldPassword || undefined,
                newPassword: newPassword || undefined,
            });
            router.visit('/users/user');
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <div className="text-xl font-semibold leading-tight">
                        Edit User
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                        Update user information and permissions
                    </div>
                </div>
            }
        >
            <Head title="Edit User" />
            <div className="mx-auto max-w-3xl space-y-4">
                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {!user ? (
                    <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
                        Loading…
                    </div>
                ) : (
                    <Card className="max-w-2xl">
                        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                            <div>
                                <CardTitle>Edit User</CardTitle>
                                <div className="mt-1 text-xs text-muted-foreground">
                                    Update user information and permissions
                                </div>
                            </div>
                            <Badge
                                variant={
                                    user.role === 'Administrator'
                                        ? 'warning'
                                        : 'secondary'
                                }
                            >
                                {user.role}
                            </Badge>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <div className="text-sm font-medium">
                                        Name
                                    </div>
                                    <Input
                                        value={user.name}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                name: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                                <div>
                                    <div className="text-sm font-medium">
                                        Username
                                    </div>
                                    <Input
                                        value={user.username}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                username: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <div className="text-sm font-medium">
                                        Email
                                    </div>
                                    <Input
                                        value={user.email}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                email: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                                <div>
                                    <div className="text-sm font-medium">
                                        Role
                                    </div>
                                    <select
                                        className="mt-2 h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                        value={user.role}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                role: e.target.value,
                                            })
                                        }
                                    >
                                        <option value="Staff">Staff</option>
                                        <option value="Administrator">
                                            Administrator
                                        </option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <div className="text-sm font-medium">
                                        Assigned Counter
                                    </div>
                                    <select
                                        className="mt-2 h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                        value={user.assigned_counter_id ?? ''}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                assigned_counter_id: e.target
                                                    .value
                                                    ? Number(e.target.value)
                                                    : null,
                                            })
                                        }
                                    >
                                        <option value="">
                                            -- No Counter Assigned --
                                        </option>
                                        {availableCounters.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                                <div className="text-sm font-semibold">
                                    Security & Password
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <div className="text-sm font-medium">
                                            Current Password
                                        </div>
                                        <Input
                                            type="password"
                                            value={oldPassword}
                                            onChange={(e) =>
                                                setOldPassword(e.target.value)
                                            }
                                            placeholder="Enter current password"
                                        />
                                    </div>
                                    <div>
                                        <div className="text-sm font-medium">
                                            New Password
                                        </div>
                                        <Input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) =>
                                                setNewPassword(e.target.value)
                                            }
                                            placeholder="Leave blank to keep"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2">
                                <Button
                                    variant="secondary"
                                    onClick={() =>
                                        router.visit('/users/user')
                                    }
                                    disabled={saving}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={save}
                                    disabled={
                                        saving ||
                                        !user.name.trim() ||
                                        !user.email.trim() ||
                                        !user.username.trim() ||
                                        (user.role === 'Staff' &&
                                            !user.assigned_counter_id)
                                    }
                                >
                                    {saving ? 'Saving…' : 'Save Changes'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
