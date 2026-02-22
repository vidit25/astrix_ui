"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCtx } from "@/components/context-switcher";
import { buildHeaders } from "@/lib/api";

type Repo = { id: string; name: string; default_branch?: string | null };

export default function CodeBrainHome() {
  const [ctx] = useCtx();
  const [repos, setRepos] = React.useState<Repo[]>([]);
  const [repoId, setRepoId] = React.useState<string>("");
  const [branches, setBranches] = React.useState<string[]>([]);
  const [branch, setBranch] = React.useState<string>("");
  const [err, setErr] = React.useState<string>("");

  const loadRepos = React.useCallback(async () => {
    setErr("");
    const r = await fetch(`${ctx.baseUrl}/code/repos`, { headers: buildHeaders(ctx) });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const data = await r.json();
    setRepos(data);
    if (!repoId && data[0]) setRepoId(data[0].id);
  }, [ctx.baseUrl]);

  const loadBranches = React.useCallback(async (rid: string) => {
    if (!rid) return;
    const r = await fetch(`${ctx.baseUrl}/code/repos/${rid}/branches`, { headers: buildHeaders(ctx) });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const data = await r.json();
    setBranches(data.branches || []);
    setBranch((data.branches && data.branches[0]) || "");
  }, [ctx.baseUrl]);

  React.useEffect(() => { loadRepos().catch(e => setErr(e.message || String(e))); }, [loadRepos]);
  React.useEffect(() => { if (repoId) loadBranches(repoId).catch(e => setErr(e.message || String(e))); }, [repoId]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="text-2xl font-semibold">Code Brain</div>
          <div className="text-sm text-muted-foreground">
            Repository-aware engineering workflows: review → refactor → accept → create branch/PR.
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {err ? <div className="text-sm text-red-600">{err}</div> : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <div className="text-sm font-medium mb-1">Repository</div>
              <select className="w-full border rounded px-2 py-2" value={repoId} onChange={e => setRepoId(e.target.value)}>
                {repos.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <div className="text-xs text-muted-foreground mt-1">
                Default branch: {repos.find(r => r.id === repoId)?.default_branch || "—"}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium mb-1">Branch</div>
              <select className="w-full border rounded px-2 py-2" value={branch} onChange={e => setBranch(e.target.value)}>
                {branches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              <div className="text-xs text-muted-foreground mt-1">
                Branch-scoped retrieval (when branch metadata is available)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Card className="border">
              <CardHeader>
                <div className="font-semibold">Code Review</div>
                <div className="text-sm text-muted-foreground">Find issues & risks with citations</div>
              </CardHeader>
              <CardContent>
                <Link href={`/code-brain/review?repo_id=${encodeURIComponent(repoId)}&branch=${encodeURIComponent(branch)}`}>
                  <Button className="w-full">Start Review</Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border">
              <CardHeader>
                <div className="font-semibold">Refactor</div>
                <div className="text-sm text-muted-foreground">Suggest improvements + diffs</div>
              </CardHeader>
              <CardContent>
                <Link href={`/code-brain/refactor?repo_id=${encodeURIComponent(repoId)}&branch=${encodeURIComponent(branch)}`}>
                  <Button className="w-full" variant="outline">Refactor</Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border">
              <CardHeader>
                <div className="font-semibold">Create Branch / PR</div>
                <div className="text-sm text-muted-foreground">Apply accepted changes (coming next)</div>
              </CardHeader>
              <CardContent>
                <Button className="w-full" variant="outline" disabled>Apply & Create</Button>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
