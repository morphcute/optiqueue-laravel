"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";

interface User {
  UserID: number;
  Name: string;
  Role: string;
  AssignedCounterID: number;
}

export default function HeaderBar() {
  const [user, setUser] = useState<User | null>(null);
  const [showViews, setShowViews] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const router = useRouter();

  const viewsRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  // ✅ Fetch logged-in user
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        }
      } catch (err) {
        console.error("Failed to fetch user", err);
      }
    };
    fetchUser();
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-12 items-center border-b bg-background/80 backdrop-blur px-4">
      {/* LEFT: Sidebar toggle + Logo */}
      <div className="flex items-center gap-3">
        <SidebarTrigger />
        <span className="font-bold text-lg">OptiQueue</span>
      </div>

      {/* RIGHT: Dropdown menus */}
      <div className="ml-auto flex items-center gap-6">
        {/* Views Dropdown */}
        <div className="relative" ref={viewsRef}>
          <button
            onClick={() => {
              setShowViews(!showViews);
              setShowUserMenu(false);
            }}
            className="text-sm font-medium hover:text-blue-500"
          >
            Views ▾
          </button>
          {showViews && (
            <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-gray-800 shadow-lg rounded border border-gray-300 dark:border-gray-700">
              <button
                onClick={() => {
                  router.push("/users");
                  setShowViews(false);
                }}
                className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Display Users View
              </button>
              <button
                onClick={() => {
                  router.push("/queue");
                  setShowViews(false);
                }}
                className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Display Queue View
              </button>
            </div>
          )}
        </div>

        {/* User Dropdown */}
        <div className="relative" ref={userRef}>
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowViews(false);
            }}
            className="text-sm font-medium hover:text-blue-500"
          >
            {user
              ? `${user.Name} | Counter ${user.AssignedCounterID}`
              : "Loading..."} ▾
          </button>
          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 shadow-lg rounded border border-gray-300 dark:border-gray-700">
              <p className="px-4 py-2 text-sm border-b dark:border-gray-700">
                {user
                  ? `${user.Name} | Counter ${user.AssignedCounterID}`
                  : "Not logged in"}
              </p>
              <button
                onClick={() => router.push("/logout")}
                className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
