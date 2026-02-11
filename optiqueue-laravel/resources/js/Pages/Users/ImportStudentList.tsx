import Modal from '@/Components/Modal';
import Badge from '@/Components/ui/Badge';
import Button from '@/Components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Table, TBody, THead } from '@/Components/ui/Table';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';

type StudentRow = {
    id: number;
    fullName: string;
    birthday: string;
    aid: string;
    status: string;
    createdAt: string;
};

export default function ImportStudentList() {
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [students, setStudents] = useState<StudentRow[]>([]);
    const [page, setPage] = useState(1);

    const [pendingFile, setPendingFile] = useState<File | null>(null);
    const [showImportConfirm, setShowImportConfirm] = useState(false);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [clearConfirmText, setClearConfirmText] = useState('');
    const fileInputId = 'student-list-upload';

    const pageSize = 10;

    const totalPages = Math.max(1, Math.ceil(students.length / pageSize));
    const pagedStudents = useMemo(() => {
        const start = (page - 1) * pageSize;
        return students.slice(start, start + pageSize);
    }, [students, page]);

    const load = async () => {
        try {
            const res = await axios.get<{
                status: string;
                students: StudentRow[];
            }>('/api/student/student-list');
            setStudents(res.data.students ?? []);
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        }
    };

    useEffect(() => {
        load().catch(() => null);
    }, []);

    const formatBirthday = (value: string) => {
        const raw = String(value ?? '').trim();
        const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) {
            const [, yyyy, mm, dd] = isoMatch;
            return `${mm}/${dd}/${yyyy}`;
        }
        const usMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (usMatch) {
            const [, m, d, y] = usMatch;
            const mm = String(m).padStart(2, '0');
            const dd = String(d).padStart(2, '0');
            return `${mm}/${dd}/${y}`;
        }
        const dt = new Date(raw);
        if (!Number.isNaN(dt.getTime())) {
            return dt.toLocaleDateString('en-US', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            });
        }
        return raw;
    };

    const normalizeBirthdayForApi = (value: any) => {
        if (value instanceof Date && !Number.isNaN(value.getTime())) {
            const yyyy = value.getFullYear();
            const mm = String(value.getMonth() + 1).padStart(2, '0');
            const dd = String(value.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        }
        const raw = String(value ?? '').trim();
        const usMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (usMatch) {
            const [, m, d, y] = usMatch;
            const mm = String(m).padStart(2, '0');
            const dd = String(d).padStart(2, '0');
            return `${y}-${mm}-${dd}`;
        }
        const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) {
            return isoMatch[0];
        }
        return raw;
    };

    const downloadTemplate = () => {
        const rows = [
            {
                full_name: 'Jane Doe',
                birthday: '01/01/2000',
                aid: 'A12-3456',
                status: 'active',
            },
        ];
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Students');
        XLSX.writeFile(wb, 'student_list_template.xlsx');
    };

    const exportCurrent = () => {
        const rows = students.map((s) => ({
            full_name: s.fullName,
            birthday: s.birthday,
            aid: s.aid,
            status: s.status,
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Students');
        XLSX.writeFile(wb, 'student_list_export.xlsx');
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        if (!file) return;
        setPendingFile(file);
        setShowImportConfirm(true);
    };

    const importFromFile = async () => {
        if (!pendingFile) return;
        setBusy(true);
        setError(null);
        setResult(null);
        try {
            const buffer = await pendingFile.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
            const sheetName = wb.SheetNames[0];
            const ws = wb.Sheets[sheetName];
            const json = XLSX.utils.sheet_to_json<Record<string, any>>(ws, {
                defval: '',
                raw: false,
            });

            const rows = json
                .map((r) => {
                    const fullName =
                        (r.full_name ??
                            r.fullName ??
                            r['Full Name'] ??
                            r['full name'] ??
                            '') + '';
                    const birthday =
                        (r.birthday ??
                            r['Birthday'] ??
                            r['birthdate'] ??
                            '') + '';
                    const aid =
                        (r.aid ??
                            r['AID'] ??
                            r['Student ID'] ??
                            r['student id'] ??
                            '') + '';
                    const status = (r.status ?? 'active') + '';

                    return {
                        full_name: String(fullName).trim(),
                        birthday: normalizeBirthdayForApi(birthday),
                        aid: String(aid).trim(),
                        status: String(status).trim() || 'active',
                    };
                })
                .filter((r) => r.full_name && r.birthday && r.aid);

            const res = await axios.post<{
                status: string;
                created: number;
                updated: number;
            }>('/api/student/student-list/import', { rows });

            setResult(
                `Imported: ${res.data.created ?? 0}, Updated: ${res.data.updated ?? 0}`,
            );
            await load();
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setBusy(false);
            setShowImportConfirm(false);
            setPendingFile(null);
        }
    };

    const clearAll = async () => {
        setBusy(true);
        setError(null);
        setResult(null);
        try {
            await axios.post('/api/student/student-list/clear');
            setResult('Cleared all students.');
            await load();
            setPage(1);
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setBusy(false);
            setShowClearConfirm(false);
            setClearConfirmText('');
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <div className="text-xl font-semibold leading-tight">
                        Student List Management
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                        Import and manage the master student list for
                        registration validation
                    </div>
                </div>
            }
        >
            <Head title="Student List" />
            <div className="mx-auto max-w-5xl space-y-4">
                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </div>
                )}
                {result && (
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                        {result}
                    </div>
                )}

                <Card>
                    <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                            <CardTitle>Import Student List</CardTitle>
                            <div className="mt-1 text-xs text-muted-foreground">
                                Upload an Excel file containing student
                                information
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                onClick={downloadTemplate}
                            >
                                Download Template
                            </Button>
                            <input
                                id={fileInputId}
                                type="file"
                                accept=".xlsx,.xls"
                                className="sr-only"
                                onChange={handleFileSelect}
                                disabled={busy}
                            />
                            <Button
                                type="button"
                                onClick={() =>
                                    (
                                        document.getElementById(
                                            fileInputId,
                                        ) as HTMLInputElement | null
                                    )?.click()
                                }
                                disabled={busy}
                            >
                                Upload Excel File
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="text-sm font-semibold">
                            Required Columns
                        </div>
                        <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                            <div>full_name - Student&apos;s full name</div>
                            <div>birthday - MM/DD/YYYY</div>
                            <div>aid - Student ID</div>
                            <div>status - active/inactive (optional)</div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                            <CardTitle>Current Student List</CardTitle>
                            <div className="mt-1 text-xs text-muted-foreground">
                                {students.length} students in the database
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                onClick={exportCurrent}
                                disabled={students.length === 0}
                            >
                                Export Current List
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={() => setShowClearConfirm(true)}
                                disabled={busy || students.length === 0}
                            >
                                Clear All Students
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-hidden rounded-lg border border-border">
                            <Table>
                                <THead>
                                    <tr>
                                        <th className="px-4 py-3">Full Name</th>
                                        <th className="px-4 py-3">Birthday</th>
                                        <th className="px-4 py-3">AID</th>
                                        <th className="px-4 py-3">Status</th>
                                    </tr>
                                </THead>
                                <TBody>
                                    {pagedStudents.map((s) => (
                                        <tr key={s.id}>
                                            <td className="px-4 py-3 font-semibold">
                                                {s.fullName}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {formatBirthday(s.birthday)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge>{s.aid}</Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={
                                                        s.status === 'active'
                                                            ? 'success'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {s.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                    {pagedStudents.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                No students.
                                            </td>
                                        </tr>
                                    )}
                                </TBody>
                            </Table>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3">
                            <div className="text-xs text-muted-foreground">
                                Page {page} of {totalPages} · Showing{' '}
                                {pagedStudents.length} of {students.length}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setPage((p) => Math.max(1, p - 1))
                                    }
                                    disabled={page <= 1}
                                >
                                    Prev
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setPage((p) =>
                                            Math.min(totalPages, p + 1),
                                        )
                                    }
                                    disabled={page >= totalPages}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Modal
                show={showImportConfirm}
                onClose={() => (busy ? null : setShowImportConfirm(false))}
                closeable={false}
                maxWidth="lg"
            >
                <div className="border-b border-border px-6 py-4">
                    <div className="text-lg font-semibold">Confirm import</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        This will add or update rows based on AID.
                    </div>
                </div>
                <div className="px-6 py-4 space-y-3">
                    <div className="text-sm text-muted-foreground">
                        File: {pendingFile?.name ?? '—'}
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => setShowImportConfirm(false)}
                            disabled={busy}
                        >
                            Cancel
                        </Button>
                        <Button onClick={importFromFile} disabled={busy}>
                            {busy ? 'Importing…' : 'Import'}
                        </Button>
                    </div>
                </div>
            </Modal>

            <Modal
                show={showClearConfirm}
                onClose={() => (busy ? null : setShowClearConfirm(false))}
                closeable={false}
                maxWidth="lg"
            >
                <div className="border-b border-border px-6 py-4">
                    <div className="text-lg font-semibold">
                        Clear all students
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        This will delete all rows in the student list.
                    </div>
                </div>
                <div className="px-6 py-4 space-y-3">
                    <Input
                        value={clearConfirmText}
                        onChange={(e) => setClearConfirmText(e.target.value)}
                        placeholder="Type CLEAR to confirm"
                    />
                    <div className="flex justify-end gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => setShowClearConfirm(false)}
                            disabled={busy}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={clearAll}
                            disabled={busy || clearConfirmText.trim() !== 'CLEAR'}
                        >
                            Clear All
                        </Button>
                    </div>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
