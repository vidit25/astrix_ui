"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCtx } from "@/components/context-switcher";
import { apiPost } from "@/lib/api";
import Link from "next/link";

export default function ExecutePage() {
  const [ctx] = useCtx();
  const [repoId, setRepoId] = React.useState("");
  const [useRag, setUseRag] = React.useState(true);
  const [riskEngine, setRiskEngine] = React.useState<"rules"|"rag"|"hybrid">("hybrid");
  const [out, setOut] = React.useState<any>(null);
  const [err, setErr] = React.useState("");

  const run = async () => {
    setErr(""); setOut(null);
    try {
      const idem = `ui-${Date.now()}`;
      const res = await apiPost<any>(ctx, `/execute/repo-review/${repoId}?use_rag=${useRag}&risk_engine=${riskEngine}`, undefined, { "Idempotency-Key": idem });
      setOut(res);
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-lg font-semibold">Execute</div>
          <div className="text-sm text-gray-500">Run a Repo Review against the selected repository.</div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="Repository UUID (from seed output)" value={repoId} onChange={(e)=>setRepoId(e.target.value)} />
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={useRag} onChange={(e)=>setUseRag(e.target.checked)} />
              use_rag
            </label>
            <label className="flex items-center gap-2">
              <span className="text-gray-600">risk_engine</span>
              <select className="h-9 rounded-xl border border-gray-200 bg-white px-2" value={riskEngine} onChange={(e)=>setRiskEngine(e.target.value as any)}>
                <option value="rules">rules</option>
                <option value="rag">rag</option>
                <option value="hybrid">hybrid</option>
              </select>
            </label>
          </div>
          <Button onClick={run} disabled={!repoId}>Execute</Button>
          {err && <div className="text-sm text-red-600">{err}</div>}
          {out && (
            <div className="space-y-2">
              <pre className="rounded-xl bg-gray-50 p-3 text-xs overflow-auto">{JSON.stringify(out, null, 2)}</pre>
              {out.run_id && <Link className="underline text-sm" href={`/runs/${out.run_id}`}>Open Run</Link>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
