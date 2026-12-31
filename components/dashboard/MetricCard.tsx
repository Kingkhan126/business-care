import * as React from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowUpRight, ArrowDownRight, type LucideIcon } from "lucide-react";

export interface MetricCardProps {
  title: string;
  value: string;
  change?: string;
  trend?: "up" | "down" | "neutral";
  subtitle: string;
  icon: LucideIcon;
  accent?: "indigo" | "emerald" | "amber" | "sky" | "rose";
  href?: string;
}

export function MetricCard({
  title,
  value,
  change,
  trend = "neutral",
  subtitle,
  icon: Icon,
  accent = "indigo",
  href,
}: MetricCardProps) {
  const content = (
    <article className="panel metric">
      <div>
        {title}
        <Icon
          size={18}
          className={
            {
              indigo: "text-indigo-300",
              emerald: "text-emerald-400",
              amber: "text-amber-300",
              sky: "text-sky-400",
              rose: "text-rose-400",
            }[accent]
          }
        />
      </div>
      <strong>{value}</strong>
      {change && (
        <span
          className={cn(
            "mr-2",
            trend === "up" ? "text-emerald-300" : "text-rose-300",
          )}
        >
          {change}
        </span>
      )}
      <small>{subtitle}</small>
    </article>
  );
  return href ? (
    <Link className="min-w-0 rounded-xl" href={href}>
      {content}
    </Link>
  ) : (
    content
  );
}
