import StudentLayout from '@/Layouts/StudentLayout';
import { Head } from '@inertiajs/react';
import { PageProps } from '@/types';
import {
    Calendar,
} from 'lucide-react';
import VirtualQueue from '@/Components/Student/VirtualQueue';
import RecentTickets from '@/Components/Student/RecentTickets';
import CreditResetCountdown from '@/Components/Student/CreditResetCountdown';

type Department = {
    id: number;
    name: string;
    count: number;
    icon: string;
    color: string;
};

type TicketType = {
    id: number;
    ticket_number: string;
    service_name: string;
    department_name: string;
    status: string;
    created_at: string;
    position: number;
};

type Props = PageProps & {
    tickets: TicketType[];
    insights: {
        weeklyTickets: number;
        favoriteLocation: string;
    };
    stats: {
        total: number;
        completed: number;
        no_show: number;
        canceled: number;
    };
    departments: Department[];
    credits: number;
    isSuspended?: boolean;
    suspendedUntil?: string;
    suspensionReason?: string;
};

export default function StudentDashboard({ auth, tickets, insights, stats, departments, credits, isSuspended, suspendedUntil, suspensionReason }: Props) {
    const user = auth.user;

    return (
        <StudentLayout>
            <Head title="Student Dashboard" />
            <div className="min-h-screen bg-background p-4 md:p-8">
                <div className="mx-auto max-w-7xl space-y-8">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8">
                        <div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                                <Calendar className="h-4 w-4" />
                                <span>
                                    {new Date().toLocaleDateString('en-US', {
                                        weekday: 'long',
                                        month: 'long',
                                        day: 'numeric',
                                        year: 'numeric',
                                    })}
                                </span>
                            </div>
                            <h1 className="text-3xl font-bold tracking-tight text-foreground">
                                Good Morning, {user.name}!
                            </h1>
                            <p className="text-muted-foreground">
                                Track your queues, manage tickets, and check
                                department loads.
                            </p>
                        </div>
                        <CreditResetCountdown />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left Column: Queue Actions */}
                        <div className="lg:col-span-2 space-y-6">
                            <VirtualQueue 
                                credits={credits} 
                                departments={departments} 
                                isSuspended={isSuspended}
                                suspendedUntil={suspendedUntil}
                                suspensionReason={suspensionReason}
                            />

                            {/* Stats Grid */}
                            <div className="grid grid-cols-4 gap-4">
                                <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center">
                                    <span className="text-2xl font-bold text-foreground">
                                        {stats.total}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                                        TOTAL
                                    </span>
                                </div>
                                <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center">
                                    <span className="text-2xl font-bold text-blue-500">
                                        {stats.completed}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                                        COMPLETED
                                    </span>
                                </div>
                                <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center">
                                    <span className="text-2xl font-bold text-yellow-500">
                                        {stats.no_show}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                                        NO-SHOW
                                    </span>
                                </div>
                                <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center">
                                    <span className="text-2xl font-bold text-red-500">
                                        {stats.canceled}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">
                                        CANCELED
                                    </span>
                                </div>
                            </div>

                            <RecentTickets tickets={tickets} />
                        </div>

                        {/* Right Column: Profile & Insights */}
                        <div className="space-y-6">
                            <div className="rounded-2xl border border-border bg-card p-6">
                                <h3 className="text-sm font-medium text-purple-500 mb-6 flex items-center gap-2">
                                    <div className="h-2 w-2 rounded bg-purple-500" />
                                    Weekly Insights
                                </h3>

                                <div className="space-y-4">
                                    <div className="p-4 rounded-xl bg-muted border border-border">
                                        <div className="text-xs text-blue-500 font-bold uppercase mb-1 flex items-center gap-1">
                                            <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                                            ACTIVITY
                                        </div>
                                        <div className="text-2xl font-bold text-foreground">
                                            {insights.weeklyTickets}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">
                                            queues joined this week
                                        </div>
                                    </div>

                                    <div className="p-4 rounded-xl bg-muted border border-border">
                                        <div className="text-xs text-pink-500 font-bold uppercase mb-1 flex items-center gap-1">
                                            <div className="h-1.5 w-1.5 rounded-full bg-pink-500" />
                                            TOP DEPARTMENT
                                        </div>
                                        <div className="text-xl font-bold text-foreground">
                                            {insights.favoriteLocation}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">
                                            most visited department
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* System Rules */}
                            <div className="rounded-2xl border border-border bg-card p-6">
                                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-4">
                                    System Rules
                                </h3>
                                <ul className="space-y-3 text-xs text-muted-foreground">
                                    <li className="flex items-start gap-2">
                                        <div className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5" />
                                        Credits refresh daily at midnight
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <div className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5" />
                                        1 Queue = 1 Credit
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <div className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5" />
                                        Missing your turn marks you as No-Show
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </StudentLayout>
    );
}
