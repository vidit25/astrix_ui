"use client";

import * as React from "react";
import Link from "next/link";

import { useWorkspace } from "@/lib/workspace";
import { apiGet, apiPost } from "@/lib/api";
import { Button } from "@/components/ui/button";

type IngestRun = {
  id: string;
  source_type: string;
  source_id: string;
  strategy: string;
  mode: string;
  status: string;
  created_at: string;
  updated_at: string;
  error?: string | null;
  stats_json?: any;
};

function ProgressBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
      <div className="h-2 bg-black" style={{ width: `${v}%` }} />
    </div>
  );
}

export function IngestionProgressWidget() {
  const { ctx } = useWorkspace();
  const [items, setItems] = React.useState<IngestRun[]>([]);
  const [err, setErr] = React.useState<string>("");

  const refresh = React.useCallback(async () => {
    if (!ctx) return;
    setErr("");
    try {
      const d = await apiGet<any>(ctx, "/ingest/runs?limit=50");
      setItems(d.items || []);
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  }, [ctx]);

  React.useEffect(() => {
    refresh();
    if (!ctx) return;
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [ctx, refresh]);

  const queuedOrRunning = items.filter((r) => r.status === "QUEUED" || r.status === "RUNNING");
  const history = items.filter((r) => r.status !== "QUEUED" && r.status !== "RUNNING");

  const cancel = async (id: string) => {
    if (!ctx) return;
    try {
      await apiPost(ctx, `/ingest/runs/${id}/cancel`, {});
      await refresh();
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  const requeue = async (id: string) => {
    if (!ctx) return;
    try {
      await apiPost(ctx, `/ingest/runs/${id}/requeue`, {});
      await refresh();
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-gray-500">Ingestion</div>
          <div className="text-sm font-semibold">Progress</div>
        </div>
        <Button variant="ghost" onClick={refresh} className="text-xs">
          Refresh
        </Button>
      </div>

      {err ? <div className="text-xs text-red-600">{err}</div> : null}
      {!ctx ? <div className="text-xs text-gray-500">Workspace context not set.</div> : null}

      {ctx ? (
        <div className="space-y-2">
          {queuedOrRunning.map((r) => {
            const p = Number(r.stats_json?.progress ?? 0);
            const stage = r.stats_json?.stage || "";
            const msg = r.stats_json?.message || "";
            return (
              <div key={r.id} className="rounded-xl border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500">{r.source_type} · {r.strategy} · {r.mode}</div>
                    <Link href={`/ingestion/${r.id}`} className="truncate text-sm font-semibold hover:underline">
                      {r.source_id}
                    </Link>
                    <div className="text-[11px] text-gray-500 truncate">{stage} — {msg}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs font-semibold">{r.status}</div>
                    <Button
                      variant="ghost"
                      className="text-xs"
                      disabled={r.status !== "QUEUED"}
                      onClick={() => cancel(r.id)}
                      title={r.status !== "QUEUED" ? "Cancel is only supported for QUEUED runs in v1.2" : "Cancel"}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
                <div className="mt-2 space-y-1">
                  <ProgressBar value={p} />
                  <div className="text-[11px] text-gray-500">{p}%</div>
                </div>
              </div>
            );
          })}
          {queuedOrRunning.length === 0 ? <div className="text-xs text-gray-500">No queued/running ingestion.</div> : null}

          <div className="pt-2">
            <div className="text-xs font-semibold text-gray-500 mb-2">History</div>
            <div className="space-y-2">
              {history.slice(0, 8).map((r) => {
                const p = Number(r.stats_json?.progress ?? 0);
                return (
                  <div key={r.id} className="rounded-xl border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs text-gray-500">{r.source_type} · {r.strategy}</div>
                        <Link href={`/ingestion/${r.id}`} className="truncate text-sm font-semibold hover:underline">
                          {r.source_id}
                        </Link>
                        {r.error ? <div className="text-[11px] text-red-600 truncate">{r.error}</div> : null}
                      </div>
                      <div className="text-right">
                        <div className={`text-xs font-semibold ${r.status === "FAILED" ? "text-red-600" : "text-gray-700"}`}>{r.status}</div>
                        <div className="text-[11px] text-gray-500">{p}%</div>
                      </div>
                    </div>
                    <div className="mt-2 flex justify-end">
                      <Button
                        variant="ghost"
                        className="text-xs"
                        disabled={r.status !== "FAILED"}
                        onClick={() => requeue(r.id)}
                        title={r.status !== "FAILED" ? "Requeue is only supported for FAILED runs" : "Requeue"}
                      >
                        Requeue
                      </Button>
                    </div>
                  </div>
                );
              })}
              {history.length === 0 ? <div className="text-xs text-gray-500">No ingestion history yet.</div> : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
