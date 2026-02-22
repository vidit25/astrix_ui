"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export type ReportLine = {
  category: string;
  label: string;
  value: any;
  explanation: string;
  severity: "info" | "low" | "medium" | "high" | "critical" | string;
  citations?: any[];
};

export type BrainRun = {
  id: string;
  op_type: string;
  brain_key?: string | null;
  repo_id?: string | null;
  branch?: string | null;
  conversation_id?: string | null;
  prompt?: string | null;
  output?: any;
  evidence?: any;
  trace?: any;
  report_lines?: ReportLine[];
  created_at: string;
  actor_user_id?: string | null;
};

function sevClass(sev: string) {
  const s = (sev || "info").toLowerCase();
  if (s === "critical") return "bg-red-600 text-white";
  if (s === "high") return "bg-red-500 text-white";
  if (s === "medium") return "bg-amber-500 text-white";
  if (s === "low") return "bg-sky-700 text-white";
  return "bg-slate-200 text-slate-900";
}

function stringifyValue(v: any): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  try {
    return JSON.stringify(v, null, 2);
  } catch {
    return String(v);
  }
}

export function MedicalReportViewer({
  run,
  baseUrl,
}: {
  run: BrainRun;
  baseUrl: string;
}) {
  const [q, setQ] = React.useState("");
  const [sev, setSev] = React.useState<string>("all");
  const [cat, setCat] = React.useState<string>("all");
  const [expanded, setExpanded] = React.useState<Record<number, boolean>>({});

  const lines = run.report_lines || [];


  const diagnosis = React.useMemo(() => {
    // Heuristic: pick the most severe "problem" lines as clinical diagnosis.
    const severityRank: Record<string, number> = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };
    const scored = (lines || []).map((l) => {
      const sev = String(l?.severity || "info").toLowerCase();
      const cat = String(l?.category || "").toLowerCase();
      const lab = String(l?.label || "").toLowerCase();
      const isProblemish =
        cat.includes("finding") ||
        cat.includes("issue") ||
        cat.includes("risk") ||
        cat.includes("problem") ||
        lab.includes("risk") ||
        lab.includes("issue") ||
        lab.includes("bug") ||
        lab.includes("vulnerab") ||
        lab.includes("defect");
      const score = (severityRank[sev] || 0) + (isProblemish ? 1 : 0);
      return { l, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored
      .filter((x) => x.score >= 3) // medium+ or strongly problemish
      .slice(0, 3)
      .map((x) => x.l);
  }, [lines]);

  const treatmentPlan = React.useMemo(() => {
    // Heuristic: prefer recommendation/action lines, then fall back to lower-severity guidance lines.
    const isTreatment = (l: ReportLine) => {
      const cat = String(l?.category || "").toLowerCase();
      const lab = String(l?.label || "").toLowerCase();
      return (
        cat.includes("recommend") ||
        cat.includes("action") ||
        cat.includes("fix") ||
        cat.includes("mitigation") ||
        lab.includes("recommend") ||
        lab.includes("next") ||
        lab.includes("fix") ||
        lab.includes("mitigat") ||
        lab.includes("treat") ||
        lab.includes("remed")
      );
    };

    const picks = (lines || []).filter(isTreatment);
    const fallback = (lines || []).filter((l) => String(l?.severity || "").toLowerCase() !== "info");
    const merged: ReportLine[] = [];
    for (const l of [...picks, ...fallback]) {
      if (merged.includes(l)) continue;
      merged.push(l);
      if (merged.length >= 5) break;
    }
    return merged;
  }, [lines]);

  const categories = React.useMemo(() => {
    const s = new Set<string>();
    for (const l of lines) if (l?.category) s.add(l.category);
    return ["all", ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, [lines]);

  const severities = React.useMemo(() => {
    const s = new Set<string>();
    for (const l of lines) if (l?.severity) s.add(String(l.severity).toLowerCase());
    const ordered = ["critical", "high", "medium", "low", "info"];
    const extra = Array.from(s).filter(x => !ordered.includes(x)).sort();
    return ["all", ...ordered.filter(x => s.has(x)), ...extra];
  }, [lines]);

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return lines.filter((l) => {
      const okSev = sev === "all" ? true : String(l.severity || "").toLowerCase() === sev;
      const okCat = cat === "all" ? true : (l.category || "") === cat;
      if (!okSev || !okCat) return false;
      if (!needle) return true;
      const hay = [
        l.category,
        l.label,
        stringifyValue(l.value),
        l.explanation,
      ]
        .filter(Boolean)
        .join("\n")
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [lines, q, sev, cat]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xl font-semibold">Medical Report</div>
              <div className="text-sm text-muted-foreground">
                Every line is explainable, traceable, and downloadable (PDF/JSON).
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                className="rounded-lg border px-3 py-2 text-sm hover:bg-white/60"
                href={`${baseUrl}/audit/runs/${encodeURIComponent(run.id)}/download?format=pdf`}
              >
                Download PDF
              </a>
              <a
                className="rounded-lg border px-3 py-2 text-sm hover:bg-white/60"
                href={`${baseUrl}/audit/runs/${encodeURIComponent(run.id)}/download?format=json`}
              >
                Download JSON
              </a>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border bg-white/60 p-3">
              <div className="text-xs text-muted-foreground">Run ID</div>
              <div className="font-mono text-xs break-all">{run.id}</div>
            </div>
            <div className="rounded-xl border bg-white/60 p-3">
              <div className="text-xs text-muted-foreground">Operation</div>
              <div className="text-sm font-semibold">{run.op_type}</div>
              {run.brain_key ? <div className="text-xs text-muted-foreground">Brain: {run.brain_key}</div> : null}
            </div>
            <div className="rounded-xl border bg-white/60 p-3">
              <div className="text-xs text-muted-foreground">Created</div>
              <div className="text-sm">{run.created_at}</div>
              {run.repo_id ? <div className="text-xs text-muted-foreground">Repo: {run.repo_id}</div> : null}
              {run.branch ? <div className="text-xs text-muted-foreground">Branch: {run.branch}</div> : null}
            </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-2xl border bg-white/60 p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Diagnosis</div>
                <div className="text-xs text-muted-foreground">Top clinical findings</div>
              </div>
              {diagnosis.length ? (
                <ul className="mt-3 space-y-2">
                  {diagnosis.map((l, i) => (
                    <li key={`${l.label}-${i}`} className="rounded-xl border bg-white/70 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{l.label}</div>
                          <div className="mt-1 text-xs text-slate-700 whitespace-pre-wrap">
                            {String(l.explanation || "").trim() || "No explanation provided."}
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] ${sevClass(String(l.severity || "info"))}`}>
                          {String(l.severity || "info").toUpperCase()}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-3 text-sm text-muted-foreground">
                  No high-signal diagnosis lines recorded for this run.
                </div>
              )}
            </div>

            <div className="rounded-2xl border bg-white/60 p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Treatment Plan</div>
                <div className="text-xs text-muted-foreground">Recommended actions</div>
              </div>
              {treatmentPlan.length ? (
                <ul className="mt-3 space-y-2">
                  {treatmentPlan.map((l, i) => (
                    <li key={`${l.label}-${i}`} className="rounded-xl border bg-white/70 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{l.label}</div>
                          <div className="mt-1 text-xs text-slate-700 whitespace-pre-wrap">
                            {(() => {
                              const v = stringifyValue(l.value).trim();
                              if (v) return v.length > 240 ? v.slice(0, 240) + "…" : v;
                              const ex = String(l.explanation || "").trim();
                              return ex || "No treatment details provided.";
                            })()}
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] ${sevClass(String(l.severity || "info"))}`}>
                          {String(l.severity || "info").toUpperCase()}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-3 text-sm text-muted-foreground">
                  No treatment actions were recorded for this run.
                </div>
              )}
            </div>
          </div>

          </div>

          {run.prompt ? (
            <div className="mt-4 rounded-2xl border bg-white/60 p-4">
              <div className="text-sm font-semibold">Clinical Note (Prompt)</div>
              <div className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{run.prompt}</div>
            </div>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <input
              className="w-full md:w-[420px] rounded-xl border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-400"
              placeholder="Search label/value/explanation…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select
              className="rounded-xl border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-400"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "all" ? "All Categories" : c}
                </option>
              ))}
            </select>
            <select
              className="rounded-xl border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-400"
              value={sev}
              onChange={(e) => setSev(e.target.value)}
            >
              {severities.map((s) => (
                <option key={s} value={s}>
                  {s === "all" ? "All Severities" : s.toUpperCase()}
                </option>
              ))}
            </select>

            <div className="ml-auto text-sm text-muted-foreground">
              Showing <span className="font-semibold text-slate-900">{filtered.length}</span> / {lines.length} lines
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border bg-white/70">
            <div className="grid grid-cols-12 gap-2 border-b px-3 py-2 text-xs font-semibold text-slate-700">
              <div className="col-span-2">Severity</div>
              <div className="col-span-2">Category</div>
              <div className="col-span-3">Label</div>
              <div className="col-span-5">Value</div>
            </div>

            {filtered.length === 0 ? (
              <div className="p-4 text-sm text-muted-foreground">No matching lines.</div>
            ) : (
              filtered.map((l, i) => {
                const open = !!expanded[i];
                const valueText = stringifyValue(l.value);
                const showValuePre = valueText.includes("\n") || valueText.length > 120;
                return (
                  <div key={i} className="border-b last:border-b-0">
                    <button
                      className="w-full text-left"
                      onClick={() => setExpanded((s) => ({ ...s, [i]: !open }))}
                      aria-expanded={open}
                    >
                      <div className="grid grid-cols-12 gap-2 px-3 py-3 text-sm">
                        <div className="col-span-2">
                          <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${sevClass(String(l.severity))}`}>
                            {String(l.severity || "info").toUpperCase()}
                          </span>
                        </div>
                        <div className="col-span-2 font-medium text-slate-800">{l.category}</div>
                        <div className="col-span-3 text-slate-900">{l.label}</div>
                        <div className="col-span-5 text-slate-800">
                          {showValuePre ? (
                            <span className="line-clamp-2 whitespace-pre-wrap font-mono text-xs">{valueText}</span>
                          ) : (
                            <span className="line-clamp-2">{valueText}</span>
                          )}
                        </div>
                      </div>
                    </button>

                    {open ? (
                      <div className="px-3 pb-4">
                        <div className="rounded-xl border bg-white p-3">
                          <div className="text-xs font-semibold text-slate-700">Explanation</div>
                          <div className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{l.explanation || "—"}</div>

                          {l.citations && l.citations.length > 0 ? (
                            <div className="mt-3">
                              <div className="text-xs font-semibold text-slate-700">Citations</div>
                              <div className="mt-1 space-y-1">
                                {l.citations.map((c: any, j: number) => (
                                  <div key={j} className="text-xs text-slate-700">
                                    <span className="font-mono">{stringifyValue(c)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}

                          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                            <div>
                              <div className="text-xs font-semibold text-slate-700">Value (full)</div>
                              <pre className="mt-1 max-h-64 overflow-auto rounded-lg border bg-slate-50 p-2 text-xs">{valueText || "—"}</pre>
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-slate-700">Run context</div>
                              <div className="mt-1 text-xs text-slate-700">
                                <div>Op: <span className="font-mono">{run.op_type}</span></div>
                                {run.conversation_id ? <div>Conversation: <span className="font-mono">{run.conversation_id}</span></div> : null}
                                {run.repo_id ? <div>Repo: <span className="font-mono">{run.repo_id}</span></div> : null}
                                {run.branch ? <div>Branch: <span className="font-mono">{run.branch}</span></div> : null}
                              </div>

                              <div className="mt-3 text-xs text-muted-foreground">
                                Tip: keep this open while you act on findings; every action should map back to a line item.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 text-xs text-muted-foreground">
            Need the full history? Go to{" "}
            <Link className="underline hover:text-slate-900" href="/audit/runs">
              Reports → Run History
            </Link>
            .
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
