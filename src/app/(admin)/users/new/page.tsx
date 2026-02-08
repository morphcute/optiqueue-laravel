"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Eye, EyeOff, UserPlus, X, User, Mail, Lock, Shield, Store, CheckCircle2 } from "lucide-react";

export default function AddUserPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Staff");
  const [counters, setCounters] = useState<any[]>([]);
  const [assignedCounterId, setAssignedCounterId] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const fetchCounters = async () => {
      try {
        const res = await fetch("/api/counters");
        const data = await res.json();

        const available = (data.counters || []).filter(
          (c: any) => !c.assignedUserId
        );
        setCounters(available);
      } catch (err) {
        console.error("Error fetching counters:", err);
        toast.error("Failed to load counters");
      }
    };
    fetchCounters();
  }, []);

  const handleAdd = async () => {
    if (!name || !email || !password) {
      toast.error("Name, email, and password are required");
      return;
    }

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          assignedCounterId,
        }),
      });

      if (res.ok) {
        toast.success("✅ User added successfully");
        setTimeout(() => router.push("/users/user"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to add user");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error adding user");
    }
  };

  const getCounterName = (id: string) => {
    const counter = counters.find(c => String(c.CountersID) === id);
    return counter ? counter.counterName : "";
  };

  return (
    <div className="w-full motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
      <Toaster position="top-center" />

      <div className="w-full max-w-4xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
              Add User
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create a new user account with permissions
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl">
            <UserPlus className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary">New User</span>
          </div>
        </div>

        {/* Main Form Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 sm:p-8 backdrop-blur-xl transition-all">
          {/* Background Glows */}
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-violet-500/5 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-fuchsia-500/5 blur-3xl" />
          
          <div className="relative z-10 space-y-8">
            {/* User Information */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-white/5">
                <div className="p-2 bg-violet-500/10 rounded-lg">
                  <User className="w-5 h-5 text-violet-500 dark:text-violet-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    User Information
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Personal details and login credentials
                  </p>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {/* Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Name <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                      placeholder="Enter user name"
                    />
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Email <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                      placeholder="user@example.com"
                    />
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Password <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                      placeholder="Create a secure password"
                    />
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-500 pl-1">
                    Minimum 8 characters recommended
                  </p>
                </div>
              </div>
            </div>

            {/* Role & Permissions */}
            <div className="space-y-6 pt-2">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-white/5">
                <div className="p-2 bg-fuchsia-500/10 rounded-lg">
                  <Shield className="w-5 h-5 text-fuchsia-500 dark:text-fuchsia-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Role & Assignment
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Access level and counter assignment
                  </p>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {/* Role */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Role <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50 focus:border-fuchsia-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
                    >
                      <option value="Staff" className="bg-white dark:bg-slate-900">Staff</option>
                      <option value="Administrator" className="bg-white dark:bg-slate-900">Administrator</option>
                    </select>
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                    </div>
                  </div>
                </div>

                {/* Assigned Counter */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Assigned Counter
                  </label>
                  <div className="relative">
                    <select
                      value={assignedCounterId}
                      onChange={(e) => setAssignedCounterId(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50 focus:border-fuchsia-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
                    >
                      <option value="" className="bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400">-- No Counter Assigned --</option>
                      {counters.map((c) => (
                        <option key={c.CountersID} value={c.CountersID} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                          {c.counterName}
                        </option>
                      ))}
                    </select>
                    <Store className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                    </div>
                  </div>
                  {assignedCounterId && (
                    <div className="flex items-center gap-2 mt-2 text-xs text-fuchsia-600 dark:text-fuchsia-400/90 px-3 py-1.5 bg-fuchsia-500/10 border border-fuchsia-500/10 rounded-lg w-fit">
                      <CheckCircle2 className="w-3 h-3" />
                      Selected: {getCounterName(assignedCounterId)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 mt-8 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                onClick={() => router.push("/users/user")}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all font-medium text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                className="w-full sm:w-auto relative group overflow-hidden px-8 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  <span>Add User</span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
