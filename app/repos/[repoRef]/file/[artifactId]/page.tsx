"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { useCtx } from "@/components/context-switcher";
import { apiGet } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { TracePanel } from "@/components/TracePanel";
import { EvidencePanel } from "@/components/EvidencePanel";

export default function RepoFilePage() {
  const params = useParams<{ repoRef: string; artifactId: string }>();
  const repoRef = decodeURIComponent(params.repoRef || "");
  const artifactId = params.artifactId;
  const [ctx] = useCtx();

  const [raw, setRaw] = React.useState<string>("");
  const [chunks, setChunks] = React.useState<any[]>([]);
  const [artifact, setArtifact] = React.useState<any>(null);
  const [err, setErr] = React.useState("");

  const load = async () => {
    setErr("");
    try {
      const d = await apiGet<any>(ctx, `/evidence/artifacts/${artifactId}?include_text=true&max_chunks=2000`);
      setArtifact(d.artifact);
      setChunks(d.chunks || []);
      const r = await apiGet<any>(ctx, `/evidence/artifacts/${artifactId}/raw`);
      setRaw(r.text || "");
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  React.useEffect(() => { load(); /* eslint-disable-next-line */ }, [artifactId]);

  const embCount = chunks.filter(c => c.embedding).length;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader>
          <div className="text-sm text-gray-500">Repository</div>
          <div className="text-lg font-semibold truncate">{repoRef}</div>
          <div className="text-xs text-gray-500 truncate">{artifact?.title || artifact?.source_ref || artifactId}</div>
        </CardHeader>
        <CardContent>
          {err && <div className="mb-3 text-sm text-red-600">{err}</div>}
          <div className="rounded-xl border bg-white">
            <div className="border-b px-3 py-2 text-xs text-gray-600 flex items-center justify-between">
              <div>File content</div>
              <div className="text-[11px] text-gray-500">chunks: {chunks.length} • embeddings: {embCount}</div>
            </div>
            <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap p-3 text-xs leading-relaxed">{raw}</pre>
          </div>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader>
            <div className="text-sm text-gray-500">Brain view</div>
            <div className="text-lg font-semibold">Chunks & Embeddings</div>
          </CardHeader>
          <CardContent>
            <div className="max-h-[65vh] overflow-auto space-y-2">
              {chunks.map((c) => (
                <div key={c.id} className="rounded-xl border p-2">
                  <div className="flex items-center justify-between text-[11px] text-gray-600">
                    <div>chunk #{c.chunk_index}</div>
                    <div className="text-gray-500">
                      {c.embedding ? `emb: ${c.embedding.model} • dim ${c.embedding.dim ?? "?"} • norm ${c.embedding.norm?.toFixed?.(2) ?? "?"}` : "emb: —"}
                    </div>
                  </div>
                  <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap rounded-lg bg-gray-50 p-2 text-[11px]">{(c.text || "").slice(0, 900)}</pre>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="text-[11px] text-gray-500">
          This view shows how the repository file is chunked and embedded. Retrieval uses these chunks as evidence in Chat.
        </div>
      </div>
    </div>
  );
}
