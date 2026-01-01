// src/app/(admin)/layout.client.tsx
"use client";

import type { User } from "@prisma/client";
import type { LoginSettings } from "@/types/login-settings";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { HeaderBar } from "@/components/ui/header-bar";

type Props = {
  children: React.ReactNode;
  currentUser: User;
  loginSettings?: LoginSettings;
};

export default function AdminLayoutClient({
  children,
  currentUser,
  loginSettings,
}: Props) {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
        {/* AppSidebar */}
        <AppSidebar
          user={{
            UserID: currentUser.UserID,
            FullName: currentUser.Name,
            Email: currentUser.Email,
            Role: currentUser.Role,
            CounterID: currentUser.AssignedCounterID || undefined,
          }}
        />

        <div className="flex flex-1 flex-col w-full">
          {/* HeaderBar */}
          <HeaderBar
            currentUser={currentUser}
            loginSettings={loginSettings}
          />

          {/* Main Content */}
          <main className="flex-1 p-6 bg-background text-foreground w-full">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}