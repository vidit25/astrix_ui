"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";
import { MedicalReportViewer, type BrainRun } from "@/components/report/MedicalReportViewer";

export default function AuditRunDetailPage() {
  const params = useParams<{ runId: string }>();
  const runId = String((params as any)?.runId || "");
  const [ctx] = useCtx();

  const [run, setRun] = React.useState<BrainRun | null>(null);
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!runId) return;
    setErr("");
    setBusy(true);
    try {
      const r = await fetch(`${ctx.baseUrl}/audit/runs/${encodeURIComponent(runId)}`, { headers: buildHeaders(ctx) });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      setRun(await r.json());
    } catch (e: any) {
      setErr(e.message || String(e));
      setRun(null);
    } finally {
      setBusy(false);
    }
  }, [ctx.baseUrl, runId]);

  React.useEffect(() => { load(); }, [load]);

  if (busy && !run) {
    return (
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Loading report…</div>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">Fetching run {runId}</CardContent>
      </Card>
    );
  }

  if (err) {
    return (
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Could not load report</div>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{err}</div>
          <div className="mt-2 text-xs text-muted-foreground">Run ID: {runId}</div>
        </CardContent>
      </Card>
    );
  }

  if (!run) {
    return (
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Report not found</div>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">Run ID: {runId}</CardContent>
      </Card>
    );
  }

  return <MedicalReportViewer run={run} baseUrl={ctx.baseUrl} />;
}
