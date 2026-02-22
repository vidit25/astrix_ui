"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCtx } from "@/components/context-switcher";
import { apiGet } from "@/lib/api";
import { EvidencePanel } from "@/components/EvidencePanel";
export default function EvidencePage() {
  const [ctx] = useCtx();
  const [items, setItems] = React.useState<any[]>([]);
  const [chunks, setChunks] = React.useState<any[]>([]);
  const [sel, setSel] = React.useState<string>("");
  const [err, setErr] = React.useState("");

  const load = async () => {
    setErr("");
    try {
      const d = await apiGet<any>(ctx, "/artifacts?limit=50");
      setItems(d.items || []);
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  const loadChunks = async (id: string) => {
    setErr("");
    setSel(id);
    try {
      const d = await apiGet<any>(ctx, `/artifacts/${id}/chunks?limit=50`);
      setChunks(d.items || []);
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  React.useEffect(() => { load(); }, []);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">Evidence</div>
            <div className="text-lg font-semibold">Artifacts</div>
          </div>
          <Button variant="secondary" onClick={load}>Refresh</Button>
        </CardHeader>
        <CardContent>
          {err && <div className="mb-2 text-sm text-red-600">{err}</div>}
          <div className="space-y-2 max-h-[70vh] overflow-auto">
            {items.map(a => (
              <button key={a.id} onClick={() => loadChunks(a.id)} className={`w-full text-left rounded-2xl border p-3 hover:bg-gray-50 ${sel===a.id ? "border-black" : "border-gray-200"}`}>
                <div className="text-sm font-medium truncate">{a.title || a.source_ref}</div>
                <div className="text-xs text-gray-500 truncate">{a.source_type} • {a.id}</div>
              </button>
            ))}
            {!items.length && <div className="text-sm text-gray-500">No artifacts yet. Run ingest or execute review.</div>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="text-sm text-gray-500">Evidence</div>
          
          <div className="text-lg font-semibold">Chunks</div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-[70vh] overflow-auto">
            {chunks.map(c => (
              <div key={c.id} className="rounded-2xl border border-gray-200 p-3">
                <div className="text-xs text-gray-500">#{c.chunk_index} • {c.id}</div>
                <pre className="mt-2 whitespace-pre-wrap text-xs">{c.text}</pre>
              </div>
            ))}
            {!sel && <div className="text-sm text-gray-500">Select an artifact to see chunks.</div>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
