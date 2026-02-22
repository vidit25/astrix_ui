"use client";

import { ActiveIngestionBadge } from "@/components/active-ingestion-badge";
import { useRightPanel } from "@/lib/rightpanel";

export function HeaderBar() {
  const { open, setOpen, openTab } = useRightPanel();

  return (
    <div data-astrix-snapshot="header-bar">
    <div className="h-14 border-b bg-white px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <ActiveIngestionBadge />
      </div>

      <div className="flex items-center gap-2">
        {/* Mobile: open panel directly to Progress */}
        <button
          className="rounded-xl border px-3 py-2 text-xs hover:bg-gray-50 lg:hidden"
          onClick={() => {
            setOpen(true);
            openTab("progress");
          }}
          type="button"
        >
          Panel
        </button>

        {/* Desktop: toggle RHN */}
        <button
          className={`rounded-xl border px-3 py-2 text-xs hover:bg-gray-50 hidden lg:inline-flex ${open ? "bg-gray-100" : ""}`}
          onClick={() => setOpen(!open)}
          type="button"
        >
          {open ? "Hide" : "Show"} RHN
        </button>
      </div>
    </div>
    </div>
  );
}
