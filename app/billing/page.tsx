"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";

export default function BillingPage() {
  const [ctx] = useCtx();
  const [data, setData] = React.useState<any>(null);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${ctx.baseUrl}/billing/summary`, { headers: buildHeaders(ctx) });
        if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
        setData(await r.json());
      } catch (e:any) {
        setErr(e.message || String(e));
      }
    })();
  }, [ctx.baseUrl]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Billing</div>
          <div className="text-sm text-muted-foreground">Workspace usage summary (tokens & cost)</div>
        </CardHeader>
        <CardContent>
          {err ? <div className="text-sm text-red-600">{err}</div> : null}
          {data ? (
            <div className="space-y-2 text-sm">
              <div><span className="font-medium">Workspace:</span> {data.workspace_id}</div>
              <div><span className="font-medium">Tokens used:</span> {data.tokens_used}</div>
              <div><span className="font-medium">Total cost:</span> {data.total_cost}</div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">Loading…</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
