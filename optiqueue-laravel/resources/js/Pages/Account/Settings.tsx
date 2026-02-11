import Button from '@/Components/ui/Button';
import { Card, CardContent } from '@/Components/ui/Card';
import Input from '@/Components/ui/Input';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import StudentLayout from '@/Layouts/StudentLayout';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function AccountSettings() {
    const page: any = usePage();
    const user = page.props.auth.user;
    const role: string = user?.role ?? '';
    const canEditTaxId = role === 'Administrator' || role === 'Staff';

    const initials = useMemo(() => {
        const name = String(user?.name ?? '').trim();
        if (!name) return 'U';
        const parts = name.split(/\s+/).filter(Boolean);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }, [user?.name]);

    const profileForm = useForm({
        name: String(user?.name ?? ''),
        username: String(user?.username ?? ''),
        email: String(user?.email ?? ''),
        phone: String(user?.phone ?? ''),
        country: String(user?.country ?? ''),
        city_state: String(user?.city_state ?? ''),
        postal_code: String(user?.postal_code ?? ''),
        tax_id: String(user?.tax_id ?? ''),
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const saveProfile = () => {
        profileForm.transform((data) => {
            const payload: Record<string, any> = { ...data };
            if (!canEditTaxId) delete payload.tax_id;
            return payload;
        });

        profileForm.patch(route('profile.update'), {
            preserveScroll: true,
            onFinish: () => profileForm.transform((d) => d),
        });
    };

    const savePassword = () => {
        passwordForm.put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
            onError: () => passwordForm.reset('password', 'password_confirmation'),
        });
    };

    const Layout = role === 'Student' ? StudentLayout : AuthenticatedLayout;

    const formatLastSeen = (lastSeenAt?: string | null) => {
        if (!lastSeenAt) return 'Offline';
        const then = new Date(lastSeenAt).getTime();
        if (!Number.isFinite(then)) return 'Offline';
        const diffMin = Math.floor(Math.max(0, Date.now() - then) / 60000);
        if (diffMin < 2) return 'Online';
        if (diffMin < 60) return `Active ${diffMin}m ago`;
        const diffH = Math.floor(diffMin / 60);
        if (diffH < 24) return `Active ${diffH}h ago`;
        const diffD = Math.floor(diffH / 24);
        return `Active ${diffD}d ago`;
    };

    const [editPersonal, setEditPersonal] = useState(false);
    const [editAddress, setEditAddress] = useState(false);

    return (
        <Layout>
            <Head title="Account Settings" />
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <Card>
                    <CardContent className="p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                                    {initials}
                                </div>
                                <div className="min-w-0">
                                    <div className="truncate text-lg font-bold text-foreground">
                                        {user?.name}
                                    </div>
                                    <div className="mt-0.5 text-sm text-muted-foreground">
                                        {role}
                                        <span className="ml-2">•</span>
                                        <span className="ml-2">
                                            {formatLastSeen(user?.last_seen_at ?? null)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    onClick={saveProfile}
                                    disabled={profileForm.processing}
                                >
                                    {profileForm.processing ? 'Saving…' : 'Save Changes'}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card>
                            <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-base font-bold text-foreground">
                                            Personal Information
                                        </div>
                                        <div className="mt-1 text-sm text-muted-foreground">
                                            Your profile details used across the app.
                                        </div>
                                    </div>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setEditPersonal((v) => !v)}
                                    >
                                        <Pencil className="mr-2 h-4 w-4" />
                                        {editPersonal ? 'Done' : 'Edit'}
                                    </Button>
                                </div>

                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Name
                                        </div>
                                        {editPersonal ? (
                                            <Input
                                                value={profileForm.data.name}
                                                onChange={(e) =>
                                                    profileForm.setData('name', e.target.value)
                                                }
                                            />
                                        ) : (
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {profileForm.data.name || '-'}
                                            </div>
                                        )}
                                        {profileForm.errors.name ? (
                                            <div className="mt-1 text-xs text-destructive">
                                                {profileForm.errors.name}
                                            </div>
                                        ) : null}
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Username
                                        </div>
                                        {editPersonal ? (
                                            <Input
                                                value={profileForm.data.username}
                                                onChange={(e) =>
                                                    profileForm.setData(
                                                        'username',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        ) : (
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {profileForm.data.username || '-'}
                                            </div>
                                        )}
                                        {profileForm.errors.username ? (
                                            <div className="mt-1 text-xs text-destructive">
                                                {profileForm.errors.username}
                                            </div>
                                        ) : null}
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Email
                                        </div>
                                        {editPersonal ? (
                                            <Input
                                                type="email"
                                                value={profileForm.data.email}
                                                onChange={(e) =>
                                                    profileForm.setData('email', e.target.value)
                                                }
                                            />
                                        ) : (
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {profileForm.data.email || '-'}
                                            </div>
                                        )}
                                        {profileForm.errors.email ? (
                                            <div className="mt-1 text-xs text-destructive">
                                                {profileForm.errors.email}
                                            </div>
                                        ) : null}
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Phone
                                        </div>
                                        {editPersonal ? (
                                            <Input
                                                value={profileForm.data.phone}
                                                onChange={(e) =>
                                                    profileForm.setData('phone', e.target.value)
                                                }
                                                placeholder="+63 ..."
                                            />
                                        ) : (
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {profileForm.data.phone || '-'}
                                            </div>
                                        )}
                                        {profileForm.errors.phone ? (
                                            <div className="mt-1 text-xs text-destructive">
                                                {profileForm.errors.phone}
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-base font-bold text-foreground">
                                            Address
                                        </div>
                                        <div className="mt-1 text-sm text-muted-foreground">
                                            Optional details for contact and records.
                                        </div>
                                    </div>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setEditAddress((v) => !v)}
                                    >
                                        <Pencil className="mr-2 h-4 w-4" />
                                        {editAddress ? 'Done' : 'Edit'}
                                    </Button>
                                </div>

                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Country
                                        </div>
                                        {editAddress ? (
                                            <Input
                                                value={profileForm.data.country}
                                                onChange={(e) =>
                                                    profileForm.setData(
                                                        'country',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        ) : (
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {profileForm.data.country || '-'}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            City / State
                                        </div>
                                        {editAddress ? (
                                            <Input
                                                value={profileForm.data.city_state}
                                                onChange={(e) =>
                                                    profileForm.setData(
                                                        'city_state',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Candelaria, Quezon"
                                            />
                                        ) : (
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {profileForm.data.city_state || '-'}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Postal Code
                                        </div>
                                        {editAddress ? (
                                            <Input
                                                value={profileForm.data.postal_code}
                                                onChange={(e) =>
                                                    profileForm.setData(
                                                        'postal_code',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        ) : (
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {profileForm.data.postal_code || '-'}
                                            </div>
                                        )}
                                    </div>

                                    {canEditTaxId ? (
                                        <div>
                                            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                Tax ID (optional)
                                            </div>
                                            {editAddress ? (
                                                <Input
                                                    value={profileForm.data.tax_id}
                                                    onChange={(e) =>
                                                        profileForm.setData(
                                                            'tax_id',
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                            ) : (
                                                <div className="mt-1 text-sm font-semibold text-foreground">
                                                    {profileForm.data.tax_id || '-'}
                                                </div>
                                            )}
                                        </div>
                                    ) : null}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card>
                            <CardContent className="p-5">
                                <div className="text-base font-bold text-foreground">
                                    Security
                                </div>
                                <div className="mt-1 text-sm text-muted-foreground">
                                    Update your password to keep your account secure.
                                </div>

                                <div className="mt-5 space-y-4">
                                    <div>
                                        <div className="text-sm font-medium">
                                            Current Password
                                        </div>
                                        <Input
                                            type="password"
                                            value={passwordForm.data.current_password}
                                            onChange={(e) =>
                                                passwordForm.setData(
                                                    'current_password',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {passwordForm.errors.current_password ? (
                                            <div className="mt-1 text-xs text-destructive">
                                                {passwordForm.errors.current_password}
                                            </div>
                                        ) : null}
                                    </div>

                                    <div>
                                        <div className="text-sm font-medium">New Password</div>
                                        <Input
                                            type="password"
                                            value={passwordForm.data.password}
                                            onChange={(e) =>
                                                passwordForm.setData(
                                                    'password',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {passwordForm.errors.password ? (
                                            <div className="mt-1 text-xs text-destructive">
                                                {passwordForm.errors.password}
                                            </div>
                                        ) : null}
                                    </div>

                                    <div>
                                        <div className="text-sm font-medium">
                                            Confirm Password
                                        </div>
                                        <Input
                                            type="password"
                                            value={passwordForm.data.password_confirmation}
                                            onChange={(e) =>
                                                passwordForm.setData(
                                                    'password_confirmation',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="flex justify-end">
                                        <Button
                                            variant="secondary"
                                            onClick={savePassword}
                                            disabled={passwordForm.processing}
                                        >
                                            {passwordForm.processing
                                                ? 'Saving…'
                                                : 'Update Password'}
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
