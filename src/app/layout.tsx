// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { SessionProvider } from "next-auth/react";
import { auth } from "@/auth";
import Script from "next/script"; // Import Script component


export const metadata: Metadata = {
  title: "OptiQueue",
  description: "Queuing Management System",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <SessionProvider session={session}>
          <ThemeProvider>
  
            {children}
          </ThemeProvider>
        </SessionProvider>
        
      </body>
    </html>
  );
}