import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { Building2, Plus } from 'lucide-react';
import { useState } from 'react';

export default function DepartmentNew() {
    const [name, setName] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const save = async () => {
        setSaving(true);
        setError(null);
        try {
            await axios.post('/api/departments', { name });
            router.visit('/department/departments');
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="New Department" />
            <div className="space-y-6">
                <div className="flex items-center justify-center">
                    <div className="text-center">
                        <div className="text-3xl font-semibold">
                            Add Department
                        </div>
                        <div className="mt-1 text-sm text-muted-foreground">
                            Create a new department for your organization
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mx-auto max-w-2xl rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <div className="mx-auto max-w-2xl">
                    <div className="mb-3 flex justify-end">
                        <Badge variant="secondary" className="gap-2">
                            <Building2 className="h-3.5 w-3.5" />
                            New Department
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
                                    Basic details for the new department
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
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter department name (e.g. Finance)"
                                    className="mt-2"
                                />
                                <div className="mt-2 text-xs text-muted-foreground">
                                    A unique name for this department
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3">
                                <Button
                                    variant="secondary"
                                    onClick={() =>
                                        router.visit('/department/departments')
                                    }
                                    disabled={saving}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={save}
                                    disabled={!name.trim() || saving}
                                >
                                    <Plus className="h-4 w-4" />
                                    {saving ? 'Saving…' : 'Add Department'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
