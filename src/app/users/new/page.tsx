"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AddUserPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Staff");
  const [counters, setCounters] = useState<any[]>([]);
  const [assignedCounterId, setAssignedCounterId] = useState("");

  useEffect(() => {
    const fetchCounters = async () => {
      try {
        const res = await fetch("/api/counters");
        const data = await res.json();

        // ✅ Only show counters that are NOT assigned
        const available = (data.counters || []).filter(
          (c: any) => !c.assignedUserId
        );
        setCounters(available);
      } catch (err) {
        console.error("Error fetching counters:", err);
      }
    };
    fetchCounters();
  }, []);

  const handleAdd = async () => {
    if (!name || !email || !password) {
      alert("Name, email, and password are required");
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
        alert("User added successfully");
        router.push("/users/user");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to add user");
      }
    } catch (err) {
      console.error(err);
      alert("Error adding user");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Add User</h1>

      {/* Name */}
      <div>
        <label className="block font-semibold mb-1">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600 truncate"
        />
      </div>

      {/* Email */}
      <div>
        <label className="block font-semibold mb-1">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600 truncate"
        />
      </div>

      {/* Password */}
      <div>
        <label className="block font-semibold mb-1">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600 truncate"
        />
      </div>

      {/* Role */}
      <div>
        <label className="block font-semibold mb-1">Role</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        >
          <option value="Staff">Staff</option>
          <option value="Administrator">Administrator</option>
        </select>
      </div>

      {/* Assigned Counter */}
      <div>
        <label className="block font-semibold mb-1">Assigned Counter</label>
        <select
          value={assignedCounterId}
          onChange={(e) => setAssignedCounterId(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        >
          <option value="">-- Select Counter --</option>
          {counters.map((c) => (
            <option key={c.CountersID} value={c.CountersID}>
              {c.counterName}
            </option>
          ))}
        </select>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleAdd}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Add
        </button>
        <button
          onClick={() => router.push("/users/user")}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
