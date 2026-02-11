import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { Minus, Monitor, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';

type Service = { ServiceID: number; Name: string };

export default function CounterNew() {
    const [name, setName] = useState('');
    const [services, setServices] = useState<Service[]>([]);
    const [mainServiceId, setMainServiceId] = useState<number | ''>('');
    const [additional, setAdditional] = useState<Array<number | ''>>([]);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const run = async () => {
            const res = await axios.get<Service[]>('/api/services', {
                params: { activeOnly: 'true' },
            });
            setServices(res.data ?? []);
        };
        run().catch(() => {});
    }, []);

    const payloadAssignedIds = () => {
        const extra = additional
            .map((v) => (v ? Number(v) : 0))
            .filter((v) => v > 0)
            .slice(0, 4);
        while (extra.length < 4) extra.push(0);
        return extra.map((v) => (v > 0 ? v : null));
    };

    const save = async () => {
        setSaving(true);
        setError(null);
        try {
            const [s1, s2, s3, s4] = payloadAssignedIds();
            await axios.post('/api/counters', {
                name,
                status: 'Active',
                assigned_service_id: mainServiceId || null,
                assigned_service1_id: s1,
                assigned_service2_id: s2,
                assigned_service3_id: s3,
                assigned_service4_id: s4,
            });
            router.visit('/counter/counters');
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="New Counter" />
            <div className="space-y-6">
                <div className="flex items-center justify-center">
                    <div className="text-center">
                        <div className="text-3xl font-semibold">Add Counter</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Create a new service counter with assigned services
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mx-auto max-w-3xl rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <div className="mx-auto max-w-3xl">
                    <div className="mb-3 flex justify-end">
                        <Badge variant="secondary" className="gap-2">
                            <Monitor className="h-3.5 w-3.5" />
                            New Counter
                        </Badge>
                    </div>

                    <Card className="border-border/60 bg-card/40 backdrop-blur">
                        <CardHeader className="flex flex-row items-start gap-3">
                            <div className="rounded-lg bg-primary/10 p-2 text-primary">
                                <Monitor className="h-5 w-5" />
                            </div>
                            <div>
                                <CardTitle>Counter Information</CardTitle>
                                <div className="mt-1 text-xs text-muted-foreground">
                                    Basic details and primary service assignment
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <div className="text-sm font-medium">
                                        Counter Name{' '}
                                        <span className="text-destructive">*</span>
                                    </div>
                                    <Input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="e.g. Counter 01"
                                        className="mt-2"
                                    />
                                </div>
                                <div>
                                    <div className="text-sm font-medium">
                                        Main Service{' '}
                                        <span className="text-destructive">*</span>
                                    </div>
                                    <select
                                        className="mt-2 h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                        value={mainServiceId}
                                        onChange={(e) =>
                                            setMainServiceId(
                                                e.target.value
                                                    ? Number(e.target.value)
                                                    : '',
                                            )
                                        }
                                    >
                                        <option value="">
                                            Select Main Service
                                        </option>
                                        {services.map((s) => (
                                            <option
                                                key={s.ServiceID}
                                                value={s.ServiceID}
                                            >
                                                {s.Name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="rounded-lg border border-border bg-muted/30 p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-semibold">
                                            Additional Services
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            Optional services handled by this counter (Max 4)
                                        </div>
                                    </div>
                                    <Badge variant="secondary">
                                        {additional.filter(Boolean).length}
                                    </Badge>
                                </div>

                                <div className="mt-3 space-y-3">
                                    {additional.map((value, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center gap-2"
                                        >
                                            <select
                                                className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                                value={value}
                                                onChange={(e) => {
                                                    const v = e.target.value
                                                        ? Number(e.target.value)
                                                        : '';
                                                    setAdditional((prev) =>
                                                        prev.map((p, i) =>
                                                            i === idx ? v : p,
                                                        ),
                                                    );
                                                }}
                                            >
                                                <option value="">
                                                    Select service
                                                </option>
                                                {services.map((s) => (
                                                    <option
                                                        key={s.ServiceID}
                                                        value={s.ServiceID}
                                                    >
                                                        {s.Name}
                                                    </option>
                                                ))}
                                            </select>
                                            <Button
                                                variant="destructive"
                                                size="sm"
                                                onClick={() =>
                                                    setAdditional((prev) =>
                                                        prev.filter(
                                                            (_, i) => i !== idx,
                                                        ),
                                                    )
                                                }
                                                disabled={saving}
                                            >
                                                <Minus className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            setAdditional((prev) =>
                                                prev.length >= 4
                                                    ? prev
                                                    : [...prev, ''],
                                            )
                                        }
                                        disabled={saving || additional.length >= 4}
                                    >
                                        <Plus className="h-4 w-4" />
                                        Add Another Service
                                    </Button>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3">
                                <Button
                                    variant="secondary"
                                    onClick={() =>
                                        router.visit('/counter/counters')
                                    }
                                    disabled={saving}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={save}
                                    disabled={
                                        saving ||
                                        !name.trim() ||
                                        !mainServiceId
                                    }
                                >
                                    {saving ? 'Saving…' : 'Create Counter'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
