"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCtx } from "@/components/context-switcher";
import { apiGet, apiPost, apiBaseUrl, buildHeaders } from "@/lib/api";
import { Input } from "@/components/ui/input";

export default function IngestWizardPage() {
  const [ctx] = useCtx();
  const [connectors, setConnectors] = React.useState<any[]>([]);
  const [sel, setSel] = React.useState<string>("");
  const [mode, setMode] = React.useState("ON_DEMAND");
  const [strategy, setStrategy] = React.useState("REST_ITEMS");
  const [out, setOut] = React.useState<string>("");
  const [err, setErr] = React.useState("");
  const [zipName, setZipName] = React.useState("");
  const [zipFile, setZipFile] = React.useState<File | null>(null);
  const [zipBusy, setZipBusy] = React.useState(false);

  const selected = React.useMemo(() => connectors.find(c => c.id === sel), [connectors, sel]);

  const load = async () => {
    setErr("");
    try {
      const d = await apiGet<any>(ctx, "/connectors");
      setConnectors(d.items || []);
      if (!sel && (d.items||[])[0]?.id) setSel((d.items||[])[0].id);
      const first = (d.items||[])[0];
      if (first) {
        setMode(first.default_mode || "ON_DEMAND");
        setStrategy(first.default_strategy || "REST_ITEMS");
      }
    } catch (e:any) { setErr(e.message || String(e)); }
  };

  const start = async () => {
    setErr(""); setOut("");
    try {
      const body:any = {};
      // Allow override for this run (otherwise backend uses connector defaults)
      if (mode) body.mode = mode;
      if (strategy) body.strategy = strategy;

      const d = await apiPost<any>(
        ctx,
        `/ingest/start?connector_id=${encodeURIComponent(sel)}`,
        body
      );

      setOut(JSON.stringify(d, null, 2));
      const runId = d.ingest_run_id;
      if (runId) window.location.href = `/ingestion/${runId}`;
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  const uploadZip = async () => {
    setErr("");
    setOut("");
    if (!zipFile) {
      setErr("Choose a .zip file first");
      return;
    }
    setZipBusy(true);
    try {
      const base = apiBaseUrl(ctx);
      const fd = new FormData();
      fd.append("file", zipFile);
      if (zipName.trim()) fd.append("repo_name", zipName.trim());

      const r = await fetch(`${base.replace(/\/+$/, "")}/ingest/upload-zip`, {
        method: "POST",
        headers: { ...buildHeaders(ctx) },
        body: fd,
      });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      const j = await r.json();
      setOut(JSON.stringify(j, null, 2));
      const runId = j.ingest_run_id;
      if (runId) window.location.href = `/ingestion/${runId}`;
    } catch (e: any) {
      setErr(e.message || String(e));
    } finally {
      setZipBusy(false);
    }
  };



  React.useEffect(()=>{ load(); }, []);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Ingestion</div>
          <div className="text-lg font-semibold">Wizard (Real scenario scaffolding)</div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            {err && <div className="text-sm text-red-600">{err}</div>}
            <div className="text-sm font-semibold">1) Select connector</div>
            <select className="w-full rounded-xl border p-2" value={sel} onChange={(e)=>setSel(e.target.value)}>
              {connectors.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
            </select>

            <div className="text-sm font-semibold">2) Confirm run configuration</div>
            <div className="rounded-2xl border p-3 text-xs text-gray-600 space-y-1">
              <div><span className="font-medium">Connector:</span> {selected?.name || "—"}</div>
              <div><span className="font-medium">Type:</span> {selected?.type || "—"}</div>
              <div><span className="font-medium">Repo/Wiki:</span> {(selected?.config_json?.repo || selected?.config_json?.wiki || selected?.config_json?.repository || selected?.config_json?.repo_name || "(derived from connector name)")}</div>
            </div>

            <div className="text-sm font-semibold">3) Start ingest</div>
            <select className="w-full rounded-xl border p-2" value={mode} onChange={(e)=>setMode(e.target.value)}>
              <option value="ON_DEMAND">ON_DEMAND</option>
              <option value="FULL">FULL</option>
              <option value="INCREMENTAL">INCREMENTAL</option>
            </select>
            <select className="w-full rounded-xl border p-2" value={strategy} onChange={(e)=>setStrategy(e.target.value)}>
              <option value="REST_ITEMS">REST_ITEMS</option>
              <option value="GIT_CLONE">GIT_CLONE</option>
            </select>
            <Button onClick={start} disabled={!sel}>Start ingest</Button>

            <div className="text-xs text-gray-500">
              This uses existing backend ingest scaffolding. Next stage we’ll map connector config → ADO API calls + indexing pipeline.
            </div>

            <div className="h-px bg-gray-200 my-2" />

            <div className="text-sm font-semibold">4) Upload a repository ZIP (local ingestion)</div>
            <div className="rounded-2xl border p-3 space-y-2">
              <div className="text-xs text-gray-600">
                Upload a .zip of a codebase. Astrix will extract it inside the stack and ingest it like a normal repo.
              </div>
              <Input placeholder="Optional repo name" value={zipName} onChange={(e) => setZipName(e.target.value)} />
              <input
                type="file"
                accept=".zip"
                onChange={(e) => setZipFile(e.target.files?.[0] || null)}
              />
              <Button onClick={uploadZip} disabled={zipBusy || !zipFile}>
                {zipBusy ? "Uploading…" : "Upload & Ingest ZIP"}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-semibold">Output</div>
            <pre className="rounded-2xl bg-gray-50 p-3 text-xs overflow-auto min-h-[260px]">{out || "—"}</pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
