"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  subtitle?: string;
  value: number | string;
  valueClassName?: string;
  className?: string;
};

export function StatCard({ title, subtitle, value, valueClassName, className }: Props) {
  return (
    <div className={cn("rounded-xl border bg-card text-card-foreground shadow-sm", className)}>
      <div className="p-5">
        <div className="text-sm font-semibold text-muted-foreground">{title}</div>
        {subtitle ? <div className="mt-1 text-[11px] text-muted-foreground">{subtitle}</div> : null}
        <div className={cn("mt-6 text-3xl font-semibold", valueClassName)}>
          {typeof value === "number" ? value.toLocaleString() : value}
        </div>
        <div className="mt-3 h-px w-full bg-border/80" />
      </div>
    </div>
  );
}
