"use client";

import * as React from "react";
import { SessionUser } from "@/types/auth";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { WorkspaceCurrencyContext } from "./WorkspaceCurrency";

export interface AppShellProps {
  user: SessionUser;
  organizationName?: string;
  currency?: string;
  children: React.ReactNode;
}

export function AppShell({
  user,
  organizationName,
  currency,
  children,
}: AppShellProps) {
  const [compact, setCompact] = React.useState(false);
  const drawer = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    try {
      setCompact(localStorage.getItem("adcare-compact") === "true");
    } catch {}
    const large = window.matchMedia("(min-width:1024px)");
    function close() {
      if (large.matches) drawer.current?.close();
    }
    large.addEventListener("change", close);
    return () => large.removeEventListener("change", close);
  }, []);
  function toggle() {
    setCompact(!compact);
    try {
      localStorage.setItem("adcare-compact", String(!compact));
    } catch {}
  }
  const props = {
    permissions: user.permissions,
    organizationName,
    currency,
    onCloseMobile: () => drawer.current?.close(),
  };
  return (
    <WorkspaceCurrencyContext.Provider value={currency || "PKR"}>
      <Permissions.Provider value={user.permissions}>
        <div className="workspace">
          <div className="hidden lg:flex print:hidden">
            <Sidebar {...props} compact={compact} />
          </div>
          <dialog
            className="drawer print:hidden"
            aria-label="Navigation"
            ref={drawer}
            onClick={(e) => {
              if (e.target === drawer.current) drawer.current?.close();
            }}
          >
            <Sidebar {...props} compact={false} />
          </dialog>
          <div className="flex flex-1 min-w-0 flex-col">
            <Header
              user={user}
              compact={compact}
              toggle={toggle}
              mobile={() => drawer.current?.showModal()}
            />
            <main>{children}</main>
          </div>
        </div>
      </Permissions.Provider>
    </WorkspaceCurrencyContext.Provider>
  );
}
export const Permissions = React.createContext<string[]>([]);
