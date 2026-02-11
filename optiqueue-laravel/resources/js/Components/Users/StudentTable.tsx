import Badge from '@/Components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import { Table, TBody, THead } from '@/Components/ui/Table';
import Dropdown from '@/Components/Dropdown';
import { EllipsisVertical, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { UserRow } from './types';

export default function StudentTable({ users }: { users: UserRow[] }) {
    const [search, setSearch] = useState('');

    const filtered = useMemo(() => {
        const s = search.trim().toLowerCase();
        if (!s) return users;
        return users.filter((u) =>
            [
                u.name,
                u.username,
                u.email,
                u.student_id ?? '',
                u.birthday ?? '',
            ].some((v) =>
                (v ?? '').toLowerCase().includes(s),
            ),
        );
    }, [users, search]);

    return (
        <Card>
            <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                    <CardTitle>Student list</CardTitle>
                    <div className="mt-1 text-xs text-muted-foreground">
                        Student accounts
                    </div>
                </div>
                <div className="w-full md:w-[320px]">
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search students…"
                    />
                </div>
            </CardHeader>
            <CardContent>
                <div className="overflow-visible rounded-lg border border-border">
                    <Table>
                        <THead>
                            <tr>
                                <th className="px-4 py-3">Name</th>
                                <th className="px-4 py-3">Email</th>
                                <th className="px-4 py-3">Student ID</th>
                                <th className="px-4 py-3">Birthday</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">
                                    Actions
                                </th>
                            </tr>
                        </THead>
                        <TBody>
                            {filtered.map((u) => (
                                <tr key={u.id}>
                                    <td className="px-4 py-3 font-semibold">
                                        {u.name}
                                        <div className="text-xs text-muted-foreground">
                                            {u.username}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {u.email}
                                    </td>
                                    <td className="px-4 py-3">
                                        {u.student_id ? (
                                            <Badge variant="default">
                                                {u.student_id}
                                            </Badge>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">
                                                —
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {u.birthday ? u.birthday : '—'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge
                                            variant={
                                                u.status === 'Active'
                                                    ? 'success'
                                                    : 'secondary'
                                            }
                                        >
                                            {u.status}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <Dropdown>
                                            <Dropdown.Trigger>
                                                <button
                                                    type="button"
                                                    className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted"
                                                >
                                                    <EllipsisVertical className="h-4 w-4 text-foreground" />
                                                </button>
                                            </Dropdown.Trigger>
                                            <Dropdown.Content
                                                align="right"
                                                contentClasses="bg-popover text-foreground border border-border py-1"
                                            >
                                                <a
                                                    href={`/users/edit-student/${u.id}`}
                                                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                    Edit
                                                </a>
                                            </Dropdown.Content>
                                        </Dropdown>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-4 py-10 text-center text-sm text-muted-foreground"
                                    >
                                        No students found.
                                    </td>
                                </tr>
                            )}
                        </TBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
