"use client";

import * as React from "react";

type Participant = { id: string; label: string };
type Message = { from: string; to: string; text: string; dashed: boolean };

function parseMermaidSequence(src: string): { participants: Participant[]; messages: Message[] } | null {
  const s = (src || "").trim();
  if (!s) return null;
  const lines = s.split("\n").map(l => l.trim()).filter(Boolean);
  if (!lines[0]?.startsWith("sequenceDiagram")) return null;

  const participants: Participant[] = [];
  const pIndex = new Map<string, number>();
  const messages: Message[] = [];

  const ensureParticipant = (id: string, label?: string) => {
    if (!id) return;
    if (!pIndex.has(id)) {
      pIndex.set(id, participants.length);
      participants.push({ id, label: label || id });
    } else if (label) {
      const idx = pIndex.get(id)!;
      participants[idx] = { id, label };
    }
  };

  for (const line of lines.slice(1)) {
    // participant A as Label
    const mP = line.match(/^participant\s+([A-Za-z0-9_]+)(\s+as\s+(.+))?$/i);
    if (mP) {
      const id = mP[1];
      const label = (mP[3] || id).trim();
      ensureParticipant(id, label);
      continue;
    }

    // A->>B: message OR A-->>B: message
    const mM = line.match(/^([A-Za-z0-9_]+)\s*(-{1,2}>>)\s*([A-Za-z0-9_]+)\s*:\s*(.+)$/);
    if (mM) {
      const from = mM[1];
      const arrow = mM[2];
      const to = mM[3];
      const text = (mM[4] || "").trim();
      ensureParticipant(from);
      ensureParticipant(to);
      messages.push({ from, to, text, dashed: arrow.startsWith("--") });
      continue;
    }
  }

  if (!participants.length) return null;
  return { participants, messages };
}

export function SequenceDiagram(props: { mermaid: string }) {
  const parsed = React.useMemo(() => parseMermaidSequence(props.mermaid), [props.mermaid]);

  if (!parsed) {
    return (
      <div className="rounded-xl border bg-white p-3">
        <div className="text-sm font-semibold text-gray-900">Diagram</div>
        <div className="mt-1 text-xs text-gray-500">Mermaid sequenceDiagram not detected. Showing source.</div>
        <pre className="mt-3 whitespace-pre-wrap rounded-lg border bg-gray-50 p-3 text-[12px]">{props.mermaid}</pre>
      </div>
    );
  }

  const { participants, messages } = parsed;

  // Layout
  const padX = 24;
  const topY = 24;
  const headerH = 32;
  const lifelineTop = topY + headerH + 10;
  const rowH = 46;
  const lifelineH = Math.max(1, messages.length) * rowH + 30;

  const colW = 190;
  const width = padX * 2 + (participants.length - 1) * colW + 220;
  const height = lifelineTop + lifelineH + 24;

  const xFor = (id: string) => {
    const i = participants.findIndex(p => p.id === id);
    return padX + i * colW + 110;
  };

  const arrowMarkerId = "arrow";
  const dashedMarkerId = "arrowDashed";

  return (
    <div className="rounded-xl border bg-white p-3 overflow-auto">
      <svg width={width} height={height} role="img" aria-label="Sequence diagram">
        <defs>
          <marker id={arrowMarkerId} markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" />
          </marker>
          <marker id={dashedMarkerId} markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" />
          </marker>
        </defs>

        {/* Participants */}
        {participants.map((p, i) => {
          const x = padX + i * colW + 40;
          const cx = xFor(p.id);
          return (
            <g key={p.id}>
              <rect x={x} y={topY} rx="10" ry="10" width={140} height={headerH} fill="white" stroke="currentColor" opacity="0.85" />
              <text x={x + 70} y={topY + 21} textAnchor="middle" fontSize="12" fill="currentColor">
                {p.label}
              </text>
              {/* lifeline */}
              <line x1={cx} y1={lifelineTop} x2={cx} y2={lifelineTop + lifelineH} stroke="currentColor" strokeDasharray="6 6" opacity="0.5" />
            </g>
          );
        })}

        {/* Messages */}
        {messages.map((m, idx) => {
          const y = lifelineTop + 20 + idx * rowH;
          const x1 = xFor(m.from);
          const x2 = xFor(m.to);
          const leftToRight = x2 >= x1;
          const textX = (x1 + x2) / 2;
          const labelY = y - 8;

          return (
            <g key={idx}>
              <text x={textX} y={labelY} textAnchor="middle" fontSize="12" fill="currentColor" opacity="0.9">
                {m.text}
              </text>
              <line
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray={m.dashed ? "6 6" : undefined}
                markerEnd={`url(#${m.dashed ? dashedMarkerId : arrowMarkerId})`}
              />
              {/* activation hint */}
              <rect x={leftToRight ? x2 - 6 : x2 - 6} y={y - 10} width={12} height={20} fill="currentColor" opacity="0.08" />
            </g>
          );
        })}
      </svg>

      <div className="mt-3 text-[11px] text-gray-500">
        Rendered locally from Mermaid <code>sequenceDiagram</code> syntax (air‑gapped safe).
      </div>
    </div>
  );
}
