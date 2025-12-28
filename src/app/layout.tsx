import type { Metadata } from "next";
import "./globals.css";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { HeaderBar } from "@/components/ui/header-bar";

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
            <div className="flex min-h-screen w-full">
              {/* Sidebar */}
              <AppSidebar />

              {/* Main Area */}
              <div className="flex flex-1 flex-col w-full">
                {/* Top Header Bar */}
                <HeaderBar />

                {/* Page Content */}
                <main className="flex-1 p-6 bg-background text-foreground w-full">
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
