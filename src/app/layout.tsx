import type { Metadata } from "next";
import "./globals.css";

import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { ThemeProvider } from "@/components/ui/theme-provider"; // your wrapper for next-themes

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
              <AppSidebar />
              <div className="flex min-h-screen flex-1 flex-col">
                {/* Top bar – single source of truth for the toggle */}
                <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b bg-background/80 backdrop-blur px-4">
                  <SidebarTrigger />
                  <span className="font-semibold"></span>
                </header>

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
