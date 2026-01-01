// src/components/ui/app-sidebar.tsx
"use client";

import Link from "next/link";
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
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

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
    roles: ["Administrator", "Staff"] // Both can access
  },
  {
    id: "call",
    title: "Call",
    icon: Phone,
    roles: ["Staff", "Administrator"], // Both Staff and Admin
    items: [
      { title: "Queue", href: "/call/queue" },
      { title: "Call Window", href: "/call/window" },
    ],
  },
  {
    id: "dept",
    title: "Department",
    icon: GraduationCap,
    roles: ["Administrator"], // Only Admin
    items: [
      { title: "Department List", href: "/department/departments" },
      { title: "Add Department", href: "/department/new" },
    ],
  },
  {
    id: "svc",
    title: "Services",
    icon: Briefcase,
    roles: ["Administrator"], // Only Admin
    items: [
      { title: "Services List", href: "/services/service" },
      { title: "Add Service", href: "/services/new" },
    ],
  },
  {
    id: "ctr",
    title: "Counter",
    icon: ClipboardList,
    roles: ["Administrator"], // Only Admin
    items: [
      { title: "Counter List", href: "/counter/counters" },
      { title: "Add Counter", href: "/counter/new" },
    ],
  },
  {
    id: "usr",
    title: "Users",
    icon: Users,
    roles: ["Administrator"], // Only Admin
    items: [
      { title: "Users List", href: "/users/user" },
      { title: "Add Users", href: "/users/new" },
    ],
  },
  {
    id: "graph",
    title: "Monthly Graph",
    icon: BarChart2,
    roles: ["Administrator"], // Only Admin
    items: [
      { title: "Daily List", href: "/monthly-graph/daily" },
      { title: "Monthly List", href: "/monthly-graph/monthly" },
    ],
  },
  {
    id: "ads",
    title: "Video Advertisement",
    icon: Video,
    roles: ["Administrator"], // Only Admin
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

  // Filter navigation based on user role
  const filteredNav = useMemo(() => {
    return nav.filter((item) => item.roles.includes(user.Role));
  }, [user.Role]);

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

  const toggleSection = (id: string) =>
    setOpen((s) => ({ ...s, [id]: !s[id] }));

  // Use real user data
  const userId = user.UserID;
  const counterId = user.CounterID || 1;

  return (
    <Sidebar className="bg-sidebar text-sidebar-foreground">
      <SidebarHeader>
        <div className="px-3 pt-4 pb-3 flex items-center justify-between gap-2">
          <div className="text-2xl font-extrabold tracking-tight">
            OptiQueue
          </div>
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
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition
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
                          <item.icon
                            className={`h-4 w-4 shrink-0 ${
                              active
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-primary"
                            }`}
                          />
                          <span>{item.title}</span>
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

                          // special case: Call Window -> push with query params
                          if (child.href === "/call/window") {
                            return (
                              <li key={child.href}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    router.push(
                                      `/call/window?userid=${userId}&counterid=${counterId}`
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

                          // default child link
                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text[13px] transition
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