"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AddUserPage() {
  const router = useRouter();
  const [counters, setCounters] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Staff");
  const [assignedCounterId, setAssignedCounterId] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    const fetchCounters = async () => {
      const res = await fetch("/api/counters");
      const data = await res.json();
      // ✅ Only keep counters that are not already assigned
      setCounters((data.counters || []).filter((c: any) => !c.userAssigned));
    };
    fetchCounters();
  }, []);

  const handleAdd = async () => {
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, role, assignedCounterId, password }),
      });

      if (res.ok) {
        alert("User added successfully");
        router.push("/users/user");
      } else {
        const error = await res.json();
        alert(error.error || "Failed to add user");
      }
    } catch (err) {
      console.error(err);
      alert("Error adding user");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Add User</h1>

      <div>
        <label className="block font-semibold mb-1">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        />
      </div>

      <div>
        <label className="block font-semibold mb-1">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        />
      </div>

      <div>
        <label className="block font-semibold mb-1">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        />
      </div>

      <div>
        <label className="block font-semibold mb-1">Role</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        >
          <option value="Administrator">Administrator</option>
          <option value="Staff">Staff</option>
        </select>
      </div>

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
