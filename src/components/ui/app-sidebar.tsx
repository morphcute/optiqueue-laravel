// src/components/ui/app-sidebar.tsx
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
  Circle,
  ChevronDown,
  MessageCircle,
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
  SidebarMenuButton,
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
    { title: "Add Users", href: "/users/new" },
    { title: "Import Student List", href: "/users/import-student-list" }, // ✅ new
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
      { title: "Display Layout", href: "/video-advertisement/layout" },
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

  // Fetch unread message count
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

    // Only fetch if user is Staff or Administrator
    if (user.Role === "Staff" || user.Role === "Administrator") {
      fetchUnreadCount();
      // Refresh every 30 seconds
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [user.Role]);

  const toggleSection = (id: string) =>
    setOpen((s) => ({ ...s, [id]: !s[id] }));

  const userId = user.UserID;
  const counterId = user.CounterID || 1;

  return (
    <Sidebar className="bg-sidebar text-sidebar-foreground">
      <SidebarHeader>
        <div className="px-3 pt-4 pb-3 flex items-center justify-between gap-2">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Image
              src="/assets/img/OptiQueue.png"
              alt="OptiQueue"
              width={320}
              height={320}
              className="rounded-md"
            />
          </Link>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup className="mt-2">
          <SidebarGroupLabel className="px-2 text-xs font-semibold text-muted-foreground">
            Menu
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {filteredNav.map((item) => {
                if ("href" in item) {
                  const active = isActive(item.href);
                  const isChatItem = item.id === "chat";
                  
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition relative
                          ${
                            active
                              ? "bg-primary/10 text-primary ring-1 ring-sidebar-ring"
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary"
                          }`}
                      >
                        <Link
                          href={item.href}
                          className="flex items-center gap-3 w-full"
                        >
                          <div className="relative">
                            <item.icon
                              className={`h-4 w-4 shrink-0 ${
                                active
                                  ? "text-primary"
                                  : "text-muted-foreground group-hover:text-primary"
                              }`}
                            />
                            {isChatItem && unreadCount > 0 && (
                              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500 border-2 border-sidebar animate-pulse" />
                            )}
                          </div>
                          <span className="flex-1">{item.title}</span>
                          {isChatItem && unreadCount > 0 && (
                            <Badge 
                              variant="destructive" 
                              className="h-5 min-w-5 px-1 text-xs font-bold animate-pulse"
                            >
                              {unreadCount > 99 ? "99+" : unreadCount}
                            </Badge>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                }

                const expanded = !!open[item.id];
                const sectionActive =
                  expanded || item.items.some((c) => isActive(c.href));

                return (
                  <SidebarMenuItem key={item.id} className="mt-1">
                    <button
                      type="button"
                      onClick={() => toggleSection(item.id)}
                      aria-expanded={expanded}
                      className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold transition
                        ${
                          sectionActive
                            ? "text-primary"
                            : "text-muted-foreground hover:text-primary"
                        }`}
                    >
                      <span className="flex items-center gap-3">
                        <item.icon
                          className={`h-4 w-4 shrink-0 ${
                            sectionActive
                              ? "text-primary"
                              : "text-muted-foreground"
                          }`}
                        />
                        {item.title}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          expanded
                            ? "rotate-180 text-primary"
                            : "text-muted-foreground"
                        }`}
                      />
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows] duration-200 ease-in-out ${
                        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <ul className="overflow-hidden pl-9 py-1 space-y-1">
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
                                  className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition w-full text-left
                                    ${
                                      active
                                        ? "bg-primary/10 text-primary ring-1 ring-sidebar-ring"
                                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary"
                                    }`}
                                >
                                  <Circle
                                    className={`h-3 w-3 ${
                                      active
                                        ? "text-primary"
                                        : "text-muted-foreground group-hover:text-primary"
                                    }`}
                                  />
                                  <span className="font-medium tracking-wide">
                                    {child.title}
                                  </span>
                                </button>
                              </li>
                            );
                          }

                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition
                                  ${
                                    active
                                      ? "bg-primary/10 text-primary ring-1 ring-sidebar-ring"
                                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-primary"
                                  }`}
                              >
                                <Circle
                                  className={`h-3 w-3 ${
                                    active
                                      ? "text-primary"
                                      : "text-muted-foreground group-hover:text-primary"
                                  }`}
                                />
                                <span className="font-medium tracking-wide">
                                  {child.title}
                                </span>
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

      <SidebarFooter className="border-t bg-sidebar">
        <div className="px-3 py-2 text-xs text-muted-foreground text-center">
          © {new Date().getFullYear()} OptiQueue
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}