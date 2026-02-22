"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminHome() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-xl font-semibold">Admin Control Panel</div>
          <div className="text-sm text-muted-foreground">Workspace governance, plans, audit trail</div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Link href="/admin/tiers"><Button className="w-full">Plans & Tiers</Button></Link>
          <Link href="/admin/audit"><Button className="w-full">Audit Trail</Button></Link>
          <Link href="/billing"><Button className="w-full">Billing</Button></Link>
        </CardContent>
      </Card>
    </div>
  );
}
