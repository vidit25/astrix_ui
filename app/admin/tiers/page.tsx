"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";

type Plan = {
  name: string;
  llm_rate_limit_per_hour: number;
  rag_top_k_max: number;
  rag_max_context_chars: number;
  ingest_runs_per_hour: number;
  max_repos: number;
};

type WS = { id: string; name: string; created_at: string };

export default function AdminTiers() {
  const [ctx] = useCtx();
  const [plans, setPlans] = React.useState<Plan[]>([]);
  const [workspaces, setWorkspaces] = React.useState<WS[]>([]);
  const [selectedWs, setSelectedWs] = React.useState<string>("");
  const [plan, setPlan] = React.useState<string>("starter");
  const [err, setErr] = React.useState<string>("");
  const [ok, setOk] = React.useState<string>("");

  const load = React.useCallback(async () => {
    setErr(""); setOk("");
    const hdrs = buildHeaders(ctx);
    const p = await fetch(`${ctx.baseUrl}/admin/plans`, { headers: hdrs });
    if (!p.ok) throw new Error(`${p.status} ${await p.text()}`);
    setPlans(await p.json());
    const w = await fetch(`${ctx.baseUrl}/admin/workspaces`, { headers: hdrs });
    if (!w.ok) throw new Error(`${w.status} ${await w.text()}`);
    const ws = await w.json();
    setWorkspaces(ws);
    if (!selectedWs && ws[0]) setSelectedWs(ws[0].id);
  }, [ctx.baseUrl]);

  React.useEffect(() => { load().catch(e => setErr(e.message || String(e))); }, [load]);

  const apply = async () => {
    setErr(""); setOk("");
    try {
      const r = await fetch(`${ctx.baseUrl}/admin/workspaces/${selectedWs}/plan`, {
        method: "PUT",
        headers: buildHeaders(ctx),
        body: JSON.stringify({ plan }),
      });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      setOk("Updated ✅");
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Plans & Tiers</div>
          <div className="text-sm text-muted-foreground">Starter / Pro / Enterprise</div>
        </CardHeader>
        <CardContent className="space-y-3">
          {err ? <div className="text-sm text-red-600">{err}</div> : null}
          {ok ? <div className="text-sm text-green-700">{ok}</div> : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {plans.map(p => (
              <Card key={p.name} className="border">
                <CardHeader>
                  <div className="font-semibold">{p.name.toUpperCase()}</div>
                  <div className="text-xs text-muted-foreground">
                    LLM/hr: {p.llm_rate_limit_per_hour} • top_k≤{p.rag_top_k_max} • ctx≤{p.rag_max_context_chars} • ingest/hr: {p.ingest_runs_per_hour}
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 items-end">
            <div>
              <div className="text-sm font-medium mb-1">Workspace</div>
              <select className="w-full border rounded px-2 py-2" value={selectedWs} onChange={e => setSelectedWs(e.target.value)}>
                {workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <div className="text-sm font-medium mb-1">Plan</div>
              <select className="w-full border rounded px-2 py-2" value={plan} onChange={e => setPlan(e.target.value)}>
                <option value="starter">starter</option>
                <option value="pro">pro</option>
                <option value="enterprise">enterprise</option>
              </select>
            </div>
            <Button onClick={apply}>Apply</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
