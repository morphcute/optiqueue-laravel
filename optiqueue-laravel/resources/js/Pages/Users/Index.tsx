import PendingUserTable from '@/Components/Users/PendingUserTable';
import StaffUserTable from '@/Components/Users/StaffUserTable';
import StudentTable from '@/Components/Users/StudentTable';
import { PendingUser, UserRow } from '@/Components/Users/types';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useState } from 'react';

export default function UsersIndex() {
    const [pending, setPending] = useState<PendingUser[]>([]);
    const [staff, setStaff] = useState<UserRow[]>([]);
    const [students, setStudents] = useState<UserRow[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const load = async () => {
        const res = await axios.get<{
            status: string;
            pending: PendingUser[];
            staff: UserRow[];
            students: UserRow[];
        }>('/api/users');
        setPending(res.data.pending ?? []);
        setStaff(res.data.staff ?? []);
        setStudents(res.data.students ?? []);
    };

    useEffect(() => {
        load()
            .catch((e) => setError(e?.message ?? 'Failed to load users'))
            .finally(() => setLoading(false));
    }, []);

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <div className="text-xl font-semibold leading-tight">
                        Users
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                        Manage student and staff accounts
                    </div>
                </div>
            }
        >
            <Head title="Users" />
            <div className="space-y-6">
                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
                        Loading…
                    </div>
                ) : (
                    <>
                        <PendingUserTable pending={pending} onChanged={load} />
                        <StaffUserTable users={staff} onChanged={load} />
                        <StudentTable users={students} />
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
