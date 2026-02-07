// src/components/ui/app-sidebar.tsx - ULTRA REFINED 2026
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Phone,
  GraduationCap,
  Briefcase,
  ClipboardList,
  Users,
  BarChart2,
  Video,
  Monitor,
  ChevronRight,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

type ChildItem = { title: string; href: string };
type NavItem =
  | { id: string; title: string; href: string; icon: any; roles: string[] }
  | { id: string; title: string; icon: any; items: ChildItem[]; roles: string[] };

const nav: NavItem[] = [
  {
    id: "dash",
    title: "Dashboard",
    href: "/dashboard",
    icon: Home,
    roles: ["Administrator", "Staff"],
  },
  {
    id: "chat",
    title: "Support Chat",
    href: "/chat",
    icon: MessageCircle,
    roles: ["Administrator", "Staff"],
  },
  {
    id: "call",
    title: "Call",
    icon: Phone,
    roles: ["Staff", "Administrator"],
    items: [
      { title: "Queue", href: "/call/queue" },
      { title: "Call Window", href: "/call/window" },
    ],
  },
  {
    id: "dept",
    title: "Department",
    icon: GraduationCap,
    roles: ["Administrator"],
    items: [
      { title: "Department List", href: "/department/departments" },
      { title: "Add Department", href: "/department/new" },
    ],
  },
  {
    id: "svc",
    title: "Services",
    icon: Briefcase,
    roles: ["Administrator"],
    items: [
      { title: "Services List", href: "/services/service" },
      { title: "Add Service", href: "/services/new" },
    ],
  },
  {
    id: "ctr",
    title: "Counter",
    icon: ClipboardList,
    roles: ["Administrator"],
    items: [
      { title: "Counter List", href: "/counter/counters" },
      { title: "Add Counter", href: "/counter/new" },
    ],
  },
  {
    id: "usr",
    title: "Users",
    icon: Users,
    roles: ["Administrator"],
    items: [
      { title: "Users List", href: "/users/user" },
      { title: "Banned Users", href: "/users/banned" },
      { title: "Add Users", href: "/users/new" },
      { title: "Import Student List", href: "/users/import-student-list" },
    ],
  },
  {
    id: "graph",
    title: "Monthly Graph",
    icon: BarChart2,
    roles: ["Administrator"],
    items: [
      { title: "Daily List", href: "/monthly-graph/daily" },
      { title: "Monthly List", href: "/monthly-graph/monthly" },
    ],
  },
  {
    id: "ads",
    title: "Video Advertisement",
    icon: Video,
    roles: ["Administrator"],
    items: [
      { title: "List of Videos", href: "/video-advertisement/list" },
      { title: "Add Video", href: "/video-advertisement/new" },
    ],
  },
  {
    id: "disp",
    title: "Display",
    icon: Monitor,
    roles: ["Administrator"],
    items: [
      { title: "Display Layout", href: "/display/layout" },
      { title: "News Flash", href: "/display/news-flash" },
    ],
  },
];

type AppSidebarProps = {
  user: {
    UserID: number;
    FullName: string;
    Email: string;
    Role: string;
    CounterID?: number;
  };
};

export function AppSidebar({ user }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);

  const filteredNav = useMemo(
    () => nav.filter((item) => item.roles.includes(user.Role)),
    [user.Role],
  );

  const isActive = (href: string) =>
    pathname === href || pathname?.startsWith(href + "/");

  const autoOpenIds = useMemo(() => {
    const ids = new Set<string>();
    filteredNav.forEach((item) => {
      if ("items" in item && item.items.some((c) => isActive(c.href))) {
        ids.add(item.id);
      }
    });
    return ids;
  }, [pathname, filteredNav]);

  const [open, setOpen] = useState<Record<string, boolean>>({});
  
  useEffect(() => {
    if (autoOpenIds.size) {
      setOpen((prev) => {
        const next = { ...prev };
        autoOpenIds.forEach((id) => {
          next[id] = true;
        });
        return next;
      });
    }
  }, [autoOpenIds]);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const res = await fetch("/api/chat/conversations");
        if (res.ok) {
          const conversations = await res.json();
          const total = conversations.reduce(
            (sum: number, conv: any) => sum + (conv._count?.messages || 0),
            0
          );
          setUnreadCount(total);
        }
      } catch (error) {
        console.error("Error fetching unread count:", error);
      }
    };

    if (user.Role === "Staff" || user.Role === "Administrator") {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [user.Role]);

  const toggleSection = (id: string) =>
    setOpen((s) => ({ ...s, [id]: !s[id] }));

  const userId = user.UserID;
  const counterId = user.CounterID || 1;

  return (
    <Sidebar className="bg-sidebar/98 backdrop-blur-xl text-sidebar-foreground border-r border-border/40">
      <SidebarHeader>
        {/* Premium Logo Card */}
        <div className="px-3 pt-4 pb-3">
          <Link href="/dashboard" className="group block">
            <div className="relative">
              {/* Animated glow */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-primary/10 to-transparent rounded-xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
              
              <div className="relative bg-gradient-to-br from-background via-background/95 to-background/90 backdrop-blur-sm rounded-xl p-2.5 border border-border/60 group-hover:border-primary/40 transition-all duration-300 group-hover:scale-[1.01] shadow-lg">
                <Image
                  src="/assets/img/OptiQueue.png"
                  alt="OptiQueue"
                  width={320}
                  height={320}
                  className="rounded-lg"
                />
              </div>
            </div>
          </Link>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2.5 py-1">
        <SidebarGroup>
          {/* Modern Section Label */}
          <SidebarGroupLabel className="px-3 py-2 mb-1 flex items-center gap-2">
            <div className="p-1 bg-primary/10 rounded-md">
              <Sparkles className="w-3 h-3 text-primary" />
            </div>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              Navigation
            </span>
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {filteredNav.map((item) => {
                if ("href" in item) {
                  const active = isActive(item.href);
                  const isChatItem = item.id === "chat";
                  
                  return (
                    <SidebarMenuItem key={item.id}>
                      <Link href={item.href} className="block">
                        <div
                          className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300
                            ${
                              active
                                ? "bg-gradient-to-r from-primary/15 via-primary/10 to-transparent text-primary shadow-lg shadow-primary/5 scale-[1.01]"
                                : "text-sidebar-foreground hover:bg-accent/60 hover:text-foreground hover:scale-[1.01]"
                            }`}
                        >
                          {/* Active gradient indicator */}
                          {active && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 bg-gradient-to-b from-primary via-primary to-primary/50 rounded-r-full shadow-lg shadow-primary/50" />
                          )}
                          
                          {/* Icon with colored background */}
                          <div className={`relative flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-300 ${
                            active 
                              ? "bg-primary/20 shadow-md shadow-primary/20" 
                              : "bg-muted/60 group-hover:bg-primary/10 group-hover:shadow-md group-hover:shadow-primary/10"
                          }`}>
                            <item.icon
                              className={`h-4 w-4 transition-all duration-300 ${
                                active
                                  ? "text-primary scale-110"
                                  : "text-muted-foreground group-hover:text-primary group-hover:scale-110"
                              }`}
                            />
                            {isChatItem && unreadCount > 0 && (
                              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border border-sidebar"></span>
                              </span>
                            )}
                          </div>
                          
                          <span className="flex-1">{item.title}</span>
                          
                          {isChatItem && unreadCount > 0 && (
                            <Badge 
                              variant="destructive" 
                              className="h-5 min-w-5 px-1.5 text-[10px] font-bold rounded-full shadow-lg shadow-red-500/40"
                            >
                              <span className="animate-pulse">
                                {unreadCount > 99 ? "99+" : unreadCount}
                              </span>
                            </Badge>
                          )}
                        </div>
                      </Link>
                    </SidebarMenuItem>
                  );
                }

                const expanded = !!open[item.id];
                const sectionActive = item.items.some((c) => isActive(c.href));

                return (
                  <SidebarMenuItem key={item.id} className="space-y-0.5">
                    {/* Parent Button */}
                    <button
                      type="button"
                      onClick={() => toggleSection(item.id)}
                      aria-expanded={expanded}
                      className={`group w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300
                        ${
                          sectionActive || expanded
                            ? "bg-gradient-to-r from-primary/15 via-primary/10 to-transparent text-primary"
                            : "text-sidebar-foreground hover:bg-accent/60 hover:text-foreground hover:scale-[1.01]"
                        }`}
                    >
                      {/* Icon with colored background */}
                      <div className={`flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-300 ${
                        sectionActive || expanded
                          ? "bg-primary/20 shadow-md shadow-primary/20" 
                          : "bg-muted/60 group-hover:bg-primary/10 group-hover:shadow-md group-hover:shadow-primary/10"
                      }`}>
                        <item.icon
                          className={`h-4 w-4 transition-all duration-300 ${
                            sectionActive || expanded
                              ? "text-primary scale-110"
                              : "text-muted-foreground group-hover:text-primary group-hover:scale-110"
                          }`}
                        />
                      </div>
                      
                      <span className="flex-1 text-left">{item.title}</span>
                      
                      <ChevronRight
                        className={`h-4 w-4 transition-all duration-300 ${
                          expanded
                            ? "rotate-90 text-primary"
                            : "text-muted-foreground group-hover:text-primary"
                        }`}
                      />
                    </button>

                    {/* Collapsible Children */}
                    <div
                      className={`grid transition-all duration-300 ease-in-out ${
                        expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <ul className="overflow-hidden pl-12 pr-2 py-0.5 space-y-0.5">
                        {item.items.map((child) => {
                          const active = isActive(child.href);

                          if (child.href === "/call/window") {
                            return (
                              <li key={child.href}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    router.push(
                                      `/call/window?userid=${userId}&counterid=${counterId}`,
                                    )
                                  }
                                  className={`group w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 text-left
                                    ${
                                      active
                                        ? "bg-primary/10 text-primary"
                                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground hover:translate-x-0.5"
                                    }`}
                                >
                                  <div className={`w-1 h-1 rounded-full transition-all duration-200 ${
                                    active 
                                      ? "bg-primary w-1.5 h-1.5 shadow-md shadow-primary/50" 
                                      : "bg-muted-foreground/40 group-hover:bg-primary group-hover:w-1.5 group-hover:h-1.5"
                                  }`} />
                                  <span>{child.title}</span>
                                </button>
                              </li>
                            );
                          }

                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                className={`group flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200
                                  ${
                                    active
                                      ? "bg-primary/10 text-primary"
                                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground hover:translate-x-0.5"
                                  }`}
                              >
                                <div className={`w-1 h-1 rounded-full transition-all duration-200 ${
                                  active 
                                    ? "bg-primary w-1.5 h-1.5 shadow-md shadow-primary/50" 
                                    : "bg-muted-foreground/40 group-hover:bg-primary group-hover:w-1.5 group-hover:h-1.5"
                                }`} />
                                <span>{child.title}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/40 bg-gradient-to-b from-background/50 to-background/80 backdrop-blur-sm">
        <div className="px-4 py-3">
          <div className="flex items-center justify-center gap-1.5 text-xs">
            <span className="text-muted-foreground">©</span>
            <span className="text-muted-foreground">{new Date().getFullYear()}</span>
            <span className="font-bold bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent">
              OptiQueue
            </span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}