"use client";

import { useRouter } from "next/navigation";
import { Search, MoreVertical, Edit, Key, ShieldAlert, Trash2, Eye, EyeOff, Save, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";

interface UserRow {
  UserID: number;
  Name: string;
  Username: string;
  Email: string;
  Role: string;
  AssignedCounterName?: string | null;
  status: "Active" | "Inactive" | string;
}

export default function UserTable({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Modals state
  const [showPasswordModal, setShowPasswordModal] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return users.filter((row) => {
      if (!s) return true;
      return [row.Name, row.Username, row.Email].some((field) =>
        field?.toLowerCase().includes(s),
      );
    });
  }, [users, search]);

  const initials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    const first = parts[0]?.[0] ?? "";
    const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
    return (first + last).toUpperCase();
  };

  const handleDelete = async (userId: number) => {
    const adminPassword = prompt("Enter Administrator password to confirm deletion:");
    if (!adminPassword) return;

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      });
      if (res.ok) {
        toast.success("User deleted");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to delete user");
      }
    } catch (err) {
      toast.error("Error deleting user");
    }
  };

  const handleUnverify = async (user: UserRow) => {
    if (!confirm(`Are you sure you want to mark ${user.Name} as Unverified (Inactive)?`)) return;

    try {
      // Fetch current user details first to send required fields
      const detailRes = await fetch(`/api/users/${user.UserID}`);
      const detailData = await detailRes.json();
      
      if (!detailRes.ok) throw new Error("Failed to fetch user details");
      const currentUser = detailData.user;

      const res = await fetch(`/api/users/${user.UserID}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: currentUser.Name,
          username: currentUser.Username,
          email: currentUser.Email,
          role: currentUser.Role,
          status: "Inactive", // Update status
          isSuspended: true, // Also suspend
          forcePasswordChange: true, // Bypass password check
        }),
      });

      if (res.ok) {
        toast.success("User marked as unverified");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update user");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error updating user status");
    }
  };

  const handleChangePassword = async (userId: number) => {
    if (!newPassword.trim()) {
      toast.error("Password cannot be empty");
      return;
    }

    setLoading(true);
    try {
      // We need to fetch current user data to satisfy the PUT requirement for other fields
      const detailRes = await fetch(`/api/users/${userId}`);
      const detailData = await detailRes.json();
      
      if (!detailRes.ok) throw new Error("Failed to fetch user details");
      const currentUser = detailData.user;

      const res = await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: currentUser.Name,
          username: currentUser.Username,
          email: currentUser.Email,
          role: currentUser.Role,
          newPassword: newPassword,
          forcePasswordChange: true, // Bypass old password check
        }),
      });

      if (res.ok) {
        toast.success("Password changed successfully");
        setShowPasswordModal(null);
        setNewPassword("");
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to change password");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error changing password");
    } finally {
      setLoading(false);
    }
  };

  if (!users || users.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <p className="text-lg font-medium">No users available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users..."
            className="w-full h-10 rounded-xl border border-border bg-background pl-10 pr-16 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex pointer-events-none">
            <span className="inline-flex h-5 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </span>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          Showing {filtered.length} of {users.length}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm" ref={menuRef}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Name</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Email</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Role</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Assigned Counter</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((user) => (
                <tr
                  key={user.UserID}
                  className="group hover:bg-muted/50 transition-colors bg-card"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary border border-primary/20">
                        {initials(user.Name)}
                      </div>
                      <div>
                        <div className="font-medium text-foreground">{user.Name}</div>
                        <div className="text-xs text-muted-foreground">{user.Username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {user.Email}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center rounded-full bg-indigo-500/10 px-2 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 ring-1 ring-inset ring-indigo-500/20">
                      {user.Role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {user.AssignedCounterName ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
                        {user.AssignedCounterName}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        user.status === "Active"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20"
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === user.UserID ? null : user.UserID);
                        }}
                        className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-all"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {openMenuId === user.UserID && (
                        <div className="absolute right-0 top-full mt-1 w-48 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg z-50 animate-in fade-in zoom-in-95 duration-200">
                          <div className="p-1">
                            <button
                              onClick={() => router.push(`/users/edit/${user.UserID}`)}
                              className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent hover:text-accent-foreground transition-colors text-left"
                            >
                              <Edit className="h-4 w-4" />
                              Edit User
                            </button>
                            <button
                              onClick={() => {
                                setShowPasswordModal(user.UserID);
                                setOpenMenuId(null);
                              }}
                              className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent hover:text-accent-foreground transition-colors text-left"
                            >
                              <Key className="h-4 w-4" />
                              Change Password
                            </button>
                            <button
                              onClick={() => handleUnverify(user)}
                              className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent hover:text-accent-foreground transition-colors text-left"
                            >
                              <ShieldAlert className="h-4 w-4" />
                              Mark as Unverified
                            </button>
                            <div className="h-px bg-border my-1" />
                            <button
                              onClick={() => handleDelete(user.UserID)}
                              className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-red-500/10 text-red-600 dark:text-red-400 transition-colors text-left"
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Change Password</h3>
              <button
                onClick={() => {
                  setShowPasswordModal(null);
                  setNewPassword("");
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-foreground mb-2">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background p-2.5 pr-10 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setShowPasswordModal(null);
                  setNewPassword("");
                }}
                disabled={loading}
                className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-accent transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleChangePassword(showPasswordModal!)}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors flex items-center gap-2"
              >
                {loading && <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                Save Password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
