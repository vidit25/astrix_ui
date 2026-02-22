"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { useWorkspace } from "@/lib/workspace";
import { apiGet, apiPost } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function ProgressBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
      <div className="h-2 bg-black" style={{ width: `${v}%` }} />
    </div>
  );
}

export default function IngestionRunPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { ctx } = useWorkspace();

  const [run, setRun] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [err, setErr] = useState<string>("");

  const [files, setFiles] = useState<any[]>([]);
  const [filesTotal, setFilesTotal] = useState<number>(0);
  const [fileStatus, setFileStatus] = useState<string>("ALL");
  const [fileQ, setFileQ] = useState<string>("");
  const [fileOffset, setFileOffset] = useState<number>(0);
  const fileLimit = 200;

  const progress = Number(run?.stats_json?.progress ?? 0);
  const stage = run?.stats_json?.stage || "";
  const message = run?.stats_json?.message || "";

  const refresh = async () => {
    if (!ctx || !id) return;
    setErr("");
    try {
      const d = await apiGet<any>(ctx, `/ingest/runs/${id}`);
      setRun(d);
      const ev = await apiGet<any>(ctx, `/ingest/runs/${id}/events?limit=200`);
      setEvents(ev.items || []);

      // Per-file tracking (best-effort)
      const qs = new URLSearchParams();
      if (fileStatus !== "ALL") qs.set("status", fileStatus);
      if (fileQ.trim()) qs.set("q", fileQ.trim());
      qs.set("limit", String(fileLimit));
      qs.set("offset", String(fileOffset));
      const f = await apiGet<any>(ctx, `/ingest/runs/${id}/files?${qs.toString()}`);
      setFiles(f.items || []);
      setFilesTotal(Number(f.total || 0));
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  useEffect(() => {
    refresh();
    if (!ctx || !id) return;
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx?.tenantId, ctx?.workspaceId, ctx?.baseUrl, id, fileStatus, fileQ, fileOffset]);

  // refresh file list when filters change
  useEffect(() => {
    setFileOffset(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileStatus, fileQ]);

  const canCancel = run?.status === "QUEUED";
  const canRequeue = run?.status === "FAILED";

  const cancel = async () => {
    if (!ctx || !id) return;
    setErr("");
    try {
      await apiPost(ctx, `/ingest/runs/${id}/cancel`, {});
      await refresh();
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  const requeue = async () => {
    if (!ctx || !id) return;
    setErr("");
    try {
      await apiPost(ctx, `/ingest/runs/${id}/requeue`, {});
      await refresh();
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-500">Ingestion Run</div>
          <div className="text-xl font-semibold font-mono">{id}</div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/ingestion" className="text-sm underline">
            Back
          </Link>
          <Button variant="ghost" onClick={refresh}>
            Refresh
          </Button>
        </div>
      </div>

      {err ? <div className="text-sm text-red-600">{err}</div> : null}
      {!ctx ? <div className="text-sm text-gray-500">Workspace context not set.</div> : null}

      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Status</div>
          <div className="flex items-center justify-between">
            <div className="text-lg font-semibold">{run?.status || "—"}</div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" disabled={!canCancel} onClick={cancel} title={canCancel ? "Cancel" : "Cancel is only supported for QUEUED runs in v1.2"}>
                Cancel
              </Button>
              <Button variant="ghost" disabled={!canRequeue} onClick={requeue} title={canRequeue ? "Requeue" : "Requeue is only supported for FAILED runs"}>
                Requeue
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="text-xs text-gray-500">{stage} — {message}</div>
          <ProgressBar value={progress} />
          <div className="text-xs text-gray-500">{progress}%</div>
          {run?.error ? <div className="text-xs text-red-600">Error: {String(run.error)}</div> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Files</div>
          <div className="flex items-center justify-between gap-3">
            <div className="text-lg font-semibold">Indexed / Skipped / Failed</div>
            <div className="text-xs text-gray-500">{filesTotal.toLocaleString()} tracked</div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              "ALL",
              "QUEUED",
              "DOWNLOADING",
              "EMBEDDING",
              "INDEXED",
              "SKIPPED",
              "FAILED",
            ].map((s) => (
              <button
                key={s}
                onClick={() => setFileStatus(s)}
                className={`rounded-full border px-3 py-1 text-xs ${fileStatus === s ? "bg-black text-white" : "bg-white"}`}
              >
                {s}
              </button>
            ))}
            <input
              value={fileQ}
              onChange={(e) => setFileQ(e.target.value)}
              placeholder="Filter path…"
              className="ml-auto w-full sm:w-80 rounded-xl border px-3 py-2 text-sm"
            />
          </div>

          <div className="overflow-auto rounded-xl border">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="text-left p-2">Status</th>
                  <th className="text-left p-2">Path</th>
                  <th className="text-left p-2">Size</th>
                  <th className="text-left p-2">Reason</th>
                </tr>
              </thead>
              <tbody>
                {files.map((f) => (
                  <tr key={f.id} className="border-t">
                    <td className="p-2 font-mono text-xs">{f.status}</td>
                    <td className="p-2 font-mono text-xs whitespace-nowrap">{f.path}</td>
                    <td className="p-2 text-xs text-gray-600">{typeof f.size_bytes === "number" ? `${Math.round(f.size_bytes / 1024)} KB` : "—"}</td>
                    <td className="p-2 text-xs text-gray-600">{f.reason || ""}</td>
                  </tr>
                ))}
                {files.length === 0 ? (
                  <tr>
                    <td className="p-3 text-sm text-gray-500" colSpan={4}>
                      No tracked files for this filter.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-500">
              Showing {files.length.toLocaleString()} of {filesTotal.toLocaleString()}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                disabled={fileOffset <= 0}
                onClick={() => setFileOffset((o) => Math.max(0, o - fileLimit))}
              >
                Prev
              </Button>
              <Button
                variant="ghost"
                disabled={fileOffset + fileLimit >= filesTotal}
                onClick={() => setFileOffset((o) => o + fileLimit)}
              >
                Next
              </Button>
            </div>
          </div>
          <div className="text-xs text-gray-500">
            Note: tracking is bounded by <code>INGEST_TRACK_FILES_MAX</code> (default 100) to keep DB + UI responsive.
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Timeline</div>
          <div className="text-lg font-semibold">Events</div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {events.map((e) => (
              <div key={e.id} className="rounded-xl border p-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold">{e.stage}</div>
                  <div className="text-xs text-gray-500">{e.progress ?? ""}%</div>
                </div>
                {e.message ? <div className="text-xs text-gray-600 mt-1">{e.message}</div> : null}
              </div>
            ))}
            {events.length === 0 ? <div className="text-sm text-gray-500">No events yet.</div> : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Raw</div>
          <div className="text-lg font-semibold">Run JSON</div>
        </CardHeader>
        <CardContent>
          <pre className="rounded-xl border bg-white p-4 text-xs overflow-auto">{JSON.stringify(run, null, 2)}</pre>
        </CardContent>
      </Card>
    </div>
  );
}
