import { UserRow } from '@/Components/Users/types';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import Switch from '@/Components/ui/Switch';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';

type Props = { id: string };

export default function EditStudent({ id }: Props) {
    const [user, setUser] = useState<UserRow | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [newPassword, setNewPassword] = useState('');

    const toDateTimeLocalValue = (value?: string | null) => {
        if (!value) return '';
        const d = new Date(value);
        if (!Number.isFinite(d.getTime())) return '';
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    const toIsoOrNull = (value?: string | null) => {
        if (!value) return null;
        const d = new Date(value);
        if (!Number.isFinite(d.getTime())) return null;
        return d.toISOString();
    };

    useEffect(() => {
        const run = async () => {
            const res = await axios.get<{ status: string; user: UserRow }>(
                `/api/users/${id}`,
            );
            setUser(res.data.user);
        };
        run().catch((e) => setError(e?.message ?? 'Failed to load'));
    }, [id]);

    const canSave = useMemo(() => {
        if (!user) return false;
        return (
            user.name.trim() !== '' &&
            user.username.trim() !== '' &&
            user.email.trim() !== ''
        );
    }, [user]);

    const save = async () => {
        if (!user) return;
        setSaving(true);
        setError(null);
        try {
            const suspendedUntilIso = toIsoOrNull(user.suspended_until);
            await axios.put(`/api/users/student/${user.id}`, {
                name: user.name,
                username: user.username,
                email: user.email,
                student_id: user.student_id,
                birthday: user.birthday,
                status: user.status,
                is_suspended: user.is_suspended,
                suspended_until: suspendedUntilIso,
                suspension_reason: user.suspension_reason,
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
                        Edit Student
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                        Update student information and access
                    </div>
                </div>
            }
        >
            <Head title="Edit Student" />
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
                        <CardHeader>
                            <CardTitle>Edit Student</CardTitle>
                            <div className="mt-1 text-xs text-muted-foreground">
                                Student account details
                            </div>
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
                                        Student ID
                                    </div>
                                    <Input
                                        value={user.student_id ?? ''}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                student_id:
                                                    e.target.value || null,
                                            })
                                        }
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <div className="text-sm font-medium">
                                        Birthday
                                    </div>
                                    <Input
                                        type="date"
                                        value={user.birthday ?? ''}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                birthday:
                                                    e.target.value || null,
                                            })
                                        }
                                    />
                                </div>
                                <div className="rounded-lg border border-border bg-muted/30 p-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="text-sm font-semibold">
                                                Account Suspension
                                            </div>
                                            <div className="mt-1 text-xs text-muted-foreground">
                                                Manage suspension and access control
                                            </div>
                                        </div>
                                        <Switch
                                            checked={user.is_suspended}
                                            onCheckedChange={(v) =>
                                                setUser({
                                                    ...user,
                                                    is_suspended: v,
                                                })
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-lg border border-border bg-muted/30 p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-semibold">
                                            Suspension details
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            Optional ban settings
                                        </div>
                                    </div>
                                    <Badge
                                        variant={
                                            user.is_suspended
                                                ? 'warning'
                                                : 'success'
                                        }
                                    >
                                        {user.is_suspended
                                            ? 'Suspended'
                                            : 'Active'}
                                    </Badge>
                                </div>
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <div className="text-sm font-medium">
                                            Suspended until
                                        </div>
                                        <Input
                                            type="datetime-local"
                                            value={toDateTimeLocalValue(user.suspended_until)}
                                            onChange={(e) =>
                                                setUser({
                                                    ...user,
                                                    suspended_until:
                                                        e.target.value || null,
                                                })
                                            }
                                            disabled={!user.is_suspended}
                                        />
                                    </div>
                                    <div>
                                        <div className="text-sm font-medium">
                                            Reason
                                        </div>
                                        <Input
                                            value={user.suspension_reason ?? ''}
                                            onChange={(e) =>
                                                setUser({
                                                    ...user,
                                                    suspension_reason:
                                                        e.target.value || null,
                                                })
                                            }
                                            disabled={!user.is_suspended}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-lg border border-border bg-muted/30 p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-semibold">
                                            Status
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            Account access
                                        </div>
                                    </div>
                                    <Badge
                                        variant={
                                            user.status === 'Active'
                                                ? 'success'
                                                : 'secondary'
                                        }
                                    >
                                        {user.status}
                                    </Badge>
                                </div>
                                <div className="mt-3">
                                    <select
                                        className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                        value={user.status}
                                        onChange={(e) =>
                                            setUser({
                                                ...user,
                                                status: e.target.value,
                                            })
                                        }
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Inactive">
                                            Inactive
                                        </option>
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
                                    disabled={saving || !canSave}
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
