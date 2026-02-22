"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border p-6 bg-gradient-to-b from-background to-muted/30">
        <div className="text-3xl font-semibold">Astrix Enterprise Brain Platform</div>
        <div className="mt-2 text-sm text-muted-foreground max-w-3xl">
          Modular, governed AI for enterprises: <span className="font-medium">General Brain</span> for workspace knowledge,
          <span className="font-medium"> Code Brain</span> for repository-aware engineering workflows, and
          <span className="font-medium"> Validation Brain</span> for compliance-grade evidence and approvals.
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/chat"><Button>Open General Brain</Button></Link>
          <Link href="/code-brain"><Button variant="outline">Open Code Brain</Button></Link>
          <Link href="/marketplace"><Button variant="outline">Marketplace</Button></Link>
          <Link href="/ingestion"><Button variant="outline">Ingestion</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card className="border">
          <CardHeader>
            <div className="text-xl font-semibold">General Brain</div>
            <div className="text-sm text-muted-foreground">Chat with enterprise knowledge (RAG + Evidence + Trace)</div>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">Workspace-wide reasoning</div>
            <Link href="/chat"><Button>Chat</Button></Link>
          </CardContent>
        </Card>

        <Card className="border">
          <CardHeader>
            <div className="text-xl font-semibold">Code Brain</div>
            <div className="text-sm text-muted-foreground">Repo/branch-aware code review, refactor, patch & PR</div>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">Scoped to ingested repositories</div>
            <Link href="/code-brain"><Button>Open</Button></Link>
          </CardContent>
        </Card>

        <Card className="border">
          <CardHeader>
            <div className="text-xl font-semibold">Validation Brain</div>
            <div className="text-sm text-muted-foreground">Evidence integrity, approvals, audit trail (enterprise)</div>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">Regulated workflows</div>
            
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="border">
          <CardHeader>
            <div className="text-lg font-semibold">Quick Actions</div>
            <div className="text-sm text-muted-foreground">Most common enterprise flows</div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link href="/ingestion"><Button variant="outline">Start Ingestion</Button></Link>
            <Link href="/repos"><Button variant="outline">Repositories</Button></Link>
            
            <Link href="/admin"><Button variant="outline">Admin</Button></Link>
          </CardContent>
        </Card>

        <Card className="border">
          <CardHeader>
            <div className="text-lg font-semibold">How Astrix Works</div>
            <div className="text-sm text-muted-foreground">RAG kernel shared across all modules</div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <div>1) Ingest sources → chunk → embed → store (pgvector)</div>
            <div>2) Query → hybrid retrieval → evidence → LLM synthesis</div>
            <div>3) Governance: audit trail, tier limits, boundary mode</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
