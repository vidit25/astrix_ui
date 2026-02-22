"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type TraceStep } from "@/components/TracePanel";
import { AssistantAnswerCard } from "@/components/chat/AssistantAnswerCard";
import { Textarea } from "@/components/ui/textarea";
import { useCtx } from "@/components/context-switcher";
import { apiGet, apiPost, buildHeaders } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { downloadAudit } from "@/lib/downloads/audit";

type Msg = { role: "user" | "assistant"; content: string; ts?: number };

export default function ChatPage() {
  const [ctx] = useCtx();

  const [convs, setConvs] = React.useState<any[]>([]);
  const [convId, setConvId] = React.useState<string>("");
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [q, setQ] = React.useState("");
  const [boundaryMode, setBoundaryMode] = React.useState<"INTERNAL_ONLY"|"ALLOW_EXTERNAL">("INTERNAL_ONLY");
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [evidence, setEvidence] = React.useState<any[]>([]);
  const [traceSteps, setTraceSteps] = React.useState<TraceStep[]>([]);
  const [retrievalStats, setRetrievalStats] = React.useState<any | null>(null);
  const [diagramMermaid, setDiagramMermaid] = React.useState<string | null>(null);
  const [diagramNote, setDiagramNote] = React.useState<string | null>(null);
  const [answerMode, setAnswerMode] = React.useState<"EXPLAIN"|"EXTRACTIVE">("EXPLAIN");
  const [lastRunId, setLastRunId] = React.useState<string>("");
  const refreshConvs = async () => {
    setErr("");
    try {
      const d = await apiGet<any>(ctx, "/chat/conversations?limit=30");
      setConvs(d.items || []);
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  const loadConv = async (id: string) => {
    setErr("");
    try {
      const d = await apiGet<any>(ctx, `/chat/conversations/${id}?limit=80`);
      setConvId(id);
      setMsgs((d.messages || []).map((m:any)=>({ role: m.role, content: m.content, ts: m.ts })));
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  const newConv = async () => {
    setErr("");
    try {
      const d = await apiPost<any>(ctx, "/chat/conversations", { title: title || undefined });
      setTitle("");
      await refreshConvs();
      await loadConv(d.id);
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  React.useEffect(() => { refreshConvs(); }, []);

  const sendStream = async () => {
    if (!q.trim() || !convId) return;
    setErr("");
    const userText = q.trim();
    setQ("");
    setMsgs(m => [...m, { role:"user", content: userText }]);
    setBusy(true);

    try {
      console.log("Header", buildHeaders(ctx))
      const res = await fetch(`${ctx.baseUrl}/chat/ask/stream`, {
      method: "POST",
      headers: {
      ...buildHeaders(ctx),
      "Content-Type": "application/json",
      "Accept": "text/event-stream",
     },
      body: JSON.stringify({
      conversation_id: convId,
      query: userText,
      top_k: 6,
      boundary_mode: boundaryMode,
       answer_mode: answerMode,
  }),
});
      if (!res.ok || !res.body) throw new Error(`${res.status} ${await res.text()}`);

      let assistant = "";
      setDiagramMermaid(null);
      setDiagramNote(null);
      setMsgs(m => [...m, { role:"assistant", content: "" }]);
      const reader = res.body.getReader();
      const dec = new TextDecoder("utf-8");
      let buf = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });

        // naive SSE parse
        const parts = buf.split("\n\n");
        buf = parts.pop() || "";
        for (const p of parts) {
          const lines = p.split("\n");
          const ev = (lines.find(l => l.startsWith("event:")) || "event:").slice(6).trim();
          const dataLine = (lines.find(l => l.startsWith("data:")) || "data:").slice(5).trim();
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);
          if (ev === "meta") {
            setEvidence(payload.evidence || []);
            setTraceSteps(payload.trace_steps || []);
            setRetrievalStats(payload.retrieval_stats || null);
            setDiagramMermaid(payload.diagram_mermaid || null);
            setDiagramNote(payload.diagram_note || null);
            setLastRunId((payload.run_id || "").toString());
          }
          if (ev === "token") {
            assistant += payload.t;
            setMsgs(m => {
              const copy = [...m];
              const last = copy[copy.length-1];
              if (last && last.role === "assistant") last.content = assistant;
              return copy;
            });
          }
        }
      }
    } catch (e:any) {
      setErr(e.message || String(e));
    } finally {
      setBusy(false);
      await refreshConvs();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="text-sm text-gray-500">Chats</div>
            <div className="text-lg font-semibold">Conversations</div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex gap-2">
              <Input placeholder="Optional title" value={title} onChange={(e)=>setTitle(e.target.value)} />
              <Button onClick={newConv}>New</Button>
            </div>

            <Button variant="secondary" className="w-full" onClick={refreshConvs}>Refresh</Button>

            <div className="max-h-[60vh] overflow-auto space-y-1">
              {convs.map(c => (
                <button
                  key={c.id}
                  onClick={() => loadConv(c.id)}
                  className={`w-full text-left rounded-xl px-3 py-2 text-sm hover:bg-gray-100 ${c.id===convId ? "bg-gray-100" : ""}`}
                >
                  <div className="font-medium truncate">{c.title || "Chat"}</div>
                  <div className="text-xs text-gray-500 truncate">{c.id}</div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Main chat should take the full workspace width. RHN is reserved for Context/Progress/Runs. */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Chat Console</div>
              <div className="text-lg font-semibold">{convId ? "Workspace Q&A" : "Create a conversation"}</div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-gray-600 select-none">
                <input
                  type="checkbox"
                  checked={answerMode === "EXPLAIN"}
                  onChange={(e) => setAnswerMode(e.target.checked ? "EXPLAIN" : "EXTRACTIVE")}
                />
                <span className="font-medium">Explain (local model)</span>
                <span className="text-gray-400">(Ollama if configured)</span>
              </label>
              <Button variant="secondary" onClick={() => convId && loadConv(convId)} disabled={!convId}>Reload</Button>
              <Button
                variant="ghost"
                onClick={() => downloadAudit(lastRunId, { format: "pdf" })}
                disabled={!lastRunId}
                title={lastRunId ? "Download governance report for the latest answer" : "Ask a question to generate a report"}
              >
                Download Report
              </Button>
              {lastRunId ? (
                <Link
                  className="rounded-xl border px-3 py-2 text-sm hover:bg-white/60"
                  href={`/audit/runs/${lastRunId}`}
                >
                  View Report
                </Link>
              ) : null}
            </div>
          </CardHeader>

          <CardContent>
            {err && <div className="mb-3 text-sm text-red-600">{err}</div>}
            {!convId && <div className="text-sm text-gray-500">Create a new conversation on the left.</div>}

            <div className="space-y-3">
              {msgs.map((m, idx) => {
                const isLastAssistant = m.role === "assistant" && idx === msgs.length - 1;
                if (m.role === "assistant" && isLastAssistant) {
                  const lastUser = [...msgs].reverse().find(x => x.role === "user")?.content || "";
                  return (
                    <div key={idx} className="flex justify-start">
                      <AssistantAnswerCard
                        query={lastUser}
                        answerMarkdown={m.content || ""}
                        diagramMermaid={diagramMermaid}
                        diagramNote={diagramNote}
                        rawText={m.content || ""}
                        evidence={evidence || []}
                        traceSteps={traceSteps || []}
                        retrievalStats={retrievalStats}
                        answerMode={answerMode}
                      />
                    </div>
                  );
                }

                return (
                  <div key={idx} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                    <div
                      className={
                        m.role === "user"
                          ? "max-w-[82%] rounded-2xl bg-black px-4 py-3 text-sm text-white"
                          : "max-w-[82%] rounded-2xl bg-white border px-4 py-3 text-sm text-gray-900"
                      }
                    >
                      <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex gap-2">
              <Textarea value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Ask a question…" />
              <Button onClick={sendStream} disabled={busy || !q.trim() || !convId}>{busy ? "…" : "Send"}</Button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-gray-600">
              <label className="flex items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={boundaryMode === "ALLOW_EXTERNAL"}
                  onChange={(e)=>setBoundaryMode(e.target.checked ? "ALLOW_EXTERNAL" : "INTERNAL_ONLY")}
                />
                <span className="font-medium">Allow outside-world knowledge</span>
                <span className="text-gray-500">(when evidence is missing)</span>
              </label>
              <div className="text-gray-500">
                Mode: <span className="font-medium">{boundaryMode === "INTERNAL_ONLY" ? "Workspace-only" : "Workspace + world"}</span>
              </div>
            </div>

            {/* product surface: keep internal notes out of the chat UI */}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}