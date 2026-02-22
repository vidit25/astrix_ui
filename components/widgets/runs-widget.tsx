"use client";

import * as React from "react";
import Link from "next/link";

import { useWorkspace } from "@/lib/workspace";
import { apiGet } from "@/lib/api";
import { Button } from "@/components/ui/button";

type RunRow = {
  id: string;
  run_type: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export function RunsWidget() {
  const { ctx } = useWorkspace();
  const [items, setItems] = React.useState<RunRow[]>([]);
  const [err, setErr] = React.useState<string>("");

  const refresh = React.useCallback(async () => {
    if (!ctx) return;
    setErr("");
    try {
      const d = await apiGet<any>(ctx, "/runs/latest?limit=15");
      setItems(d.items || []);
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  }, [ctx]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-gray-500">History</div>
          <div className="text-sm font-semibold">Recent Runs</div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="text-xs" onClick={refresh}>
            Refresh
          </Button>
          
        </div>
      </div>
      {err ? <div className="text-xs text-red-600">{err}</div> : null}
      {!ctx ? <div className="text-xs text-gray-500">Workspace context not set.</div> : null}

      {ctx ? (
        <div className="space-y-2">
          {items.map((r) => (
            <Link key={r.id} href={`/runs/${r.id}`} className="block rounded-xl border p-3 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-xs text-gray-500">{r.run_type}</div>
                  <div className="truncate text-sm font-semibold">{r.id}</div>
                </div>
                <div className={`text-xs font-semibold ${r.status === "FAILED" ? "text-red-600" : r.status === "PASSED" ? "text-green-700" : "text-gray-700"}`}>
                  {r.status}
                </div>
              </div>
            </Link>
          ))}
          {items.length === 0 ? <div className="text-xs text-gray-500">No runs yet.</div> : null}
        </div>
      ) : null}
    </div>
  );
}
