export type PendingUser = {
    id: number;
    name: string;
    email: string;
    username: string;
    status: string;
    created_at: string;
    rejection_reason?: string | null;
    aid?: string | null;
    birthday?: string | null;
};

export type UserRow = {
    id: number;
    name: string;
    username: string;
    email: string;
    role: string;
    status: string;
    assigned_counter_id: number | null;
    assigned_counter_name?: string | null;
    student_id?: string | null;
    birthday?: string | null;
    is_suspended: boolean;
    suspended_until: string | null;
    suspension_reason: string | null;
};

export type CounterRow = {
    id: number;
    name: string;
    status: string;
    assignedUserId?: number | null;
    assignedUserName?: string | null;
};
