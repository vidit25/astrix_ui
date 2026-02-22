"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRightPanel } from "@/lib/rightpanel";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Folder, MessageSquare, Plug, Play, CheckCircle2, Shield, PanelRightOpen, Layers, History } from "lucide-react";
import { RepoExplorer } from "@/components/repo-explorer";

const navItems = [
  { href: "/", label: "Home", icon: <CheckCircle2 className="h-4 w-4" /> },
  { href: "/chat", label: "General Brain", icon: <MessageSquare className="h-4 w-4" /> },
  { href: "/code-brain", label: "Code Brain", icon: <Layers className="h-4 w-4" /> },
      { href: "/release", label: "Release Governance", icon: <CheckCircle2 className="h-4 w-4" /> },
  { href: "/audit/runs", label: "Reports", icon: <Shield className="h-4 w-4" /> },
  { href: "/ingestion", label: "Ingestion", icon: <Play className="h-4 w-4" /> },
  { href: "/marketplace", label: "Marketplace", icon: <Folder className="h-4 w-4" /> },
  { href: "/admin", label: "Admin", icon: <History className="h-4 w-4" /> },
  { href: "/ingest", label: "Connectors", icon: <Plug className="h-4 w-4" /> },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);
  const { openTab } = useRightPanel();

  return (
    <div data-astrix-snapshot="sidebar" className={`h-screen sticky top-0 border-r bg-white ${collapsed ? "w-16" : "w-80"} transition-all duration-200`}>
      <div className="flex h-14 items-center justify-between px-3">
        <div className="flex items-center gap-2">
          <div data-astrix-snapshot="sidebar-logo" className="h-8 w-8 rounded-xl bg-black text-white flex items-center justify-center text-sm font-semibold">A</div>
          {!collapsed && <div className="font-semibold">Astrix</div>}
        </div>
        <Button variant="ghost" size="icon" onClick={() => setCollapsed(v => !v)} aria-label="Toggle sidebar">
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {!collapsed ? (
        <div className="px-3 pb-3">
          <div className="text-[11px] font-semibold text-gray-500 mb-2">Quick</div>
          <div className="grid grid-cols-3 gap-2">
            <button
              data-astrix-snapshot="quick-context"
              className="rounded-xl border px-2 py-2 text-xs hover:bg-gray-50 flex items-center justify-center gap-1"
              onClick={() => openTab("context")}
              type="button"
              title="Open context in RHN"
            >
              <Layers className="h-3 w-3" />
              Context
            </button>
            <button
              data-astrix-snapshot="quick-progress"
              className="rounded-xl border px-2 py-2 text-xs hover:bg-gray-50 flex items-center justify-center gap-1"
              onClick={() => openTab("progress")}
              type="button"
              title="Open ingestion progress in RHN"
            >
              <PanelRightOpen className="h-3 w-3" />
              Progress
            </button>
            <button
              data-astrix-snapshot="quick-runs"
              className="rounded-xl border px-2 py-2 text-xs hover:bg-gray-50 flex items-center justify-center gap-1"
              onClick={() => openTab("runs")}
              type="button"
              title="Open run history in RHN"
            >
              <History className="h-3 w-3" />
              Runs
            </button>
          </div>
        </div>
      ) : null}

      <div className="px-2">
        <div className="space-y-1">
          {navItems.map(it => {
            const active = pathname === it.href || (it.href !== "/" && pathname.startsWith(it.href));
            return (
              <Link key={it.href} href={it.href} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-gray-100 ${active ? "bg-gray-100 font-medium" : ""}`}>
                {it.icon}
                {!collapsed && <span>{it.label}</span>}
              </Link>
            );
          })}
        </div>

        {!collapsed && (
          <div className="mt-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-500">
              <Folder className="h-4 w-4" />
              Repositories
            </div>
            <RepoExplorer />
          </div>
        )}
      </div>
    </div>
  );
}
