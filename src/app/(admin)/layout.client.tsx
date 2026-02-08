// src/app/(admin)/layout.client.tsx
"use client";

import type { User } from "@prisma/client";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { HeaderBar } from "@/components/ui/header-bar";

type Props = {
  children: React.ReactNode;
  currentUser: User;
};

export default function AdminLayoutClient({ children, currentUser }: Props) {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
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
          <HeaderBar currentUser={currentUser} />
          <main className="flex-1 w-full bg-background text-foreground transition-colors duration-300">
            <div className="mx-auto w-full max-w-[1600px] px-4 md:px-6 py-6">
              <div className="min-h-[calc(100vh-4rem)]">{children}</div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
