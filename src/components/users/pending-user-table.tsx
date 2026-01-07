// src/components/users/pending-user-table.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
      <p className="text-center text-sm text-muted-foreground py-4">
        No pending approvals
      </p>
    );
  }

  return (
    <>
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">
            Pending Registrations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="border-b">
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    Name
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    Email
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    Username
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    Birthday
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    AID
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    Registered
                  </th>
                  <th className="px-4 py-2 text-center font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b last:border-0 hover:bg-muted/50"
                  >
                    <td className="px-4 py-3 font-medium break-words max-w-[160px]">
                      {user.name}
                    </td>
                    <td className="px-4 py-3 text-xs sm:text-sm text-muted-foreground break-all max-w-[200px]">
                      {user.email}
                    </td>
                    <td className="px-4 py-3 text-xs sm:text-sm">
                      {user.username}
                    </td>
                    <td className="px-4 py-3">
                      {user.birthday ? (
                        <span className="text-xs">
                          {new Date(user.birthday).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }
                          )}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">
                          N/A
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {user.aid ? (
                        <span className="inline-flex rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-400">
                          {user.aid}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">
                          N/A
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openApproveModal(user)}
                          disabled={loading === user.id}
                          className="rounded bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => openRejectModal(user)}
                          disabled={loading === user.id}
                          className="rounded bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Approve Confirmation Modal */}
      {showApproveModal !== null && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-lg bg-white dark:bg-gray-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
                <svg
                  className="h-6 w-6 text-green-600 dark:text-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Approve Registration
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Are you sure you want to approve this user? They will receive
                  an email notification and gain access to the system.
                </p>
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3 mb-4 space-y-2">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {selectedUser.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 break-all">
                {selectedUser.email}
              </p>
              {selectedUser.aid && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  AID:{" "}
                  <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                    {selectedUser.aid}
                  </span>
                </p>
              )}
              {selectedUser.birthday && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Birthday:{" "}
                  {new Date(selectedUser.birthday).toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }
                  )}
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
                className="rounded-lg border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 w-full sm:w-auto"
              >
                Cancel
              </button>
              <button
                onClick={() => handleApprove(showApproveModal)}
                disabled={loading === showApproveModal}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 w-full sm:w-auto"
              >
                {loading === showApproveModal ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="h-4 w-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2
                        5.291A7.962 7.962 0 014 12H0c0 3.042
                        1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Approving...
                  </span>
                ) : (
                  "Approve User"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal !== null && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-lg bg-white dark:bg-gray-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                <svg
                  className="h-6 w-6 text-red-600 dark:text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text:white">
                  Reject Registration
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Please provide a reason for rejecting this registration. The
                  user will receive this explanation via email.
                </p>
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3 mb-4 space-y-2">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {selectedUser.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 break-all">
                {selectedUser.email}
              </p>
              {selectedUser.aid && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  AID:{" "}
                  <span className="font-mono font-semibold">
                    {selectedUser.aid}
                  </span>
                </p>
              )}
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Rejection Reason *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Invalid student ID, incorrect information, duplicate registration..."
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 text-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                rows={4}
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
                className="rounded-lg border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 w-full sm:w-auto"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(showRejectModal)}
                disabled={
                  loading === showRejectModal || !rejectionReason.trim()
                }
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 w-full sm:w-auto"
              >
                {loading === showRejectModal ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="h-4 w-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2
                        5.291A7.962 7.962 0 014 12H0c0 3.042
                        1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Rejecting...
                  </span>
                ) : (
                  "Reject User"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
