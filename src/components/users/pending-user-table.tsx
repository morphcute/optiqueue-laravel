"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";

interface PendingUser {
  id: number;
  name: string;
  email: string;
  username: string;
  birthday: Date | null;
  aid: string | null;
  createdAt: Date;
  status: string;
}

interface PendingUserTableProps {
  users: PendingUser[];
}

export default function PendingUserTable({ users }: PendingUserTableProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [showRejectModal, setShowRejectModal] = useState<number | null>(null);
  const [showApproveModal, setShowApproveModal] = useState<number | null>(null);
  const [selectedUser, setSelectedUser] = useState<PendingUser | null>(null);

  const handleApprove = async (userId: number) => {
    setLoading(userId);
    try {
      const res = await fetch("/api/users/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (res.ok) {
        setShowApproveModal(null);
        setSelectedUser(null);
        router.refresh();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to approve user");
      }
    } catch (err) {
      alert("An error occurred while approving the user");
      console.error(err);
    } finally {
      setLoading(null);
    }
  };

  const handleReject = async (userId: number) => {
    if (!rejectionReason.trim()) {
      alert("Please provide a reason for rejection");
      return;
    }

    setLoading(userId);
    try {
      const res = await fetch("/api/users/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, reason: rejectionReason }),
      });

      if (res.ok) {
        setShowRejectModal(null);
        setSelectedUser(null);
        setRejectionReason("");
        router.refresh();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to reject user");
      }
    } catch (err) {
      alert("An error occurred while rejecting the user");
      console.error(err);
    } finally {
      setLoading(null);
    }
  };

  const openApproveModal = (user: PendingUser) => {
    setSelectedUser(user);
    setShowApproveModal(user.id);
  };

  const openRejectModal = (user: PendingUser) => {
    setSelectedUser(user);
    setShowRejectModal(user.id);
  };

  if (users.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        No pending approvals
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Email</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Username</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Birthday</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">AID</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Registered</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => (
                <tr key={user.id} className="group hover:bg-muted/50 transition-colors bg-card">
                  <td className="px-4 py-3 font-medium text-foreground break-words max-w-[220px]">
                    {user.name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground break-all max-w-[260px]">{user.email}</td>
                  <td className="px-4 py-3 text-muted-foreground break-all max-w-[180px]">{user.username}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {user.birthday ? (
                      new Date(user.birthday).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    ) : (
                      <span className="text-xs italic opacity-50">N/A</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {user.aid ? (
                      <span className="inline-flex items-center rounded-md bg-sky-500/10 px-2 py-1 text-xs font-medium text-sky-600 dark:text-sky-400 ring-1 ring-inset ring-sky-500/20 font-mono">
                        {user.aid}
                      </span>
                    ) : (
                      <span className="text-xs italic opacity-50">N/A</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openApproveModal(user)}
                        disabled={loading === user.id}
                        className="inline-flex items-center justify-center rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/20 hover:bg-emerald-500/20 transition-all disabled:opacity-50"
                      >
                        <Check className="mr-1.5 h-3 w-3" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => openRejectModal(user)}
                        disabled={loading === user.id}
                        className="inline-flex items-center justify-center rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 ring-1 ring-inset ring-rose-500/20 hover:bg-rose-500/20 transition-all disabled:opacity-50"
                      >
                        <X className="mr-1.5 h-3 w-3" />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approve Confirmation Modal */}
      {showApproveModal !== null && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="mb-4 flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Check className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-foreground">
                  Approve Registration
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Are you sure you want to approve this user? They will receive
                  an email notification and gain access to the system.
                </p>
              </div>
            </div>
            <div className="rounded-lg bg-muted/50 p-3 mb-4 space-y-2 border border-border/50">
              <p className="text-sm font-medium text-foreground">
                {selectedUser.name}
              </p>
              <p className="text-xs text-muted-foreground break-all">
                {selectedUser.email}
              </p>
              {selectedUser.aid && (
                <p className="text-xs text-muted-foreground">
                  AID:{" "}
                  <span className="font-mono font-semibold text-primary">
                    {selectedUser.aid}
                  </span>
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => {
                  setShowApproveModal(null);
                  setSelectedUser(null);
                }}
                disabled={loading === showApproveModal}
                className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleApprove(showApproveModal)}
                disabled={loading === showApproveModal}
                className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {loading === showApproveModal ? "Approving..." : "Approve User"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal !== null && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="mb-4 flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <X className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-foreground">
                  Reject Registration
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Please provide a reason for rejecting this registration. The
                  user will receive this explanation via email.
                </p>
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-foreground mb-2">
                Rejection Reason <span className="text-destructive">*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Invalid student ID, incorrect information..."
                className="w-full rounded-lg border border-border bg-background p-3 text-sm placeholder:text-muted-foreground focus:border-destructive focus:outline-none focus:ring-2 focus:ring-destructive/20 min-h-[100px]"
              />
            </div>
            
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => {
                  setShowRejectModal(null);
                  setSelectedUser(null);
                  setRejectionReason("");
                }}
                disabled={loading === showRejectModal}
                className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(showRejectModal)}
                disabled={loading === showRejectModal || !rejectionReason.trim()}
                className="inline-flex items-center justify-center rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50 transition-colors"
              >
                {loading === showRejectModal ? "Rejecting..." : "Reject User"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
