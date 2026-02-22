"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";
import { downloadAudit } from "@/lib/downloads/audit";

export default function CodeReviewPage() {
  const [ctx] = useCtx();
  const sp = useSearchParams();
  const repoId = sp.get("repo_id") || "";
  const branch = sp.get("branch") || "";

  const [prompt, setPrompt] = React.useState(
    "Review this repository for correctness, security, performance, and maintainability. Return a structured list of issues with severity and suggested fixes."
  );

  const REVIEW_MODE_KEY = "astrix.codeReview.reviewMode";
  const [reviewMode, setReviewMode] = React.useState<"triage" | "deep">("triage");

  React.useEffect(() => {
    try {
      const v = window.localStorage.getItem(REVIEW_MODE_KEY);
      if (v === "triage" || v === "deep") setReviewMode(v);
    } catch {}
  }, []);

  const setMode = (m: "triage" | "deep") => {
    setReviewMode(m);
    try {
      window.localStorage.setItem(REVIEW_MODE_KEY, m);
    } catch {}
  };
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState("");
  const [result, setResult] = React.useState<any>(null);

  const run = async () => {
    setLoading(true);
    setErr("");
    setResult(null);
    try {
      const r = await fetch(`${ctx.baseUrl}/code/review`, {
        method: "POST",
        headers: {
          ...buildHeaders(ctx),
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ repo_id: repoId, branch, prompt, top_k: 8, review_mode: reviewMode }),
      });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      setResult(await r.json());
    } catch (e: any) {
      setErr(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const runId = (result?.run_id || "").toString();
  const issues = Array.isArray(result?.issues) ? result.issues : [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-2xl font-semibold">Code Review</div>
          <div className="text-sm text-muted-foreground">Repo: {repoId || "—"} • Branch: {branch || "—"}</div>
        </CardHeader>
        <CardContent className="space-y-3">
          {err ? <div className="text-sm text-red-600">{err}</div> : null}
          <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5} />


          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border bg-white/60 p-1">
              <button
                type="button"
                onClick={() => setMode("triage")}
                className={`px-3 py-1.5 text-sm rounded-lg ${
                  reviewMode === "triage" ? "bg-white shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Triage
              </button>
              <button
                type="button"
                onClick={() => setMode("deep")}
                className={`px-3 py-1.5 text-sm rounded-lg ${
                  reviewMode === "deep" ? "bg-white shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Deep
              </button>
            </div>
            <div className="text-xs text-muted-foreground">
              {reviewMode === "triage"
                ? "Triage = fast, strict S0–S2 only (recommended default)."
                : "Deep = hotspot-focused, more detailed output (slower)."}
            </div>
          </div>


          <div className="flex flex-wrap gap-2">
            <Button onClick={run} disabled={loading || !repoId}>
              {loading ? "Running…" : "Run Review"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => downloadAudit(runId, { format: "pdf" })}
              disabled={loading || !runId}
              title={runId ? "Download medical-report PDF" : "Run a review to generate a report"}
            >
              Download Report (PDF)
            </Button>
            <Button
              variant="ghost"
              onClick={() => downloadAudit(runId, { format: "json" })}
              disabled={loading || !runId}
            >
              JSON
            </Button>
            {runId ? (
              <Link className="rounded-xl border px-3 py-2 text-sm hover:bg-white/60" href={`/audit/runs/${runId}`}>
                View Medical Report
              </Link>
            ) : null}
          </div>

          {runId ? <div className="text-xs text-muted-foreground">Run ID: {runId}</div> : null}
        </CardContent>
      </Card>

      {result ? (
        <Card>
          <CardHeader>
            <div className="text-lg font-semibold">Findings</div>
            <div className="text-sm text-muted-foreground">Each finding is grounded to ingested evidence where available.</div>
          </CardHeader>
          <CardContent className="space-y-3">
            {result.summary ? <div className="text-sm">{result.summary}</div> : null}
            {issues.length ? (
              <div className="space-y-2">
                {issues.map((it: any, idx: number) => (
                  <div key={idx} className="border rounded-xl p-3 text-sm bg-white/70">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium">{it.title || it.description || "Issue"}</div>
                      <div className="text-xs rounded-full px-2 py-1 bg-gray-100">{String(it.severity || "medium").toUpperCase()}</div>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {(it.file || it.path || "") + (it.line ? `:${it.line}` : "")}
                    </div>
                    {it.suggested_fix ? (
                      <pre className="mt-2 text-xs bg-gray-50 p-2 rounded-lg overflow-auto">{it.suggested_fix}</pre>
                    ) : null}
                    {it.citations ? (
                      <div className="mt-2 text-xs text-muted-foreground">Citations: {String(it.citations)}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <pre className="text-xs bg-gray-50 p-3 rounded-xl overflow-auto">{JSON.stringify(result, null, 2)}</pre>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
