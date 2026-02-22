"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";

type AuditEvent = {
  id: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  actor_user_id?: string;
  created_at: string;
  meta: any;
};

export default function AdminAudit() {
  const [ctx] = useCtx();
  const [items, setItems] = React.useState<AuditEvent[]>([]);
  const [err, setErr] = React.useState("");

  const load = React.useCallback(async () => {
    setErr("");
    const r = await fetch(`${ctx.baseUrl}/audit/events?limit=200`, { headers: buildHeaders(ctx) });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    setItems(await r.json());
  }, [ctx.baseUrl]);

  React.useEffect(() => { load().catch(e => setErr(e.message || String(e))); }, [load]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Audit Trail</div>
          <div className="text-sm text-muted-foreground">Enterprise audit events (workspace scoped)</div>
        </CardHeader>
        <CardContent>
          {err ? <div className="text-sm text-red-600">{err}</div> : null}
          <div className="space-y-2">
            {items.map(ev => (
              <div key={ev.id} className="border rounded p-2 text-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{ev.action}</div>
                  <div className="text-xs text-muted-foreground">{ev.created_at}</div>
                </div>
                <div className="text-xs text-muted-foreground">{ev.resource_type} {ev.resource_id ? `• ${ev.resource_id}` : ""}</div>
                {ev.meta ? <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-auto">{JSON.stringify(ev.meta, null, 2)}</pre> : null}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
