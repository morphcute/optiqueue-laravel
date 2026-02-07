"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Eye, EyeOff, Save, X, Trash2 } from "lucide-react";

export default function EditUserPage() {
  const router = useRouter();
  const { id } = useParams() as { id: string };

  const [user, setUser] = useState<any>(null);
  const [counters, setCounters] = useState<any[]>([]);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/users/${id}`);
        if (!res.ok) throw new Error("Failed to fetch user");
        const data = await res.json();
        setUser(data.user);

        const resCounters = await fetch("/api/counters");
        const dataCounters = await resCounters.json();

        const available = (dataCounters.counters || []).filter(
          (c: any) =>
            !c.assignedUser || c.CountersID === data.user.AssignedCounterID
        );
        setCounters(available || []);
      } catch (err) {
        console.error("Error fetching data:", err);
        toast.error("Failed to load user data");
      }
    };
    fetchData();
  }, [id]);

  const handleUpdate = async () => {
    if (!oldPassword.trim()) {
      toast.error("You must enter your old password to update.");
      return;
    }

    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: user.Name,
          username: user.Username,
          email: user.Email,
          role: user.Role,
          assignedCounterId: user.AssignedCounterID,
          oldPassword,
          newPassword: newPassword || null,
          isSuspended: user.is_suspended,
          suspendedUntil: user.suspended_until,
        }),
      });

      if (res.ok) {
        toast.success("User updated successfully");
        router.push("/users/user");
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update user");
      }
    } catch (err) {
      console.error("Error updating user:", err);
      toast.error("Error updating user");
    }
  };

  const confirmDelete = async () => {
    if (!adminPassword.trim()) {
      toast.error("Administrator password required");
      return;
    }
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      });

      if (res.ok) {
        toast.success("User deleted successfully");
        router.push("/users/user");
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to delete user");
      }
    } catch (err) {
      console.error("Error deleting user:", err);
      toast.error("Error deleting user");
    } finally {
      setShowDeleteModal(false);
      setAdminPassword("");
    }
  };

  if (!user)
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Edit User
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Update user information and permissions
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          {/* User Information Section */}
          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                User Information
              </h2>

              <div className="space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={user.Name || ""}
                    onChange={(e) =>
                      setUser({ ...user, Name: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="Enter user name"
                  />
                </div>

                {/* Username */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Username <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={user.Username || ""}
                    onChange={(e) =>
                      setUser({ ...user, Username: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="Enter username"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Email <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="email"
                    value={user.Email || ""}
                    onChange={(e) =>
                      setUser({ ...user, Email: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="user@example.com"
                  />
                </div>

                {/* Role */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Role <span className="text-destructive">*</span>
                  </label>
                  <select
                    value={user.Role || ""}
                    onChange={(e) =>
                      setUser({ ...user, Role: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                  >
                    <option value="Administrator">Administrator</option>
                    <option value="Staff">Staff</option>
                  </select>
                </div>

                {/* Assigned Counter */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Assigned Counter
                  </label>
                  <select
                    value={user.AssignedCounterID || ""}
                    onChange={(e) =>
                      setUser({
                        ...user,
                        AssignedCounterID: e.target.value,
                      })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                  >
                    <option value="">-- No Counter Assigned --</option>
                    {counters.map((c) => (
                      <option key={c.CountersID} value={c.CountersID}>
                        {c.counterName}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    Optional: Assign a counter to this user
                  </p>
                </div>
              </div>
            </div>

            {/* Suspension Status */}
            <div className="pt-2 sm:pt-4">
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                Account Status
              </h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-input rounded-lg bg-background">
                  <div>
                    <h3 className="text-sm font-medium text-foreground">Suspend User</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Temporarily disable this user's account access
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={user.is_suspended || false}
                      onChange={(e) =>
                        setUser({ ...user, is_suspended: e.target.checked })
                      }
                    />
                    <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-destructive"></div>
                  </label>
                </div>

                {user.is_suspended && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Suspended Until <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={
                        user.suspended_until
                          ? new Date(user.suspended_until).toISOString().slice(0, 16)
                          : ""
                      }
                      onChange={(e) =>
                        setUser({ ...user, suspended_until: e.target.value })
                      }
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      The user will be automatically reactivated after this date
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Security Section */}
            <div className="pt-2 sm:pt-4">
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                Security & Password
              </h2>

              <div className="space-y-4">
                {/* Old Password */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Current Password{" "}
                    <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showOldPassword ? "text" : "password"}
                      placeholder="Enter your current password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 pr-10 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPassword(!showOldPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showOldPassword ? (
                        <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" />
                      ) : (
                        <Eye className="w-4 h-4 sm:w-5 sm:h-5" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Required to save any changes
                  </p>
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      placeholder="Leave blank to keep current password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 pr-10 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" />
                      ) : (
                        <Eye className="w-4 h-4 sm:w-5 sm:h-5" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Optional: Set a new password for this user
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 bg-muted/30 border-t border-border rounded-b-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors font-medium text-sm sm:text-base"
            >
              <Trash2 className="w-4 h-4" />
              Delete User
            </button>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                onClick={() => router.push("/users/user")}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base"
              >
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50 px-3">
          <div className="bg-card border border-border rounded-lg shadow-2xl w-full max-w-md">
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-destructive/10 rounded-full">
                  <Trash2 className="w-5 h-5 sm:w-6 sm:h-6 text-destructive" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-semibold text-foreground">
                    Delete User?
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <div className="mb-4 sm:mb-5">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Administrator Password{" "}
                  <span className="text-destructive">*</span>
                </label>
                <input
                  type="password"
                  placeholder="Enter admin password to confirm"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm"
                  autoFocus
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setAdminPassword("");
                  }}
                  className="px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 sm:px-5 py-2.5 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors font-medium text-sm"
                >
                  Delete User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
