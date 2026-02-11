import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { Pencil, Save, Trash2, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';

type Props = { id: string };

type Department = { id: number; name: string };

type Service = {
    id: number;
    department_id: number;
    name: string;
    prefix: string;
    status: string;
    default_number: number;
    instructions: string | null;
};

export default function ServiceEdit({ id }: Props) {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [service, setService] = useState<Service | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const run = async () => {
            const [deptRes, svcRes] = await Promise.all([
                axios.get<{ departments: Department[] }>('/api/departments'),
                axios.get<{ status: string; service: Service }>(`/api/services/${id}`),
            ]);
            setDepartments(deptRes.data.departments ?? []);
            setService(svcRes.data.service);
        };
        run().catch((e) => setError(e?.message ?? 'Failed to load'));
    }, [id]);

    const save = async () => {
        if (!service) return;
        setSaving(true);
        setError(null);
        try {
            await axios.put(`/api/services/${service.id}`, service);
            router.visit('/services/service');
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!service) return;
        setSaving(true);
        setError(null);
        try {
            await axios.delete(`/api/services/${service.id}`);
            router.visit('/services/service');
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Edit Service" />
            <div className="space-y-6">
                <div className="flex items-center justify-center">
                    <div className="text-center">
                        <div className="text-3xl font-semibold">Edit Service</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Update service information and settings
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mx-auto max-w-3xl rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {!service ? (
                    <div className="mx-auto max-w-3xl rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
                        Loading…
                    </div>
                ) : (
                    <div className="mx-auto max-w-3xl">
                        <div className="mb-3 flex justify-end">
                            <Badge variant="secondary" className="gap-2">
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Mode
                            </Badge>
                        </div>

                        <Card className="border-border/60 bg-card/40 backdrop-blur">
                            <CardHeader className="flex flex-row items-start gap-3">
                                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                                    <Wrench className="h-5 w-5" />
                                </div>
                                <div>
                                    <CardTitle>Service Information</CardTitle>
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        Basic details and configuration
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-5">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <div className="text-sm font-medium">
                                            Department{' '}
                                            <span className="text-destructive">*</span>
                                        </div>
                                        <select
                                            className="mt-2 h-9 w-full rounded-md border border-border bg-background px-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-primary/20"
                                            value={service.department_id}
                                            onChange={(e) =>
                                                setService({
                                                    ...service,
                                                    department_id: Number(
                                                        e.target.value,
                                                    ),
                                                })
                                            }
                                        >
                                            {departments.map((d) => (
                                                <option key={d.id} value={d.id}>
                                                    {d.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <div className="text-sm font-medium">
                                            Service Name{' '}
                                            <span className="text-destructive">*</span>
                                        </div>
                                        <Input
                                            value={service.name}
                                            onChange={(e) =>
                                                setService({
                                                    ...service,
                                                    name: e.target.value,
                                                })
                                            }
                                            className="mt-2"
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <div className="text-sm font-medium">
                                            Queue Prefix{' '}
                                            <span className="text-destructive">*</span>
                                        </div>
                                        <Input
                                            value={service.prefix}
                                            onChange={(e) =>
                                                setService({
                                                    ...service,
                                                    prefix: e.target.value,
                                                })
                                            }
                                            className="mt-2"
                                        />
                                        <div className="mt-2 text-xs text-muted-foreground">
                                            Prefix for queue tickets (e.g. A-100)
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm font-medium">
                                            Starting Number
                                        </div>
                                        <Input
                                            type="number"
                                            value={service.default_number}
                                            onChange={(e) =>
                                                setService({
                                                    ...service,
                                                    default_number: Number(
                                                        e.target.value || 0,
                                                    ),
                                                })
                                            }
                                            className="mt-2"
                                        />
                                        <div className="mt-2 text-xs text-muted-foreground">
                                            First ticket number (e.g. 1000)
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <div className="text-sm font-medium">
                                        Instructions
                                    </div>
                                    <textarea
                                        className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm shadow-sm outline-none transition placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20"
                                        rows={4}
                                        value={service.instructions ?? ''}
                                        onChange={(e) =>
                                            setService({
                                                ...service,
                                                instructions: e.target.value,
                                            })
                                        }
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <Button
                                        variant="destructive"
                                        onClick={remove}
                                        disabled={saving}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                        Delete Service
                                    </Button>

                                    <div className="flex items-center gap-3">
                                        <Button
                                            variant="secondary"
                                            onClick={() =>
                                                router.visit('/services/service')
                                            }
                                            disabled={saving}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            onClick={save}
                                            disabled={
                                                saving || !service.name.trim()
                                            }
                                        >
                                            <Save className="h-4 w-4" />
                                            {saving
                                                ? 'Saving…'
                                                : 'Save Changes'}
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
