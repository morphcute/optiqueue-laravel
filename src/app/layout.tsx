import type { Metadata } from "next";
import "./globals.css";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { ThemeProvider } from "@/components/ui/theme-provider";
import HeaderBar from "@/components/ui/header-bar"; // 👈 Client Component

export const metadata: Metadata = {
  title: "OptiQueue",
  description: "Queuing Management System",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          <SidebarProvider defaultOpen={true}>
            <div className="flex">
              {/* Sidebar */}
              <AppSidebar />

              {/* Main Area */}
              <div className="flex min-h-screen flex-1 flex-col">
                {/* Top Header */}
                <HeaderBar />

                {/* Page Content */}
                <main className="flex-1 p-6 bg-background text-foreground">
                  {children}
                </main>
              </div>
            </div>
          </SidebarProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
