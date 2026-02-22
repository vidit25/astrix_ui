"use client";

export type TraceStep = {
  step: string;
  t_ms?: number;
  [k: string]: any;
};

export function TracePanel({ steps }: { steps?: TraceStep[] | null }) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="w-full rounded-xl border p-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Brain Trace</div>
        <div className="text-xs text-gray-500">{steps.length} steps</div>
      </div>

      <div className="mt-3 space-y-2">
        {steps.map((s, idx) => (
          <div key={idx} className="rounded-lg border p-2">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium">{s.step}</div>
              <div className="text-xs font-mono text-gray-600">
                {typeof s.t_ms === "number" ? `${s.t_ms}ms` : ""}
              </div>
            </div>
            <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-gray-50 p-2 text-xs text-gray-700">
              {JSON.stringify(
                Object.fromEntries(Object.entries(s).filter(([k]) => k !== "step" && k !== "t_ms")),
                null,
                2
              )}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
