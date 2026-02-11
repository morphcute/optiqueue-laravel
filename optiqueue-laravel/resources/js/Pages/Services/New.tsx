import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { Building2, Plus, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';

type Department = { id: number; name: string };

export default function ServiceNew() {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [departmentId, setDepartmentId] = useState<number | ''>('');
    const [serviceName, setServiceName] = useState('');
    const [prefix, setPrefix] = useState('A');
    const [defaultNumber, setDefaultNumber] = useState<number>(1000);
    const [instructions, setInstructions] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const run = async () => {
            const res = await axios.get<{ departments: Department[] }>(
                '/api/departments',
            );
            setDepartments(res.data.departments ?? []);
        };
        run().catch(() => {});
    }, []);

    const save = async () => {
        setSaving(true);
        setError(null);
        try {
            await axios.post('/api/services', {
                departmentId,
                serviceName,
                prefix,
                defaultNumber,
                instructions: instructions || null,
            });
            router.visit('/services/service');
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="New Service" />
            <div className="space-y-6">
                <div className="flex items-center justify-center">
                    <div className="text-center">
                        <div className="text-3xl font-semibold">Add Service</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Create a new service for queue management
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
                            <Wrench className="h-3.5 w-3.5" />
                            New Service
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
                                        value={departmentId}
                                        onChange={(e) =>
                                            setDepartmentId(
                                                e.target.value
                                                    ? Number(e.target.value)
                                                    : '',
                                            )
                                        }
                                    >
                                        <option value="">
                                            -- Select Department --
                                        </option>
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
                                        value={serviceName}
                                        onChange={(e) =>
                                            setServiceName(e.target.value)
                                        }
                                        placeholder="Enter service name"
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
                                        value={prefix}
                                        onChange={(e) => setPrefix(e.target.value)}
                                        placeholder="E.G. A"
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
                                        value={defaultNumber}
                                        onChange={(e) =>
                                            setDefaultNumber(
                                                Number(e.target.value || 0),
                                            )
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
                                    value={instructions}
                                    onChange={(e) =>
                                        setInstructions(e.target.value)
                                    }
                                    placeholder="Enter special instructions or notes for this service..."
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3">
                                <Button
                                    variant="secondary"
                                    onClick={() => router.visit('/services/service')}
                                    disabled={saving}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={save}
                                    disabled={
                                        saving ||
                                        !departmentId ||
                                        !serviceName.trim()
                                    }
                                >
                                    <Plus className="h-4 w-4" />
                                    {saving ? 'Saving…' : 'Add Service'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
