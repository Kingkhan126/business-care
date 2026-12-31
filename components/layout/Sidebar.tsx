"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import {
  LayoutDashboard,
  Building2,
  Users,
  Settings,
  ShieldCheck,
  UserCheck,
  FileText,
  Receipt,
  CreditCard,
  Truck,
  ShoppingBag,
  Package,
  Boxes,
  PieChart,
  Landmark,
  BookOpen,
  BarChart3,
  TrendingUp,
  X,
  ChevronDown,
} from "lucide-react";

export interface SidebarProps {
  permissions: string[];
  compact: boolean;
  organizationName?: string;
  currency?: string;
  onCloseMobile: () => void;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  isFuture?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Workspace",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { name: "Organization", href: "/organization", icon: Building2 },
      { name: "Team & Users", href: "/users", icon: Users },
    ],
  },
  {
    title: "Sales",
    items: [
      { name: "Customers", href: "/customers", icon: UserCheck },
      { name: "Estimates", href: "/estimates", icon: FileText },
      { name: "Sales Orders", href: "/sales-orders", icon: ShoppingBag },
      { name: "Invoices", href: "/invoices", icon: Receipt },
      { name: "Customer Payments", href: "/payments", icon: CreditCard },
    ],
  },
  {
    title: "Purchases",
    items: [
      { name: "Vendors & Suppliers", href: "/vendors", icon: Truck },
      { name: "Purchase Orders", href: "/purchase-orders", icon: FileText },
      { name: "Vendor Bills", href: "/vendor-bills", icon: Receipt },
      { name: "Vendor Payments", href: "/vendor-payments", icon: CreditCard },
    ],
  },
  {
    title: "Inventory",
    items: [
      { name: "Products & Services", href: "/products", icon: Package },
      { name: "Inventory & Stock", href: "/inventory", icon: Boxes },
    ],
  },
  {
    title: "Accounting",
    items: [
      { name: "Expenses", href: "/expenses", icon: Receipt },
      {
        name: "Expense Categories",
        href: "/expenses/categories",
        icon: PieChart,
      },
      { name: "Banking", href: "/banking", icon: Landmark },
      { name: "Accounting", href: "/accounting", icon: BookOpen },
      {
        name: "Chart of Accounts",
        href: "/accounting/accounts",
        icon: FileText,
      },
      { name: "Journal Entries", href: "/accounting/journals", icon: Receipt },
      {
        name: "Profit & Loss",
        href: "/accounting/profit-loss",
        icon: TrendingUp,
      },
      {
        name: "Balance Sheet",
        href: "/accounting/balance-sheet",
        icon: BarChart3,
      },
      {
        name: "Trial Balance",
        href: "/accounting/trial-balance",
        icon: PieChart,
      },
    ],
  },
  {
    title: "Management",
    items: [
      { name: "Settings", href: "/settings", icon: Settings },
      { name: "Audit Logs", href: "/audit", icon: ShieldCheck },
      { name: "Reports", href: "/reports", icon: BarChart3, isFuture: true },
      {
        name: "Forecasting",
        href: "/forecasting",
        icon: TrendingUp,
        isFuture: true,
      },
    ],
  },
];

export function navigation(permissions: string[]) {
  const required: Record<string, string> = {
    "/organization": "organization.view",
    "/users": "users.view",
    "/settings": "organization.update",
    "/audit": "audit.read",
    "/customers": "customers.read",
    "/estimates": "estimates.read",
    "/sales-orders": "orders.read",
    "/invoices": "invoices.read",
    "/payments": "payments.read",
    "/vendors": "vendors.read",
    "/purchase-orders": "purchases.read",
    "/vendor-bills": "purchases.read",
    "/vendor-payments": "purchases.read",
    "/products": "products.read",
    "/inventory": "inventory.read",
    "/expenses": "expense.read",
    "/expenses/categories": "expense.categories.manage",
    "/banking": "banking.read",
    "/accounting": "accounting.read",
    "/accounting/accounts": "accounting.read",
    "/accounting/journals": "accounting.read",
    "/accounting/profit-loss": "reports.read",
    "/accounting/balance-sheet": "reports.read",
    "/accounting/trial-balance": "reports.read",
  };
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) =>
        !item.isFuture &&
        (!required[item.href] || permissions.includes(required[item.href])),
    ),
  })).filter((group) => group.items.length > 0);
}
export function Sidebar({
  permissions,
  compact,
  onCloseMobile,
  organizationName,
  currency,
}: SidebarProps) {
  const pathname = usePathname();
  const [folded, setFolded] = React.useState<string[]>([]);
  const groups = navigation(permissions);
  const current = groups
    .flatMap((g) => g.items)
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return (
    <aside className="rail" data-compact={compact}>
      <div className="flex h-16 shrink-0 items-center gap-3 px-5">
        <Link
          prefetch={false}
          href="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-3 font-semibold text-base tracking-tight whitespace-nowrap"
          aria-label="AD Care & Meds dashboard"
        >
          <Image
            src="/logo.jpg"
            width={32}
            height={32}
            alt=""
            className="rounded-lg bg-white object-contain h-8 w-8"
          />
          {!compact && "AD Care & Meds"}
        </Link>
        <button
          className="icon-btn ml-auto lg:!hidden"
          aria-label="Close menu"
          onClick={onCloseMobile}
        >
          <X size={18} />
        </button>
      </div>
      {!compact && (
        <div className="mx-3 mb-2">
          <OrganizationSwitcher
            organizationName={organizationName}
            currency={currency}
          />
        </div>
      )}
      <nav aria-label="Main" className="overflow-y-auto px-3 pb-6">
        {groups.map((group) => {
          const hidden = !compact && folded.includes(group.title);
          return (
            <section key={group.title}>
              {!compact && (
                <button
                  className="rail-group"
                  aria-expanded={!hidden}
                  onClick={() =>
                    setFolded(
                      hidden
                        ? folded.filter((t) => t !== group.title)
                        : [...folded, group.title],
                    )
                  }
                >
                  {group.title}
                  <ChevronDown
                    size={14}
                    className={hidden ? "-rotate-90" : ""}
                  />
                </button>
              )}
              {!hidden &&
                group.items.map(({ name, href, icon: Icon }) => (
                  <Link
                    key={href}
                    prefetch={false}
                    href={href}
                    title={name}
                    aria-label={name}
                    onClick={onCloseMobile}
                    aria-current={current?.href === href ? "page" : undefined}
                  >
                    <Icon size={18} strokeWidth={1.7} />
                    {!compact && name}
                  </Link>
                ))}
            </section>
          );
        })}
      </nav>
    </aside>
  );
}
