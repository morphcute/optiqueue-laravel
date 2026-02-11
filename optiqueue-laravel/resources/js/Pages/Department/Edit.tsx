import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { Building2, Pencil, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

type Props = { id: string };

type Department = { id: number; name: string; status: string };

export default function DepartmentEdit({ id }: Props) {
    const [dept, setDept] = useState<Department | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const run = async () => {
            const res = await axios.get<Department>(`/api/departments/${id}`);
            setDept(res.data);
        };
        run().catch((e) => setError(e?.message ?? 'Failed to load'));
    }, [id]);

    const save = async () => {
        if (!dept) return;
        setSaving(true);
        setError(null);
        try {
            await axios.put(`/api/departments/${dept.id}`, {
                name: dept.name,
                status: dept.status,
            });
            router.visit('/department/departments');
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!dept) return;
        setSaving(true);
        setError(null);
        try {
            await axios.delete(`/api/departments/${dept.id}`);
            router.visit('/department/departments');
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Edit Department" />
            <div className="space-y-6">
                <div className="flex items-center justify-center">
                    <div className="text-center">
                        <div className="text-3xl font-semibold">
                            Edit Department
                        </div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Update department information
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mx-auto max-w-2xl rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {!dept ? (
                    <div className="mx-auto max-w-2xl rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
                        Loading…
                    </div>
                ) : (
                    <div className="mx-auto max-w-2xl">
                        <div className="mb-3 flex justify-end">
                            <Badge variant="secondary" className="gap-2">
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Mode
                            </Badge>
                        </div>

                        <Card className="border-border/60 bg-card/40 backdrop-blur">
                            <CardHeader className="flex flex-row items-start gap-3">
                                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                                    <Building2 className="h-5 w-5" />
                                </div>
                                <div>
                                    <CardTitle>Department Information</CardTitle>
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        Basic details for this department
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div>
                                    <div className="text-sm font-medium">
                                        Department Name{' '}
                                        <span className="text-destructive">*</span>
                                    </div>
                                    <Input
                                        value={dept.name}
                                        onChange={(e) =>
                                            setDept({
                                                ...dept,
                                                name: e.target.value,
                                            })
                                        }
                                        className="mt-2"
                                    />
                                    <div className="mt-2 text-xs text-muted-foreground">
                                        The unique name of this department
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <Button
                                        variant="destructive"
                                        onClick={remove}
                                        disabled={saving}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                        Delete Department
                                    </Button>

                                    <div className="flex items-center gap-3">
                                        <Button
                                            variant="secondary"
                                            onClick={() =>
                                                router.visit(
                                                    '/department/departments',
                                                )
                                            }
                                            disabled={saving}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            onClick={save}
                                            disabled={!dept.name.trim() || saving}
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
