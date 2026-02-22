"use client";

import * as React from "react";
import { X } from "lucide-react";

import { useRightPanel } from "@/lib/rightpanel";
import { Button } from "@/components/ui/button";
import { ContextSwitcher } from "@/components/context-switcher";
import { IngestionProgressWidget } from "@/components/widgets/ingestion-progress";
import { RunsWidget } from "@/components/widgets/runs-widget";

export function RightPanel() {
  const { open, tab, setOpen, openTab } = useRightPanel();

  return (
    <aside
      className={`hidden lg:flex h-screen sticky top-0 bg-white flex-col transition-all duration-200 ${
        open
          ? "w-[380px] opacity-100 border-l"
          : "w-0 opacity-0 overflow-hidden border-l-0 pointer-events-none"
      }`}
    >
      <div className="h-14 border-b px-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button className={`text-xs rounded-xl px-2 py-1 border ${tab === "context" ? "bg-gray-100" : ""}`} onClick={() => openTab("context")}>
            Context
          </button>
          <button className={`text-xs rounded-xl px-2 py-1 border ${tab === "progress" ? "bg-gray-100" : ""}`} onClick={() => openTab("progress")}>
            Progress
          </button>
          <button className={`text-xs rounded-xl px-2 py-1 border ${tab === "runs" ? "bg-gray-100" : ""}`} onClick={() => openTab("runs")}>
            Runs
          </button>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close right panel">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-3 overflow-auto">
        {tab === "context" ? (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-gray-500">Workspace Context</div>
            <ContextSwitcher />
          </div>
        ) : null}

        {tab === "progress" ? <IngestionProgressWidget /> : null}
        {tab === "runs" ? <RunsWidget /> : null}
      </div>
    </aside>
  );
}
