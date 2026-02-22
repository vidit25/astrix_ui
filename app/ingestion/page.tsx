"use client";

import { useEffect, useState } from "react";
import { useWorkspace } from "@/lib/workspace";
import { buildHeaders } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";

function ProgressBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
      <div className="h-2 bg-black" style={{ width: `${v}%` }} />
    </div>
  );
}

type IngestRun = {
  id: string;
  source_type: string;
  source_id: string;
  mode: string;
  strategy: string;
  status: string;
  created_at: string;
  updated_at: string;
  stats_json?: any;
};

export default function IngestionRunsPage() {
  const { ctx, setWorkspace} = useWorkspace(); // ✅ FIX 1
 

  const [runs, setRuns] = useState<IngestRun[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [repoRef, setRepoRef] = useState("B2B_HS_hybris-6.6");
  const [strategy, setStrategy] = useState("REST_ITEMS"); // Mode A default
  const [mode, setMode] = useState("ON_DEMAND");
  const start = async () => {
  if (!ctx) return;

  const headers = buildHeaders(ctx);
  console.log("CTX", ctx);
  console.log("HEADERS", headers);

  setBusy(true);
  setErr("");
  try {
    const res = await fetch(`${ctx.baseUrl}/ingest/start`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        source_type: "REPO",
        source_id: repoRef,
        mode,
        strategy,
      }),
    });

    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    await refresh();
  } catch (e: any) {
    setErr(e.message || String(e));
  } finally {
    setBusy(false);
  }
};
  const refresh = async () => {
    if (!ctx) return; // ✅ guard
    setErr("");
    const res = await fetch(`${ctx.baseUrl}/ingest/runs?limit=50`, {
      headers: buildHeaders(ctx),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    const j = await res.json();
    setRuns(j.items || []);
  };

  useEffect(() => {
    if (!ctx) return;
    refresh();
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx?.tenantId, ctx?.workspaceId, ctx?.baseUrl]);


  useEffect(() => {
  if (ctx) return;

  const DEV = {
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://65.0.110.125:8000",
    tenantId: "8ccae6dc-8141-4e78-a9c1-39a216936db9",
    workspaceId: "be8df247-92d1-4222-bbf1-80f4d4e677b2",
    userId: "020076cc-ea4c-459b-8b6a-cedba3c0f1f5",
    role: "admin",
    repoId: "9dfb9977-ca8f-4a73-bba8-1ab5153b53c2",
  };

  const isUuid = (v: any) =>
    typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

  const trySet = (candidate: any) => {
    if (!candidate) return false;
    if (!isUuid(candidate.tenantId) || !isUuid(candidate.workspaceId) || !candidate.baseUrl) return false;

    // normalize (your ctx shape)
    const normalized = {
      baseUrl: candidate.baseUrl,
      tenantId: candidate.tenantId,
      workspaceId: candidate.workspaceId,
      userId: candidate.userId || DEV.userId,
      role: candidate.role || DEV.role,
      repoId: candidate.repoId || DEV.repoId,
    };

    // persist under the key this page reads (astrix_ctx)
    localStorage.setItem("astrix_ctx", JSON.stringify(normalized));

    // also persist common keys other code might read
    localStorage.setItem("astrix_api_base_url", normalized.baseUrl);
    localStorage.setItem("astrix_tenant_id", normalized.tenantId);
    localStorage.setItem("astrix_workspace_id", normalized.workspaceId);
    localStorage.setItem("astrix_user_id", normalized.userId);
    localStorage.setItem("astrix_role", normalized.role);
    localStorage.setItem("astrix_repo_id", normalized.repoId);

    setWorkspace(normalized);
    return true;
  };

  try {
    // 1) primary key used by this page
    const raw1 = localStorage.getItem("astrix_ctx");
    if (raw1) {
      const parsed1 = JSON.parse(raw1);
      if (trySet(parsed1)) return;
    }

    // 2) alternative blob keys
    const raw2 = localStorage.getItem("astrix_context") || localStorage.getItem("context");
    if (raw2) {
      const parsed2 = JSON.parse(raw2);
      if (trySet(parsed2)) return;
    }

    // 3) individual keys fallback
    const baseUrl =
      localStorage.getItem("astrix_api_base_url") ||
      localStorage.getItem("API_BASE_URL") ||
      localStorage.getItem("apiBaseUrl") ||
      DEV.baseUrl;

    const tenantId =
      localStorage.getItem("astrix_tenant_id") ||
      localStorage.getItem("tenant_id") ||
      localStorage.getItem("tenantId") ||
      DEV.tenantId;

    const workspaceId =
      localStorage.getItem("astrix_workspace_id") ||
      localStorage.getItem("workspace_id") ||
      localStorage.getItem("workspaceId") ||
      DEV.workspaceId;

    const userId =
      localStorage.getItem("astrix_user_id") ||
      localStorage.getItem("user_id") ||
      localStorage.getItem("userId") ||
      DEV.userId;

    const role = localStorage.getItem("astrix_role") || DEV.role;
    const repoId = localStorage.getItem("astrix_repo_id") || DEV.repoId;

    // 4) dev auto-seed (local UI)
    if (process.env.NODE_ENV !== "production") {
      trySet({ baseUrl, tenantId, workspaceId, userId, role, repoId });
    }
  } catch {
    // ignore
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [ctx]);


  // const start = async () => {
  //   if (!ctx) return;
  //   setBusy(true);
  //   setErr("");
  //   try {
  //     const res = await fetch(`${ctx.baseUrl}/ingest/start`, {
  //       method: "POST",
  //       headers: { ...buildHeaders(ctx), "Content-Type": "application/json" },
  //       body: JSON.stringify({
  //         source_type: "REPO",
  //         source_id: repoRef,
  //         mode,
  //         strategy,
  //       }),
  //     });
  //     if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  //     await refresh();
  //   } catch (e: any) {
  //     setErr(e.message || String(e));
  //   } finally {
  //     setBusy(false);
  //   }
  // };

  if (!ctx) {
    return (
      <div className="text-sm text-gray-500">
        Workspace context not set. Use the context switcher, then refresh.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Ingestion</div>
          <div className="text-lg font-semibold">Ingestion Runs (Progress Tracked)</div>
        </CardHeader>
        <CardContent className="space-y-3">
          {err ? <div className="text-sm text-red-600">{err}</div> : null}

          <div className="grid grid-cols-1 gap-2 md:grid-cols-5">
            <div className="md:col-span-2">
              <div className="text-xs text-gray-500 mb-1">Repository ref (UUID or external_id/name)</div>
              <Input
                value={repoRef}
                onChange={(e) => setRepoRef(e.target.value)}
                placeholder="e.g. B2B_HS_hybris-6.6"
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 mb-1">Mode</div>
              <select
                className="w-full rounded-xl border px-3 py-2 text-sm"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="ON_DEMAND">ON_DEMAND</option>
                <option value="FULL">FULL</option>
                <option value="INCREMENTAL">INCREMENTAL</option>
              </select>
            </div>

            <div>
              <div className="text-xs text-gray-500 mb-1">Strategy</div>
              <select
                className="w-full rounded-xl border px-3 py-2 text-sm"
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
              >
                <option value="REST_ITEMS">Mode A — REST Items API</option>
                <option value="GIT_CLONE">Mode B — git clone/pull</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button className="w-full" onClick={start} disabled={busy || !repoRef.trim()}>
                {busy ? "Starting…" : "Start ingest"}
              </Button>
            </div>
          </div>

          <div className="text-xs text-gray-600">
            Default is <b>Mode A</b> (REST_ITEMS). You can switch to <b>Mode B</b> any time for the next runs.
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">History</div>
          <div className="text-lg font-semibold">Recent runs</div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {runs.map((r) => {
              const p = Number(r.stats_json?.progress ?? 0);
              const stage = r.stats_json?.stage || "";
              const msg = r.stats_json?.message || "";
              return (
              <Link key={r.id} href={`/ingestion/${r.id}`} className="block rounded-xl border p-3 hover:bg-gray-50">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500">
                      {r.source_type} · {r.strategy} · {r.mode}
                    </div>
                    <div className="truncate text-sm font-semibold">{r.source_id}</div>
                    <div className="truncate text-xs text-gray-500">{r.id}</div>
                    <div className="truncate text-[11px] text-gray-500">{stage} — {msg}</div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`text-xs font-semibold ${
                        r.status === "FAILED" ? "text-red-600" : r.status === "SUCCEEDED" ? "text-green-700" : "text-gray-700"
                      }`}
                    >
                      {r.status}
                    </div>
                    <div className="text-xs text-gray-500">{p}%</div>
                  </div>
                </div>
                <div className="mt-2">
                  <ProgressBar value={p} />
                </div>
              </Link>
            );
            })}
            {runs.length === 0 ? <div className="text-sm text-gray-500">No runs yet.</div> : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
