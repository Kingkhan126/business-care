import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "success" | "warning" | "error" | "info" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants = { default: "neutral", success: "success", warning: "warning", error: "danger", info: "info", outline: "neutral" };

  return (
    <div
      className={cn(
        "status",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
