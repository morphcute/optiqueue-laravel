// src/components/users/banned-user-table.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import { Unlock, Calendar, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface BannedUser {
  UserID: number;
  Name: string;
  Email: string;
  Role: string;
  student_id?: string | null;
  suspended_until: Date | string | null;
  total_no_shows: number;
}

export default function BannedUserTable({ users }: { users: BannedUser[] }) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [selectedUser, setSelectedUser] = useState<BannedUser | null>(null);

  const handleLiftBan = async () => {
    if (!selectedUser) return;

    setLoadingId(selectedUser.UserID);
    try {
      const res = await fetch("/api/users/lift-ban", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUser.UserID }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(`Ban lifted for ${selectedUser.Name}`);
        router.refresh();
      } else {
        toast.error(data.message || "Failed to lift ban");
      }
    } catch (error) {
      console.error("Error lifting ban:", error);
      toast.error("Something went wrong");
    } finally {
      setLoadingId(null);
      setSelectedUser(null);
    }
  };

  if (!users || users.length === 0) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center text-muted-foreground">
        <div className="rounded-full bg-emerald-100 p-3 dark:bg-emerald-900/20 mb-4">
          <Calendar className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h3 className="text-lg font-medium text-foreground">No Active Bans</h3>
        <p className="text-sm max-w-sm mt-1">
          There are currently no suspended users. Good job keeping the queue moving!
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="w-full overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="border-b border-border/50">
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">User Details</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Student ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Suspension Ends</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">No-Shows</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr
                key={user.UserID}
                className="border-b border-border/50 transition-colors hover:bg-muted/30"
              >
                <td className="px-4 py-3">
                  <div className="flex flex-col">
                    <span className="font-medium text-foreground">{user.Name}</span>
                    <span className="text-xs text-muted-foreground">{user.Email}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {user.student_id ? (
                    <span className="font-mono text-xs">{user.student_id}</span>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="h-3 w-3" />
                    <span className="font-medium">
                      {new Date(user.suspended_until!).toLocaleDateString()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({new Date(user.suspended_until!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className="inline-flex items-center justify-center rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
                    {user.total_no_shows}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 border-emerald-500/20 text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                    onClick={() => setSelectedUser(user)}
                    disabled={loadingId === user.UserID}
                  >
                    {loadingId === user.UserID ? (
                      <span className="animate-spin mr-2">⏳</span>
                    ) : (
                      <Unlock className="mr-2 h-3.5 w-3.5" />
                    )}
                    Lift Ban
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AlertDialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Lift Suspension?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to lift the ban for <span className="font-medium text-foreground">{selectedUser?.Name}</span>?
              <br /><br />
              This will restore their access immediately and <span className="font-medium text-destructive">reset their no-show count to 0</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleLiftBan}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Yes, Lift Ban
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
