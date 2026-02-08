"use client";

import * as React from "react";
import { PanelLeftOpen, PanelLeftClose } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------- Context ---------------- */
type SidebarCtx = {
  isOpen: boolean;
  setOpen: (v: boolean) => void;
  toggle: () => void;
};

const SidebarContext = React.createContext<SidebarCtx | undefined>(undefined);

export function SidebarProvider({
  children,
  defaultOpen = true,
}: { children: React.ReactNode; defaultOpen?: boolean }) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem("optiqueue.admin.sidebar.open");
      if (raw === null) return;
      setIsOpen(raw === "1");
    } catch {
      return;
    }
  }, []);

  React.useEffect(() => {
    try {
      localStorage.setItem("optiqueue.admin.sidebar.open", isOpen ? "1" : "0");
    } catch {
      return;
    }
  }, [isOpen]);
  const value = React.useMemo<SidebarCtx>(
    () => ({ isOpen, setOpen: setIsOpen, toggle: () => setIsOpen(v => !v) }),
    [isOpen]
  );
  return (
    <SidebarContext.Provider value={value}>
      <div className="flex">{children}</div>
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used within <SidebarProvider>.");
  return ctx;
}

/* ---------------- Primitives ---------------- */

export function Sidebar({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const { isOpen } = useSidebar();
  return (
    <aside
      className={cn(
        "z-40 h-screen bg-sidebar text-sidebar-foreground border-r transition-[transform,width] duration-200 ease-in-out",
        "fixed top-0 left-0 w-72 md:static md:transform-none",
        isOpen
          ? "translate-x-0 md:w-72"
          : "-translate-x-full md:translate-x-0 md:w-20 md:overflow-hidden",
        className
      )}
      {...props}
    />
  );
}

export const SidebarHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("px-4 py-3", className)} {...props} />
);

export const SidebarContent = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex-1", className)} {...props} />
);

export const SidebarFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("px-4 py-3 border-t", className)} {...props} />
);

export const SidebarGroup = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("mb-4", className)} {...props} />
);

export const SidebarGroupLabel = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("px-2 py-1 text-xs font-semibold text-muted-foreground", className)} {...props} />
);

export const SidebarGroupContent = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("", className)} {...props} />
);

export const SidebarMenu = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLUListElement>) => (
  <ul className={cn("space-y-1", className)} {...props} />
);

export const SidebarMenuItem = ({
  className,
  ...props
}: React.LiHTMLAttributes<HTMLLIElement>) => (
  <li className={cn("", className)} {...props} />
);

type SidebarMenuButtonProps = {
  children: React.ReactNode;
  isActive?: boolean;
  asChild?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

export function SidebarMenuButton({
  children,
  isActive,
  asChild,
  className,
  ...props
}: SidebarMenuButtonProps) {
  const classes = cn(
    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-muted",
    isActive && "bg-primary/10 text-primary ring-1 ring-sidebar-ring",
    className
  );

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      ...props,
      className: cn((children.props as any)?.className, classes),
    });
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

/* ---------------- Trigger (top bar button) ---------------- */

export function SidebarTrigger({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { isOpen, toggle } = useSidebar();
  return (
    <button
      type="button"
      aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
      onClick={toggle}
      className={cn(
        "inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium",
        "hover:bg-accent hover:text-accent-foreground",
        className
      )}
      {...props}
    >
      {isOpen ? (
        <>
          <PanelLeftClose className="h-4 w-4" />
          <span className="hidden sm:inline"></span>
        </>
      ) : (
        <>
          <PanelLeftOpen className="h-4 w-4" />
          <span className="hidden sm:inline"></span>
        </>
      )}
    </button>
  );
}
