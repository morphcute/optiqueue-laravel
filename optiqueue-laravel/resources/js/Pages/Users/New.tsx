import { CounterRow, UserRow } from '@/Components/Users/types';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';

export default function UserNew() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'Staff' | 'Administrator'>('Staff');
    const [assignedCounterId, setAssignedCounterId] = useState<number | ''>('');
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [counters, setCounters] = useState<CounterRow[]>([]);
    const [assigned, setAssigned] = useState<Set<number>>(new Set());

    useEffect(() => {
        const run = async () => {
            const [cRes, uRes] = await Promise.all([
                axios.get<{ status: string; counters: CounterRow[] }>('/api/counters'),
                axios.get<{ status: string; staff: UserRow[] }>('/api/users'),
            ]);

            setCounters(
                (cRes.data.counters ?? []).filter((c) => c.status === 'Active'),
            );
            const set = new Set<number>();
            for (const u of uRes.data.staff ?? []) {
                if (u.assigned_counter_id) set.add(u.assigned_counter_id);
            }
            setAssigned(set);
        };

        run().catch((e) => setError(e?.message ?? 'Failed to load'));
    }, []);

    const availableCounters = useMemo(() => {
        return counters.filter((c) => !assigned.has(c.id));
    }, [counters, assigned]);

    const save = async () => {
        setSaving(true);
        setError(null);
        try {
            await axios.post('/api/users', {
                name,
                email,
                username: username || undefined,
                password,
                role,
                assigned_counter_id: assignedCounterId || null,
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
                        Add User
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                        Create a new user account with permissions
                    </div>
                </div>
            }
        >
            <Head title="New User" />
            <div className="mx-auto max-w-3xl space-y-4">
                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <Card className="max-w-2xl">
                    <CardHeader>
                        <CardTitle>User Information</CardTitle>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Personal details and login credentials
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <div className="text-sm font-medium">
                                    Full Name{' '}
                                    <span className="text-destructive">*</span>
                                </div>
                                <Input
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter full name"
                                />
                            </div>
                            <div>
                                <div className="text-sm font-medium">
                                    Email <span className="text-destructive">*</span>
                                </div>
                                <Input
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="user@example.com"
                                />
                            </div>
                        </div>

                        <div>
                            <div className="text-sm font-medium">
                                Username <span className="text-destructive">*</span>
                            </div>
                            <Input
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter username"
                            />
                        </div>

                        <div>
                            <div className="text-sm font-medium">
                                Password <span className="text-destructive">*</span>
                            </div>
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Create a secure password"
                            />
                            <div className="mt-1 text-xs text-muted-foreground">
                                Minimum 8 characters recommended
                            </div>
                        </div>

                        <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm font-semibold">
                                        Role & Assignment
                                    </div>
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        Access level and counter assignment
                                    </div>
                                </div>
                                <Badge variant="secondary">{role}</Badge>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <div className="text-sm font-medium">
                                        Role
                                    </div>
                                    <select
                                        className="mt-2 h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                        value={role}
                                        onChange={(e) =>
                                            setRole(e.target.value as any)
                                        }
                                    >
                                        <option value="Staff">Staff</option>
                                        <option value="Administrator">
                                            Administrator
                                        </option>
                                    </select>
                                </div>
                                <div>
                                    <div className="text-sm font-medium">
                                        Assigned Counter
                                    </div>
                                    <select
                                        className="mt-2 h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                        value={assignedCounterId}
                                        onChange={(e) =>
                                            setAssignedCounterId(
                                                e.target.value
                                                    ? Number(e.target.value)
                                                    : '',
                                            )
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

                            {role === 'Staff' && !assignedCounterId && (
                                <div className="text-xs text-amber-400">
                                    Staff accounts must be assigned to a counter.
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button
                                variant="secondary"
                                onClick={() => router.visit('/users/user')}
                                disabled={saving}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={save}
                                disabled={
                                    saving ||
                                    !name.trim() ||
                                    !email.trim() ||
                                    !username.trim() ||
                                    password.length < 6 ||
                                    (role === 'Staff' && !assignedCounterId)
                                }
                            >
                                {saving ? 'Saving…' : 'Add User'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
