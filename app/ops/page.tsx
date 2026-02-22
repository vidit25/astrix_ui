"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCtx } from "@/components/context-switcher";
import { apiGet } from "@/lib/api";

export default function OpsPage() {
  const [ctx] = useCtx();
  const [health, setHealth] = React.useState<any>(null);
  const [queue, setQueue] = React.useState<any>(null);
  const [cfg, setCfg] = React.useState<any>(null);
  const [err, setErr] = React.useState("");

  const load = async () => {
    setErr("");
    try {
      const [h,q,c] = await Promise.all([
        apiGet<any>(ctx, "/ops/healthz"),
        apiGet<any>(ctx, "/ops/queue"),
        apiGet<any>(ctx, "/ops/config"),
      ]);
      setHealth(h); setQueue(q); setCfg(c);
    } catch (e:any) {
      setErr(e.message || String(e));
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">Ops</div>
            <div className="text-lg font-semibold">Health & Queue</div>
          </div>
          <Button onClick={load}>Refresh</Button>
        </CardHeader>
        <CardContent>
          {err && <div className="text-sm text-red-600">{err}</div>}
          {!health && !err && <div className="text-sm text-gray-500">Click Refresh.</div>}
          {health && (
            <div className="grid gap-3">
              <pre className="rounded-xl bg-gray-50 p-3 text-xs overflow-auto">{JSON.stringify(health, null, 2)}</pre>
              <pre className="rounded-xl bg-gray-50 p-3 text-xs overflow-auto">{JSON.stringify(queue, null, 2)}</pre>
              <pre className="rounded-xl bg-gray-50 p-3 text-xs overflow-auto">{JSON.stringify(cfg, null, 2)}</pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
