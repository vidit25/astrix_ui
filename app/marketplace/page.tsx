"use client";

import * as React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";

type AppItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  route: string;
  requires_admin: boolean;
};

export default function MarketplacePage() {
  const [ctx] = useCtx();
  const [apps, setApps] = React.useState<AppItem[]>([]);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${ctx.baseUrl}/marketplace/apps`, { headers: buildHeaders(ctx) });
        if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
        setApps(await r.json());
      } catch (e:any) {
        setErr(e.message || String(e));
      }
    })();
  }, [ctx.baseUrl]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Marketplace</div>
          <div className="text-sm text-muted-foreground">Enable apps per workspace (catalog view)</div>
        </CardHeader>
        <CardContent>
          {err ? <div className="text-sm text-red-600">{err}</div> : null}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {apps.map(a => (
              <Card key={a.id} className="border">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="font-semibold">{a.name}</div>
                    <div className="text-xs rounded-full px-2 py-1 bg-muted">{a.category}</div>
                  </div>
                  <div className="text-sm text-muted-foreground">{a.description}</div>
                </CardHeader>
                <CardContent className="flex items-center gap-2">
                  <Link href={a.route}><Button>Open</Button></Link>
                  {a.requires_admin ? <span className="text-xs text-muted-foreground">Admin</span> : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
