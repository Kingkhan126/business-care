"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeft, Search, Menu, X, ChevronRight } from "lucide-react";
import { SessionUser } from "@/types/auth";
import { UserMenu } from "./UserMenu";
import { navigation } from "./Sidebar";

export function Header({
  user,
  toggle,
  mobile,
  compact,
}: {
  user: SessionUser;
  toggle: () => void;
  mobile: () => void;
  compact: boolean;
}) {
  const path = usePathname();
  const routes = navigation(user.permissions).flatMap((g) =>
    g.items.map((item) => ({ ...item, group: g.title })),
  );
  const current = routes
    .filter((r) => path === r.href || path.startsWith(r.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [query, setQuery] = React.useState("");
  React.useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        dialog.current?.showModal();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const matches = routes.filter((r) =>
    (r.name + " " + r.group).toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <header className="topbar">
      <button
        className="icon-btn lg:!hidden"
        aria-label="Open menu"
        onClick={mobile}
      >
        <Menu size={19} />
      </button>
      <button
        className="icon-btn !hidden lg:!grid"
        aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
        title="Toggle sidebar"
        onClick={toggle}
      >
        <PanelLeft size={18} />
      </button>
      <nav
        aria-label="Breadcrumb"
        className="flex gap-2 items-center min-w-0 text-sm"
      >
        <Link
          className="hidden sm:block text-slate-400"
          prefetch={false}
          href="/dashboard"
        >
          Workspace
        </Link>
        {current &&
          current.group !== "Workspace" &&
          current.group !== current.name && (
            <span className="hidden sm:flex items-center gap-2 text-slate-400">
              <ChevronRight size={14} />
              {current.group}
            </span>
          )}
        <ChevronRight size={14} className="hidden sm:block text-slate-500" />
        <span className="truncate">{current?.name ?? "Setup"}</span>
        {current && path !== current.href && (
          <span className="truncate capitalize text-slate-400">
            / {path.split("/").pop()?.replaceAll("-", " ")}
          </span>
        )}
      </nav>
      <button
        className="ml-auto flex items-center gap-2 px-2.5 h-9 rounded-lg border border-[var(--edge)] text-slate-400 hover:bg-white/5"
        aria-label="Search modules"
        onClick={() => dialog.current?.showModal()}
      >
        <Search size={16} />
        <span className="hidden md:inline text-[13px]">Search modules</span>
        <kbd className="hidden md:inline text-xs border border-white/10 rounded px-1 ml-6">
          Ctrl K
        </kbd>
      </button>
      <UserMenu user={user} />
      <dialog
        ref={dialog}
        aria-label="Search modules"
        onClose={() => setQuery("")}
        className="m-auto p-3 w-[min(92vw,460px)] max-h-[72dvh]"
      >
        <div className="flex gap-2 mb-2">
          <input
            autoFocus
            aria-label="Module name"
            className="flex-1 px-3"
            placeholder="Find a module…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter")
                dialog.current?.querySelector("a")?.click();
            }}
          />
          <button
            className="icon-btn"
            aria-label="Close search"
            onClick={() => dialog.current?.close()}
          >
            <X size={16} />
          </button>
        </div>
        {matches.map(({ name, href, icon: Icon, group }) => (
          <Link
            className="menu-row"
            prefetch={false}
            href={href}
            key={href}
            onClick={() => dialog.current?.close()}
          >
            <Icon />
            {name}
            <small className="ml-auto text-slate-400">{group}</small>
          </Link>
        ))}
        {!matches.length && <p className="p-4">No matching modules.</p>}
      </dialog>
    </header>
  );
}
