"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCtx } from "@/components/context-switcher";
import { apiGet, apiPost, apiBaseUrl, buildHeaders } from "@/lib/api";

export default function IngestPage() {
  const [ctx] = useCtx();
  const [items, setItems] = React.useState<any[]>([]);
  const [err, setErr] = React.useState("");

  const [type, setType] = React.useState("ADO");
  const [name, setName] = React.useState("Azure DevOps");
  const [configJson, setConfigJson] = React.useState(
    '{\n  "org": "my-org",\n  "project": "my-project",\n  "repo": "my-repo",\n  "wiki": "my-wiki"\n}'
  );
  const [secretRef, setSecretRef] = React.useState("dev://pat");
  const [enabled, setEnabled] = React.useState(true);
  const [defaultMode, setDefaultMode] = React.useState("ON_DEMAND");
  const [defaultStrategy, setDefaultStrategy] = React.useState("REST_ITEMS");

  const [zipName, setZipName] = React.useState("");
  const [zipFile, setZipFile] = React.useState<File | null>(null);
  const [zipBusy, setZipBusy] = React.useState(false);
  const [zipOut, setZipOut] = React.useState("");

  const load = async () => {
    setErr("");
    try {
      const d = await apiGet<any>(ctx, "/connectors");
      setItems(d.items || []);
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  const create = async () => {
    setErr("");
    try {
      const cfg = JSON.parse(configJson);
      await apiPost<any>(ctx, "/connectors", {
        type,
        name,
        config_json: cfg,
        default_mode: defaultMode,
        default_strategy: defaultStrategy,
        secret_ref: secretRef || null,
        is_enabled: enabled,
      });
      await load();
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  const runNow = async (connectorId: string) => {
    setErr("");
    try {
      const d = await apiPost<any>(
        ctx,
        `/ingest/start?connector_id=${encodeURIComponent(connectorId)}`,
        {}
      );
      const runId = d.ingest_run_id;
      if (runId) window.location.href = `/ingestion/${runId}`;
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  const uploadZip = async () => {
    setErr("");
    setZipOut("");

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

      // IMPORTANT:
      // buildHeaders(ctx) often includes "Content-Type: application/json"
      // which breaks multipart/form-data. We must NOT set Content-Type here.
      const headers = buildHeaders(ctx) as Record<string, string>;
      const { ["Content-Type"]: _ct, ["content-type"]: _ct2, ...safeHeaders } = headers;

      const r = await fetch(`${base.replace(/\/+$/, "")}/ingest/upload-zip`, {
        method: "POST",
        headers: safeHeaders,
        body: fd,
      });

      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);

      const j = await r.json();
      setZipOut(JSON.stringify(j, null, 2));

      const runId = j.ingest_run_id;
      if (runId) window.location.href = `/ingestion/${runId}`;
    } catch (e: any) {
      setErr(e.message || String(e));
    } finally {
      setZipBusy(false);
    }
  };

  React.useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">Ingestion</div>
            <div className="text-lg font-semibold">Configure Connectors</div>
          </div>
          <Button variant="secondary" onClick={load}>
            Refresh
          </Button>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            {err && <div className="text-sm text-red-600">{err}</div>}

            <div className="text-sm font-semibold">Create connector</div>
            <div className="grid grid-cols-1 gap-2">
              <Input
                value={type}
                onChange={(e) => setType(e.target.value)}
                placeholder="type (ADO, GITHUB, ...)"
              />
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="name" />
              <Input
                value={secretRef}
                onChange={(e) => setSecretRef(e.target.value)}
                placeholder="secret_ref (dev://pat or vault ref)"
              />

              <div className="grid grid-cols-2 gap-2">
                <select
                  className="w-full rounded-xl border p-2 text-sm"
                  value={defaultMode}
                  onChange={(e) => setDefaultMode(e.target.value)}
                >
                  <option value="ON_DEMAND">ON_DEMAND</option>
                  <option value="FULL">FULL</option>
                  <option value="INCREMENTAL">INCREMENTAL</option>
                </select>

                <select
                  className="w-full rounded-xl border p-2 text-sm"
                  value={defaultStrategy}
                  onChange={(e) => setDefaultStrategy(e.target.value)}
                >
                  <option value="REST_ITEMS">REST_ITEMS</option>
                  <option value="GIT_CLONE">GIT_CLONE</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                />
                enabled
              </label>

              <Textarea value={configJson} onChange={(e) => setConfigJson(e.target.value)} />
              <Button onClick={create}>Create</Button>
            </div>

            <div className="text-xs text-gray-500">
              Later we’ll map this to real ADO ingest (repos, wiki, pipelines). For now it persists
              configuration and is audit-logged.
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-sm font-semibold">Existing connectors</div>
            <div className="space-y-2">
              {items.map((c) => (
                <div key={c.id} className="rounded-2xl border border-gray-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">
                        {c.name}{" "}
                        <span className="text-xs text-gray-500">({c.type})</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        mode: {c.default_mode || "ON_DEMAND"} • strategy:{" "}
                        {c.default_strategy || "REST_ITEMS"}
                      </div>
                      <div className="text-xs text-gray-500 break-words">{c.id}</div>
                    </div>
                    <Button size="sm" onClick={() => runNow(c.id)} disabled={!c.is_enabled}>
                      Run now
                    </Button>
                  </div>
                  <pre className="mt-2 overflow-auto rounded-xl bg-gray-50 p-2 text-xs">
                    {JSON.stringify(c, null, 2)}
                  </pre>
                </div>
              ))}
              {!items.length && <div className="text-sm text-gray-500">No connectors yet.</div>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Development</div>
          <div className="text-lg font-semibold">ZIP Upload Ingestion (Dev-only)</div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm text-gray-600">
            Upload a repository <span className="font-medium">.zip</span> and ingest it locally. This
            is intended for development/testing only.
          </div>

          {err && <div className="text-sm text-red-600">{err}</div>}

          <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
            <Input
              placeholder="Optional repo name"
              value={zipName}
              onChange={(e) => setZipName(e.target.value)}
            />
            <input
              className="rounded-xl border p-2 text-sm"
              type="file"
              accept=".zip"
              onChange={(e) => setZipFile(e.target.files?.[0] || null)}
            />
            <Button onClick={uploadZip} disabled={zipBusy || !zipFile}>
              {zipBusy ? "Uploading…" : "Upload & Ingest"}
            </Button>
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold text-gray-500">Output</div>
            <pre className="min-h-[120px] overflow-auto rounded-2xl bg-gray-50 p-3 text-xs">
              {zipOut || "—"}
            </pre>
          </div>

          <div className="text-xs text-gray-500">
            Backend route: <code>/ingest/upload-zip</code>. To disable in non-dev environments set{" "}
            <code>ENABLE_DEV_ZIP_INGEST=false</code>.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
