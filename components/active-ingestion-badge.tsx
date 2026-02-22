"use client";

import * as React from "react";
import { useWorkspace } from "@/lib/workspace";
import { apiGet } from "@/lib/api";
import { useRightPanel } from "@/lib/rightpanel";

export function ActiveIngestionBadge() {
  const { ctx } = useWorkspace();
  const { openTab } = useRightPanel();
  const [count, setCount] = React.useState<number>(0);

  const refresh = React.useCallback(async () => {
    if (!ctx) return;
    try {
      const d = await apiGet<any>(ctx, "/ingest/runs?limit=20");
      const items = d.items || [];
      const active = items.filter((r: any) => r.status === "QUEUED" || r.status === "RUNNING").length;
      setCount(active);
    } catch {
      // ignore
    }
  }, [ctx]);

  React.useEffect(() => {
    refresh();
    if (!ctx) return;
    const t = setInterval(refresh, 2500);
    return () => clearInterval(t);
  }, [ctx, refresh]);

  if (!ctx) return null;
  if (count <= 0) {
    return <span className="text-xs text-gray-500">No active ingestion</span>;
  }

  return (
    <button
      className="rounded-full border px-3 py-1 text-xs font-semibold hover:bg-gray-50"
      onClick={() => openTab("progress")}
      title="Open ingestion progress"
      type="button"
    >
      Ingestion: {count} active
    </button>
  );
}
