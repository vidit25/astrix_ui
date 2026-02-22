"use client";

import * as React from "react";
import { SequenceDiagram } from "@/components/diagrams/SequenceDiagram";

type TraceStep = { step: string; t_ms?: number; [k: string]: any };

export function AssistantAnswerCard(props: {
  query: string;
  answerMarkdown: string;
  diagramMermaid?: string | null;
  diagramNote?: string | null;
  rawText?: string;
  evidence: any[];
  traceSteps: TraceStep[];
  retrievalStats?: any;
  answerMode: "EXPLAIN" | "EXTRACTIVE";
}) {
  const {
    query,
    answerMarkdown,
    diagramMermaid,
    diagramNote,
    rawText,
    evidence,
    traceSteps,
    retrievalStats,
    answerMode,
  } = props;

  const [tab, setTab] = React.useState<"answer" | "diagram" | "evidence" | "trace">("answer");

  const llmStep = (traceSteps || []).find((s) => s.step === "llm_generate");
  const llmSkipped = (traceSteps || []).find((s) => s.step === "llm_generate_skipped");
  const provider = (llmStep?.provider || llmSkipped?.provider || "none") as string;

  const sources = Array.isArray(evidence) ? evidence : [];
  const hasSources = sources.length > 0;

  const TabBtn = (p: { id: typeof tab; label: string }) => (
    <button
      onClick={() => setTab(p.id)}
      className={`text-sm px-3 py-1 rounded-full ${
        tab === p.id ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700"
      }`}
      type="button"
    >
      {p.label}
    </button>
  );

  return (
    <div className="max-w-[82%] w-full rounded-2xl border bg-white px-5 py-4 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs text-gray-500">Astrix Brain</div>
          <div className="mt-1 text-base font-semibold text-gray-900">Answer</div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full border px-2 py-0.5 text-[11px] text-gray-700">
              Mode: <span className="font-medium">{answerMode === "EXPLAIN" ? "Explain" : "Extractive"}</span>
            </span>
            <span className="rounded-full border px-2 py-0.5 text-[11px] text-gray-700">
              LLM: <span className="font-medium">{provider || "none"}</span>
            </span>
          </div>

          {retrievalStats ? (
            <div className="text-[11px] text-gray-500">
              hits: <span className="font-medium">{retrievalStats.sources_used ?? "—"}</span> · top_k:{" "}
              <span className="font-medium">{retrievalStats.top_k ?? "—"}</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Question */}
      <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-900">
        <div className="text-xs font-medium text-gray-600">Question</div>
        <div className="mt-1 whitespace-pre-wrap leading-relaxed">{query || ""}</div>
      </div>

      {/* Tabs */}
      <div className="mt-4">
        <div className="flex items-center gap-2 border-b pb-2">
          <TabBtn id="answer" label="Answer" />
          <TabBtn id="diagram" label="Diagram" />
          <TabBtn id="evidence" label="Evidence" />
          <TabBtn id="trace" label="Trace" />
        </div>

        {tab === "answer" ? (
          <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-900">
            {answerMarkdown || rawText || ""}
          </div>
        ) : null}

        {tab === "diagram" ? (
          <div className="mt-3">
            {diagramMermaid ? (
              <SequenceDiagram mermaid={diagramMermaid} />
            ) : (
              <div className="rounded-xl border bg-white p-3">
                <div className="text-sm font-semibold text-gray-900">Sequence diagram</div>
                <div className="mt-1 text-sm text-gray-700">
                  {diagramNote ||
                    "Not enough evidence to generate a sequence diagram. Index the entrypoint controller/facade, the service layer, and the integration client/webhook handlers."}
                </div>
              </div>
            )}
          </div>
        ) : null}

        {tab === "evidence" ? (
          <div className="mt-3">
            {!hasSources ? (
              <div className="text-sm text-gray-500">No evidence was returned for this answer yet.</div>
            ) : (
              <div className="space-y-3">
                {sources.map((s: any, i: number) => (
                  <div key={i} className="rounded-xl border bg-white p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-gray-800 truncate">
                          [{i + 1}] {(s.source_type || "SOURCE").toString()}
                        </div>
                        <div className="mt-0.5 text-[11px] text-gray-600 truncate">
                          {s.path || s.source_id || "(unknown)"}
                        </div>
                      </div>
                      <div className="shrink-0 text-[11px] text-gray-600">
                        score:{" "}
                        <span className="font-medium">{typeof s.score === "number" ? s.score.toFixed(3) : "—"}</span>
                      </div>
                    </div>

                    {s.snippet ? (
                      <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-[12px] text-gray-900 border">
                        {s.snippet}
                      </pre>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {tab === "trace" ? (
          <div className="mt-3">
            <pre className="max-h-72 overflow-auto rounded-xl border bg-gray-50 p-3 text-[12px] text-gray-900">
              {JSON.stringify({ retrievalStats, traceSteps }, null, 2)}
            </pre>
          </div>
        ) : null}
      </div>

      {/* Collapsible Sources (always available, separate from Evidence tab) */}
      <div className="mt-4">
        <details className="group rounded-xl border bg-white p-3">
          <summary className="cursor-pointer list-none select-none">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-gray-900">
                Sources <span className="text-gray-500">({sources.length})</span>
              </div>
              <div className="text-xs text-gray-500 group-open:hidden">Expand</div>
              <div className="text-xs text-gray-500 hidden group-open:block">Collapse</div>
            </div>

            {!hasSources ? (
              <div className="mt-1 text-xs text-gray-500">No evidence was returned for this answer yet.</div>
            ) : (
              <div className="mt-1 text-xs text-gray-500">Click to view file paths and excerpts.</div>
            )}
          </summary>

          {hasSources ? (
            <div className="mt-3 space-y-3">
              {sources.map((s: any, i: number) => (
                <div key={i} className="rounded-xl bg-gray-50 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-gray-800 truncate">
                        [{i + 1}] {(s.source_type || "SOURCE").toString()}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-600 truncate">
                        {s.path || s.source_id || "(unknown)"}
                      </div>
                    </div>
                    <div className="shrink-0 text-[11px] text-gray-600">
                      score:{" "}
                      <span className="font-medium">{typeof s.score === "number" ? s.score.toFixed(3) : "—"}</span>
                    </div>
                  </div>

                  {s.snippet ? (
                    <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-2 text-[12px] text-gray-900 border">
                      {s.snippet}
                    </pre>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </details>
      </div>
    </div>
  );
}
