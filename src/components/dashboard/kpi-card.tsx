// NO "use client" here

import * as React from "react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type Accent = "emerald" | "orange" | "rose" | "sky";

const styles: Record<
  Accent,
  { iconWrap: string; value: string; glow: string; ringHover: string }
> = {
  emerald: {
    iconWrap: "bg-emerald-500/10 text-emerald-400",
    value: "text-emerald-400",
    glow: "group-hover:shadow-[0_0_40px_-10px_#10b98180]",
    ringHover: "group-hover:ring-emerald-500/40",
  },
  orange: {
    iconWrap: "bg-orange-500/10 text-orange-400",
    value: "text-orange-400",
    glow: "group-hover:shadow-[0_0_40px_-10px_#f59e0b80]",
    ringHover: "group-hover:ring-orange-500/40",
  },
  rose: {
    iconWrap: "bg-rose-500/10 text-rose-400",
    value: "text-rose-400",
    glow: "group-hover:shadow-[0_0_40px_-10px_#f43f5e80]",
    ringHover: "group-hover:ring-rose-500/40",
  },
  sky: {
    iconWrap: "bg-sky-500/10 text-sky-400",
    value: "text-sky-400",
    glow: "group-hover:shadow-[0_0_40px_-10px_#0ea5e980]",
    ringHover: "group-hover:ring-sky-500/40",
  },
};

export function KpiCard({
  title,
  subtitle,
  value,
  icon: Icon,
  accent = "emerald",
  className,
}: {
  title: string;
  subtitle?: string;
  value: number | string;
  icon: LucideIcon;
  accent?: Accent;
  className?: string;
}) {
  return (
    <div
      className={cn(
        // fill the cell, consistent min-height
        "h-full min-h-[180px]",
        "group relative rounded-2xl border bg-card/70 text-card-foreground",
        "backdrop-blur supports-[backdrop-filter]:bg-card/60",
        "ring-1 ring-inset ring-border transition shadow-sm",
        styles[accent].glow,
        styles[accent].ringHover,
        className
      )}
    >
      <div className="p-5 h-full flex flex-col">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-sm font-semibold text-muted-foreground">
              {title}
            </div>
            {subtitle ? (
              <div className="mt-1 text-[11px] text-muted-foreground">
                {subtitle}
              </div>
            ) : null}
          </div>

          <div
            className={cn(
              "h-9 w-9 rounded-xl inline-flex items-center justify-center",
              styles[accent].iconWrap
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>

        <div
          className={cn(
            "mt-6 text-3xl font-semibold tracking-tight",
            styles[accent].value
          )}
        >
          {typeof value === "number" ? value.toLocaleString() : value}
        </div>

        <div className="mt-4 h-px w-full bg-border/80" />
      </div>
    </div>
  );
}
