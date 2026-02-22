"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, FileText, Folder } from "lucide-react";
import { useCtx } from "@/components/context-switcher";
import { apiGet } from "@/lib/api";
import { Input } from "@/components/ui/input";

type TreeNode =
  | { name: string; type: "dir"; children: TreeNode[] }
  | { name: string; type: "file"; artifact_id: string };

function NodeView({ repoRef, node, depth }: { repoRef: string; node: TreeNode; depth: number }) {
  const [open, setOpen] = React.useState(depth < 1);
  const pad = { paddingLeft: `${depth * 12}px` };

  if (node.type === "dir") {
    return (
      <div>
        <button
          className="w-full flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-gray-100"
          style={pad}
          onClick={() => setOpen(v => !v)}
          type="button"
        >
          {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
          <Folder className="h-3 w-3" />
          <span className="truncate">{node.name}</span>
        </button>
        {open && (
          <div>
            {node.children.map((c: any) => (
              <NodeView key={`${node.name}/${c.name}`} repoRef={repoRef} node={c} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href={`/repos/${encodeURIComponent(repoRef)}/file/${node.artifact_id}`}
      className="w-full flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-gray-100"
      style={pad}
    >
      <span className="w-4" />
      <FileText className="h-3 w-3" />
      <span className="truncate">{node.name}</span>
    </Link>
  );
}

export function RepoExplorer() {
  const [ctx] = useCtx();
  const [repos, setRepos] = React.useState<any[]>([]);
  const [repoStatus, setRepoStatus] = React.useState<Record<string, "active" | "ok" | "fail" | "none">>({});
  const [repoRef, setRepoRef] = React.useState<string>("");
  const [tree, setTree] = React.useState<TreeNode | null>(null);
  const [filter, setFilter] = React.useState("");
  const [err, setErr] = React.useState("");

  const loadRepoStatus = async () => {
    if (!ctx) return;
    try {
      const d = await apiGet<any>(ctx, "/ingest/runs?limit=80");
      const runs = d.items || [];
      const m: Record<string, "active" | "ok" | "fail" | "none"> = {};
      for (const r of runs) {
        const sid = String(r.source_id || "");
        if (!sid) continue;
        if (r.status === "RUNNING" || r.status === "QUEUED") {
          m[sid] = "active";
        } else if (r.status === "SUCCEEDED") {
          // only set ok if not already active
          if (!m[sid]) m[sid] = "ok";
        } else if (r.status === "FAILED") {
          if (!m[sid]) m[sid] = "fail";
        }
      }
      setRepoStatus(m);
    } catch {
      // ignore
    }
  };

  const loadRepos = async () => {
    setErr("");
    try {
      const d = await apiGet<any>(ctx, "/sources/repos?limit=50");
      setRepos(d.items || []);
      const saved = typeof window !== "undefined" ? localStorage.getItem("astrix.selectedRepoRef") : null;
      const first = saved || (d.items?.[0]?.name || d.items?.[0]?.external_id || "");
      if (first && !repoRef) setRepoRef(first);
    } catch (e: any) {
      setErr(e.message || String(e));
    }
  };

  const loadTree = async (ref: string) => {
    if (!ref) return;
    setErr("");
    try {
      const d = await apiGet<any>(ctx, `/sources/repos/${encodeURIComponent(ref)}/tree?limit=20000`);
      setTree(d.tree || null);
      if (typeof window !== "undefined") localStorage.setItem("astrix.selectedRepoRef", ref);
    } catch (e: any) {
      setErr(e.message || String(e));
      setTree(null);
    }
  };

  React.useEffect(() => {
    loadRepos();
    loadRepoStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!ctx) return;
    const t = setInterval(loadRepoStatus, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx?.tenantId, ctx?.workspaceId, ctx?.baseUrl]);

  React.useEffect(() => {
    if (repoRef) loadTree(repoRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repoRef]);

  // naive filter: if filter present, we just render full tree (fast enough for v1),
  // but show a hint; deeper pruning can be added later.
  return (
    <div className="rounded-2xl border bg-white">
      <div className="p-2 space-y-2">
        <select
          className="w-full rounded-xl border px-2 py-1 text-xs"
          value={repoRef}
          onChange={(e) => setRepoRef(e.target.value)}
        >
          <option value="">Select repo…</option>
          {repos.map((r) => {
            const ref = r.name || r.external_id;
            const sid = String(r.id || "");
            const st = repoStatus[sid] || "none";
            const dot = st === "active" ? "🟡" : st === "ok" ? "🟢" : st === "fail" ? "🔴" : "⚪";
            return (
              <option key={r.id} value={ref}>
                {dot} {ref}
              </option>
            );
          })}
        </select>
        <Input value={filter} onChange={(e)=>setFilter(e.target.value)} placeholder="Filter (v1)" className="h-7 text-xs" />
        {err && <div className="text-[11px] text-red-600 px-1">{err}</div>}
      </div>

      <div className="max-h-[48vh] overflow-auto px-1 pb-2">
        {tree ? <NodeView repoRef={repoRef} node={tree} depth={0} /> : <div className="p-3 text-xs text-gray-500">No indexed tree yet.</div>}
        {filter ? <div className="px-3 py-2 text-[11px] text-gray-500">Filtering UI is scaffolded; server-side prefix filter can be added if needed.</div> : null}
      </div>
    </div>
  );
}
