"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";

type RunItem = {
  id: string;
  op_type: string;
  brain_key?: string | null;
  repo_id?: string | null;
  branch?: string | null;
  created_at: string;
  actor_user_id?: string | null;
};

export default function AuditRunsPage() {
  const [ctx] = useCtx();
  const [items, setItems] = React.useState<RunItem[]>([]);
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    setErr("");
    setBusy(true);
    try {
      const r = await fetch(`${ctx.baseUrl}/audit/runs?limit=100`, { headers: buildHeaders(ctx) });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      const j = await r.json();
      setItems(j.items || []);
    } catch (e: any) {
      setErr(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }, [ctx.baseUrl]);

  React.useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Reports — Run History</div>
          <div className="text-sm text-muted-foreground">
            Medical-report runs for Chat, Code Review, Code Refactor, and Apply/PR actions.
          </div>
        </CardHeader>
        <CardContent>
          {err ? <div className="mb-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{err}</div> : null}

          <div className="overflow-hidden rounded-2xl border bg-white/70">
            <div className="grid grid-cols-12 gap-2 border-b px-3 py-2 text-xs font-semibold text-slate-700">
              <div className="col-span-3">Created</div>
              <div className="col-span-2">Op</div>
              <div className="col-span-3">Repo / Branch</div>
              <div className="col-span-3">Run ID</div>
              <div className="col-span-1 text-right">Open</div>
            </div>

            {busy && items.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground">Loading…</div>
            ) : items.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground">No runs found.</div>
            ) : (
              items.map((r) => (
                <div key={r.id} className="grid grid-cols-12 gap-2 border-b last:border-b-0 px-3 py-3 text-sm">
                  <div className="col-span-3 text-slate-700">{r.created_at}</div>
                  <div className="col-span-2 font-semibold text-slate-900">{r.op_type}</div>
                  <div className="col-span-3 text-slate-700">
                    <div className="font-mono text-xs">{r.repo_id || "—"}</div>
                    <div className="text-xs text-muted-foreground">{r.branch || ""}</div>
                  </div>
                  <div className="col-span-3 font-mono text-xs break-all text-slate-700">{r.id}</div>
                  <div className="col-span-1 text-right">
                    <Link className="rounded-lg border px-2 py-1 text-xs hover:bg-white/60" href={`/audit/runs/${r.id}`}>
                      View
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 text-xs text-muted-foreground">
            Admin-only endpoint. If you get 403, switch role to ADMIN in the dev context header setup.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
