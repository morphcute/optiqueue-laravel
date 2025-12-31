// src/app/admin/layout.tsx
"use client";

import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { HeaderBar } from "@/components/ui/header-bar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <div className="flex min-h-screen w-full">
        {/* Sidebar */}
        {sidebarOpen && <AppSidebar />}

        {/* Main Area */}
        <div className="flex flex-1 flex-col w-full">
          {/* Top Header Bar */}
          <HeaderBar
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen((v) => !v)}
          />

          {/* Page Content */}
          <main className="flex-1 p-6 bg-background text-foreground w-full">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
