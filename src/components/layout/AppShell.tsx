"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, FileText, LogOut } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { Avatar } from "@/components/ui/Avatar";

const RAIL_WIDTH = "w-[72px]";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  // Below lg this is always icon-only regardless of state; at lg+ it's a manual fold.
  const [collapsed, setCollapsed] = useState(false);

  if (!user) return null;

  const name = `${user.first_name} ${user.last_name}`.trim() || user.email;
  const active = pathname?.startsWith("/documents");
  const iconOnly = collapsed; // true at every breakpoint once folded; otherwise only below lg
  const labelClass = collapsed ? "hidden" : `hidden lg:inline`;

  return (
    <div className="flex min-h-screen">
      <aside
        className={`flex flex-none flex-col border-r border-border bg-surface transition-[width] duration-150 ${RAIL_WIDTH} ${
          collapsed ? "" : "lg:w-60"
        }`}
      >
        <div
          className={`flex h-14 items-center gap-2.5 border-b border-border px-3 text-sm font-semibold tracking-tight lg:px-5 ${
            iconOnly ? "lg:justify-center" : ""
          }`}
        >
          <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-primary text-white">
            <FileText size={15} strokeWidth={2} />
          </span>
          <span className={labelClass}>DocSpace</span>
        </div>

        <button
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden w-full cursor-pointer items-center justify-center border-b border-border py-2 text-muted hover:bg-surface-sunken hover:text-ink lg:flex"
        >
          {collapsed ? <ChevronRight size={15} strokeWidth={2} /> : <ChevronLeft size={15} strokeWidth={2} />}
        </button>

        <nav className="flex-1 px-3 py-4">
          <Link
            href="/documents"
            title="Documents"
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              iconOnly ? "lg:justify-center lg:px-0" : ""
            } ${active ? "bg-primary-soft text-primary" : "text-ink-soft hover:bg-surface-sunken"}`}
          >
            <FileText size={16} strokeWidth={2} className="flex-none" />
            <span className={labelClass}>Documents</span>
          </Link>
        </nav>

        <div className="relative border-t border-border p-3">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            title={name}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-surface-sunken ${
              iconOnly ? "lg:justify-center" : ""
            }`}
          >
            <Avatar name={name} email={user.email} size={30} />
            <span className={`flex-1 overflow-hidden ${labelClass}`}>
              <span className="block truncate text-sm font-medium text-ink">{name}</span>
              <span className="block truncate text-xs text-muted">{user.email}</span>
            </span>
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute bottom-[calc(100%+6px)] left-3 right-3 z-20 overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
                <button
                  onClick={logout}
                  className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2.5 text-left text-sm text-danger hover:bg-danger-soft"
                >
                  <LogOut size={15} strokeWidth={2} />
                  Log out
                </button>
              </div>
            </>
          )}
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
