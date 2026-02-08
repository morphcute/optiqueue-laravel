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
  Monitor,
  ChevronRight,
  MessageCircle,
  LogOut,
  Settings,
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
  useSidebar,
} from "@/components/ui/sidebar";

type SidebarBranding = {
  logoUrl?: string | null;
};

type ChildItem = { title: string; href: string };
type NavItem =
  | { id: string; title: string; href: string; icon: any; roles: string[] }
  | { id: string; title: string; icon: any; items: ChildItem[]; roles: string[] };

type NavGroup = {
  label: string;
  items: NavItem[];
};

// Organized Navigation Groups
const navGroups: NavGroup[] = [
  {
    label: "MAIN",
    items: [
      {
        id: "dash",
        title: "Overview",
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
        title: "Call System",
        icon: Phone,
        roles: ["Staff", "Administrator"],
        items: [
          { title: "Queue Management", href: "/call/queue" },
          { title: "Call Window", href: "/call/window" },
        ],
      },
      {
        id: "usr",
        title: "Users",
        icon: Users,
        roles: ["Administrator"],
        items: [
          { title: "All Users", href: "/users/user" },
          { title: "Banned Users", href: "/users/banned" },
          { title: "Add User", href: "/users/new" },
          { title: "Import Students", href: "/users/import-student-list" },
        ],
      },
    ]
  },
  {
    label: "ADMIN",
    items: [
      {
        id: "dept",
        title: "Departments",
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
        title: "Counters",
        icon: ClipboardList,
        roles: ["Administrator"],
        items: [
          { title: "Counter List", href: "/counter/counters" },
          { title: "Add Counter", href: "/counter/new" },
        ],
      },
      {
        id: "settings",
        title: "Settings",
        icon: Settings,
        roles: ["Administrator"],
        items: [
          { title: "Login Settings", href: "/settings/login" },
          { title: "Log History", href: "/admin/logs" },
        ],
      },
    ]
  },
  {
    label: "ANALYTICS",
    items: [
      {
        id: "graph",
        title: "Statistics",
        icon: BarChart2,
        roles: ["Administrator"],
        items: [
          { title: "Daily Report", href: "/monthly-graph/daily" },
          { title: "Monthly Report", href: "/monthly-graph/monthly" },
        ],
      },
    ]
  },
  {
    label: "MEDIA & DISPLAY",
    items: [
      {
        id: "ads",
        title: "Advertisements",
        icon: Video,
        roles: ["Administrator"],
        items: [
          { title: "Video List", href: "/video-advertisement/list" },
          { title: "Upload Video", href: "/video-advertisement/new" },
        ],
      },
      {
        id: "disp",
        title: "Display Screen",
        icon: Monitor,
        roles: ["Administrator"],
        items: [
          { title: "Layout Settings", href: "/display/layout" },
          { title: "News Ticker", href: "/display/news-flash" },
        ],
      },
    ]
  }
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
  const { isOpen, setOpen: setSidebarOpen } = useSidebar();
  const [unreadCount, setUnreadCount] = useState(0);
  const [branding, setBranding] = useState<SidebarBranding | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/settings/login");
        if (!res.ok) return;
        const data = (await res.json()) as SidebarBranding;
        if (!cancelled) setBranding(data);
      } catch {
        return;
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const logoSrc = branding?.logoUrl?.trim() || "/assets/img/OptiQueue.png";

  // Filter groups based on user role
  const filteredGroups = useMemo(() => {
    return navGroups.map(group => ({
      ...group,
      items: group.items.filter(item => item.roles.includes(user.Role))
    })).filter(group => group.items.length > 0);
  }, [user.Role]);

  const isActive = (href: string) =>
    pathname === href || pathname?.startsWith(href + "/");

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  // Auto-expand sections based on current path, but only one at a time
  useEffect(() => {
    const newOpenSections: Record<string, boolean> = {};
    let foundActive = false;

    // Find which section should be open
    for (const group of filteredGroups) {
      for (const item of group.items) {
        if ("items" in item && item.items.some(c => isActive(c.href))) {
          newOpenSections[item.id] = true;
          foundActive = true;
          break; // Stop after finding the active section (Accordion behavior)
        }
      }
      if (foundActive) break;
    }
    
    // Only update if it's different to prevent loops
    if (Object.keys(newOpenSections).length > 0) {
      setOpenSections(newOpenSections);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, filteredGroups]); // Removed openSections from deps to avoid loops

  // Unread count logic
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

  // Exclusive toggle: opening one closes others
  const toggleSection = (id: string) => {
    if (!isOpen) {
      setSidebarOpen(true);
      setOpenSections({ [id]: true }); // Open only this one
      return;
    }
    
    setOpenSections((prev) => {
      const isCurrentlyOpen = prev[id];
      if (isCurrentlyOpen) {
        return {}; // Close if clicking the open one
      }
      return { [id]: true }; // Open this one, close others
    });
  };

  const handleLogout = async () => {
    window.location.href = "/api/auth/signout"; 
  };

  const userId = user.UserID;
  const counterId = user.CounterID || 1;

  return (
    <Sidebar className="bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <SidebarHeader className={`flex transition-all duration-300 ease-in-out border-b border-sidebar-border/50 ${isOpen ? "h-48 flex-col justify-center py-6" : "h-16 items-center px-4"}`}>
        <Link href="/dashboard" className={`flex items-center gap-3 group w-full ${isOpen ? "flex-col" : "justify-center"}`}>
          <div 
            className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary ring-1 ring-primary/20 group-hover:ring-primary/40 transition-all duration-300 ${
              isOpen ? "w-40 h-40 shadow-lg shadow-primary/10" : "w-9 h-9"
            }`}
          >
             <img 
               src={logoSrc} 
               alt="Logo" 
               className={`object-contain transition-all duration-300 ${
                 isOpen ? "w-36 h-36" : "w-5 h-5"
               }`} 
             />
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-4 py-2 scrollbar-none">
        {filteredGroups.map((group, index) => (
          <SidebarGroup key={group.label} className={index > 0 ? "mt-6" : ""}>
            {isOpen && (
              <SidebarGroupLabel className="px-2 mb-2 text-xs font-bold text-muted-foreground/70 uppercase tracking-wider">
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  if ("href" in item) {
                    const active = isActive(item.href);
                    const isChatItem = item.id === "chat";
                    
                    return (
                      <SidebarMenuItem key={item.id}>
                        <Link href={item.href} className="block">
                          <div
                            title={!isOpen ? item.title : undefined}
                            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200
                              ${active 
                                ? "bg-primary/10 text-primary" 
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                              }
                              ${!isOpen && "justify-center px-2"}
                            `}
                          >
                            <item.icon className={`w-5 h-5 ${active ? "text-primary" : ""}`} />
                            
                            {isOpen && <span className="flex-1">{item.title}</span>}
                            
                            {isOpen && isChatItem && unreadCount > 0 && (
                              <Badge variant="destructive" className="h-5 px-1.5 rounded-full">
                                {unreadCount > 99 ? "99+" : unreadCount}
                              </Badge>
                            )}
                          </div>
                        </Link>
                      </SidebarMenuItem>
                    );
                  }

                  const expanded = !!openSections[item.id];
                  const sectionActive = item.items.some((c) => isActive(c.href));

                  return (
                    <SidebarMenuItem key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggleSection(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200
                          ${sectionActive 
                            ? "text-foreground bg-muted/50" 
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          }
                          ${!isOpen && "justify-center px-2"}
                        `}
                      >
                        <item.icon className={`w-5 h-5 ${sectionActive ? "text-primary" : ""}`} />
                        
                        {isOpen && (
                          <>
                            <span className="flex-1 text-left">{item.title}</span>
                            <ChevronRight
                              className={`w-4 h-4 transition-transform duration-200 ${
                                expanded ? "rotate-90" : ""
                              }`}
                            />
                          </>
                        )}
                      </button>

                      {isOpen && (
                        <div
                          className={`overflow-hidden transition-all duration-300 ease-in-out ${
                            expanded ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
                          }`}
                        >
                          <ul className="pl-9 pr-2 py-1 space-y-1">
                            {item.items.map((child) => {
                              const active = isActive(child.href);
                              const isWindow = child.href === "/call/window";
                              
                              if (isWindow) {
                                return (
                                  <li key={child.href}>
                                    <button
                                      type="button"
                                      onClick={() => router.push(`/call/window?userid=${userId}&counterid=${counterId}`)}
                                      className={`block w-full text-left px-2 py-1.5 rounded-md text-xs font-medium transition-colors
                                        ${active 
                                          ? "text-primary bg-primary/5" 
                                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                        }
                                      `}
                                    >
                                      {child.title}
                                    </button>
                                  </li>
                                );
                              }

                              return (
                                <li key={child.href}>
                                  <Link
                                    href={child.href}
                                    className={`block px-2 py-1.5 rounded-md text-xs font-medium transition-colors
                                      ${active 
                                        ? "text-primary bg-primary/5" 
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                      }
                                    `}
                                  >
                                    {child.title}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        {isOpen ? (
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        ) : (
          <button
            onClick={handleLogout}
            className="flex items-center justify-center w-full p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}