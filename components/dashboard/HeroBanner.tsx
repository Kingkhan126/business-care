import Link from "next/link";
import Image from "next/image";
import React from "react";
import { FileText, Receipt, Building2 } from "lucide-react";

export interface HeroBannerProps {
  organizationName: string;
  logoUrl?: string | null;
  roleName?: string;
  permissions: string[];
}

export function HeroBanner({
  organizationName,
  logoUrl,
  roleName = "Member",
  permissions,
}: HeroBannerProps) {
  const actions = [
    {
      permission: "invoices.create",
      href: "/invoices?create=1",
      label: "Create Invoice",
      Icon: FileText,
    },
    {
      permission: "expense.create",
      href: "/expenses/new",
      label: "Record Expense",
      Icon: Receipt,
    },
    {
      permission: "organization.update",
      href: "/settings",
      label: "Organization Settings",
      Icon: Building2,
    },
  ].filter((action) => permissions.includes(action.permission));
  return (
    <div className="page-head">
      <div className="flex items-center gap-3">
        {logoUrl && (
          <Image
            src={logoUrl}
            alt={organizationName + " logo"}
            width={48}
            height={48}
            unoptimized
            className="rounded-lg object-contain h-12 w-12 bg-white"
          />
        )}
        <div>
          <h1>Dashboard</h1>
          <p>
            {organizationName} · {roleName}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={
              href.startsWith("/invoices")
                ? "control action-primary"
                : "control"
            }
          >
            <Icon />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
