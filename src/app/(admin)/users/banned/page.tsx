// src/app/(admin)/users/banned/page.tsx
import { fetchUsers } from "@/lib/api";
import BannedUserTable from "@/components/users/banned-user-table";
import { AlertCircle } from "lucide-react";

export const revalidate = 0;

export default async function BannedUsersPage() {
  const users = await fetchUsers();
  
  // Filter for suspended usersss
  // A user is suspended if suspended_until is in the future
  const now = new Date();
  const bannedUsers = users.filter((u: any) => {
    if (!u.suspended_until) return false;
    return new Date(u.suspended_until) > now;
  });

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold sm:text-2xl text-destructive flex items-center gap-2">
              <AlertCircle className="h-6 w-6" />
              Banned Users
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Manage currently suspended students. Lifting a ban will reset their no-show count.
            </p>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Total Banned: {bannedUsers.length}
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-destructive/20 bg-card shadow-sm">
          <div className="border-b border-destructive/20 bg-destructive/5 px-4 py-2.5 text-xs text-destructive sm:px-6">
            <span className="font-medium">Suspended Accounts</span>
          </div>
          <div className="overflow-x-auto p-3 sm:p-4">
            <BannedUserTable users={bannedUsers} />
          </div>
        </div>
      </div>
    </div>
  );
}
