import type { DepartmentTickets } from '@/types/display';

type Props = {
    departmentTickets: DepartmentTickets;
    variant?: 'red' | 'purple' | 'maroon';
};

export default function WaitingTickets({
    departmentTickets,
    variant = 'red',
}: Props) {
    const styles = {
        red: {
            container: 'rounded-xl border-2 border-red-900 bg-white shadow-xl',
            header: 'bg-gradient-to-r from-red-900 via-red-800 to-red-900 border-b-2 border-red-900',
            title: 'text-white',
            body: 'bg-red-50',
            ticket: 'bg-gradient-to-r from-red-900 to-red-700',
            label: 'text-red-900',
        },
        purple: {
            container: 'rounded-2xl border-2 border-purple-600 bg-white shadow-2xl',
            header: 'bg-gradient-to-r from-purple-900 via-purple-800 to-purple-900 border-b-2 border-purple-600',
            title: 'text-white',
            body: 'bg-purple-50',
            ticket: 'bg-gradient-to-r from-purple-900 to-purple-700',
            label: 'text-purple-900',
        },
        maroon: {
            container: 'rounded-[12px] border-[8px] border-[#800000] bg-white',
            header: 'bg-gradient-to-r from-[#800000] via-[#A00000] to-[#800000] border-b-2 border-[#800000]',
            title: 'text-white',
            body: 'bg-red-50',
            ticket: 'bg-gradient-to-r from-[#800000] to-[#A00000]',
            label: 'text-[#800000]',
        },
    } as const;

    const currentStyle = styles[variant];
    const entries = Object.entries(departmentTickets || {});

    if (!departmentTickets || Object.keys(departmentTickets).length === 0) {
        // Return a placeholder or just null?
        // Usually better to show *something* or keep the layout stable.
        // For now, let's allow empty to be handled by parent or just show empty container?
        // But the previous code was: if (Object.keys(departmentTickets).length === 0) return null;
        // Let's remove that blocker so it renders even if empty (maybe showing "No Waiting Tickets" or just the box).
        // Actually, if we want to see the box, we should render.
    }

    return (
        <div
            className={`flex-shrink-0 overflow-hidden ${currentStyle.container}`}
        >
            <div className={`px-3 py-2 ${currentStyle.header}`}>
                <div className="text-center">
                    <h2
                        className={`text-sm font-black uppercase tracking-wider ${currentStyle.title}`}
                    >
                        Waiting
                    </h2>
                </div>
            </div>

            <div className={`p-2 ${currentStyle.body}`}>
                {entries.length === 0 ? (
                     <div className="flex h-20 items-center justify-center text-xs font-bold opacity-50 uppercase tracking-wide">
                        No Queue
                     </div>
                ) : (
                    <div className="grid grid-cols-3 gap-2">
                        {entries.map(([label, tickets]) => (
                            <div key={label} className="rounded-lg bg-white p-1.5">
                                <h3
                                    className={`mb-1 text-center text-[10px] font-black uppercase tracking-wide ${currentStyle.label}`}
                                >
                                    {label}
                                </h3>

                                <div className="space-y-1">
                                    {(tickets || []).slice(0, 5).map((ticket, idx) => (
                                        <div
                                            key={`${label}-${idx}`}
                                            className={`${currentStyle.ticket} rounded-md px-2 py-1 text-center text-xs font-black text-white shadow-sm`}
                                        >
                                            {ticket}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

