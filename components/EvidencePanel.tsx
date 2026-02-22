"use client";

import { useState } from "react";

export type EvidenceItem = {
  source_type: string;
  source_id: string;
  path?: string | null;
  score: number;
  snippet?: string | null;
  title?: string | null;
};

export function EvidencePanel({ evidence }: { evidence: EvidenceItem[] }) {
  const [open, setOpen] = useState<number | null>(null);

  if (!evidence || evidence.length === 0) return null;

  return (
    <div className="w-full rounded-xl border p-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Evidence</div>
        <div className="text-xs text-gray-500">{evidence.length} items</div>
      </div>

      <div className="mt-3 space-y-2">
        {evidence.map((e, idx) => (
          <div key={idx} className="rounded-lg border p-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-gray-500">
                  [{idx + 1}] {e.source_type}
                </div>
                <div className="truncate text-sm font-medium">
                  {e.title || e.path || e.source_id}
                </div>
                {e.path ? (
                  <div className="truncate text-xs text-gray-500">{e.path}</div>
                ) : null}
              </div>

              <div className="text-xs font-mono">
                {(e.score ?? 0).toFixed(3)}
              </div>
            </div>

            {e.snippet ? (
              <div className="mt-2">
                <button
                  className="text-xs underline"
                  onClick={() => setOpen(open === idx ? null : idx)}
                >
                  {open === idx ? "Hide" : "Show"} snippet
                </button>
                {open === idx ? (
                  <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-md bg-gray-50 p-2 text-xs">
                    {e.snippet}
                  </pre>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
