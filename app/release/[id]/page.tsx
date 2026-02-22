"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  listChangeUnits,
  listReleaseUnits,
  includeChangeUnit,
  requestPromotion,
  evaluatePromotion,
  attachQms,
  mockPushQms,
  mockApproveQms,
  mockRejectQms,
  autogenChangeUnitsGitDiff,
  rebuildDeps,
  getDeps,
  rolloverRelease,
  ChangeUnit,
  ReleaseUnitRow,
} from "@/lib/release";

export default function ReleaseDetail() {
  const params = useParams();
  const releaseId = String(params?.id || "");

  const [allUnits, setAllUnits] = useState<ChangeUnit[]>([]);
  const [rows, setRows] = useState<ReleaseUnitRow[]>([]);
  const [busy, setBusy] = useState(false);

  const [baseUrl, setBaseUrl] = useState("");
  const [toEnv, setToEnv] = useState("qa");
  const [promotionId, setPromotionId] = useState<string | null>(null);
  const [qmsId, setQmsId] = useState("");
  const [gateInfo, setGateInfo] = useState<any>(null);

  const [repoPath, setRepoPath] = useState("");
  const [baseRef, setBaseRef] = useState("origin/main");
  const [headRef, setHeadRef] = useState("HEAD");
  const [deps, setDeps] = useState<any>(null);
  const [rolloverName, setRolloverName] = useState("");

  async function refresh() {
    const [u, r] = await Promise.all([listChangeUnits(), listReleaseUnits(releaseId)]);
    setAllUnits(u);
    setRows(r);
    try {
      const d = await getDeps(releaseId);
      setDeps(d);
    } catch {
      // deps not built yet
    }
  }

  useEffect(() => {
    refresh();
  }, [releaseId]);

  const includedSet = useMemo(() => new Set(rows.map((x) => x.change_unit.id)), [rows]);

  async function toggleInclude(cuId: string, included: boolean) {
    setBusy(true);
    try {
      await includeChangeUnit(releaseId, cuId, included);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function doPromotion() {
    setBusy(true);
    try {
      const res: any = await requestPromotion({
        release_id: releaseId,
        from_env: toEnv === "qa" ? "dev" : "qa",
        to_env: toEnv,
        base_url: baseUrl,
        tags: ["@smoke"],
        visual: true,
      });
      setPromotionId(res.promotion_id);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function doAutogen() {
    if (!repoPath.trim()) return;
    setBusy(true);
    try {
      await autogenChangeUnitsGitDiff(releaseId, {
        repo_path: repoPath.trim(),
        base_ref: baseRef.trim() || "origin/main",
        head_ref: headRef.trim() || "HEAD",
        policy_version: "healthcare-base-v1",
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function doRebuildDeps() {
    setBusy(true);
    try {
      await rebuildDeps(releaseId);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function doRollover() {
    if (!rolloverName.trim()) return;
    setBusy(true);
    try {
      const res: any = await rolloverRelease(releaseId, rolloverName.trim());
      // navigate: simplest is to show new id
      alert(`Created rollover release: ${res?.id}`);
    } finally {
      setBusy(false);
    }
  }

  async function doEvaluate() {
    if (!promotionId) return;
    setBusy(true);
    try {
      const r = await evaluatePromotion(promotionId);
      setGateInfo(r);
    } finally {
      setBusy(false);
    }
  }

  async function doAttachQms() {
    if (!promotionId || !qmsId.trim()) return;
    setBusy(true);
    try {
      await attachQms(promotionId, qmsId.trim(), "PENDING");
    } finally {
      setBusy(false);
    }
  }

async function doMockPushQms() {
  if (!promotionId) return;
  setBusy(true);
  try {
    const res: any = await mockPushQms(promotionId);
    if (res?.external_id) {
      setQmsId(String(res.external_id));
    }
  } finally {
    setBusy(false);
  }
}

async function doMockApprove() {
  if (!qmsId.trim()) return;
  setBusy(true);
  try {
    await mockApproveQms(qmsId.trim());
  } finally {
    setBusy(false);
  }
}

async function doMockReject() {
  if (!qmsId.trim()) return;
  setBusy(true);
  try {
    await mockRejectQms(qmsId.trim());
  } finally {
    setBusy(false);
  }
}

  return (
    <div className="p-6 space-y-6" data-astrix-snapshot="release-detail">
      <div>
        <h1 className="text-xl font-semibold">Release {releaseId.slice(0, 8)}</h1>
        <p className="text-sm text-gray-500">
          Add change units, then request promotion (QA runs Playwright and produces evidence bundle).
        </p>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="text-sm font-medium">Auto-generate Change Units (Git diff)</div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input placeholder="repo path (mounted)" value={repoPath} onChange={(e) => setRepoPath(e.target.value)} />
            <Input placeholder="base ref" value={baseRef} onChange={(e) => setBaseRef(e.target.value)} />
            <Input placeholder="head ref" value={headRef} onChange={(e) => setHeadRef(e.target.value)} />
            <Button disabled={busy} onClick={doAutogen}>
              Auto-generate
            </Button>
          </div>
          <div className="text-xs text-gray-500">
            This will run <code>git diff --name-status base..head</code>, create Change Units (code/config/deps), include them, and rebuild the dependency graph.
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Dependency Graph (subset promotion safety)</div>
            <Button disabled={busy} variant="secondary" onClick={doRebuildDeps}>
              Rebuild Graph
            </Button>
          </div>
          {deps ? (
            <div className="space-y-2 text-sm">
              <div className={deps.subset_ok ? "text-green-600" : "text-red-600"}>
                subset_ok={String(deps.subset_ok)}
              </div>
              {!deps.subset_ok && (
                <div className="text-xs text-red-600 whitespace-pre-wrap">
                  {(deps.subset_reasons || []).slice(0, 5).join("\n")}
                </div>
              )}
              <div className="text-xs text-gray-500">edges={deps.edges?.length || 0}</div>
            </div>
          ) : (
            <div className="text-sm text-gray-500">No dependency graph built yet.</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="text-sm font-medium">Rollover (blocked units → next release candidate)</div>
          <div className="flex gap-3 items-center">
            <Input placeholder="New release name" value={rolloverName} onChange={(e) => setRolloverName(e.target.value)} />
            <Button disabled={busy} variant="secondary" onClick={doRollover}>
              Create Rollover Release
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="text-sm font-medium">Available Change Units</div>
          <div className="divide-y">
            {allUnits.map((cu) => {
              const inRelease = includedSet.has(cu.id);
              return (
                <div key={cu.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{cu.name}</div>
                    <div className="text-xs text-gray-500">
                      {cu.domain} • residual {cu.residual_risk_score} ({cu.residual_risk_level}) • status {cu.status}
                    </div>
                  </div>
                  {!inRelease ? (
                    <Button disabled={busy} onClick={() => toggleInclude(cu.id, true)}>
                      Include
                    </Button>
                  ) : (
                    <Button disabled={busy} variant="secondary" onClick={() => toggleInclude(cu.id, false)}>
                      Remove
                    </Button>
                  )}
                </div>
              );
            })}
            {allUnits.length === 0 && <div className="py-3 text-sm text-gray-500">No change units yet.</div>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="text-sm font-medium">Included Units (Subset promotion supported)</div>
          <div className="divide-y">
            {rows.map((r) => (
              <div key={r.link_id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">{r.change_unit.name}</div>
                  <div className="text-xs text-gray-500">
                    included={String(r.included)} • blocked={String(r.blocked)} • residual {r.change_unit.residual_risk_score} (
                    {r.change_unit.residual_risk_level})
                  </div>
                </div>
              </div>
            ))}
            {rows.length === 0 && <div className="py-3 text-sm text-gray-500">No units included yet.</div>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="text-sm font-medium">Promotion Request</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input placeholder="QA base URL (e.g. https://qa.example)" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
            <Input placeholder="to_env (qa/prod)" value={toEnv} onChange={(e) => setToEnv(e.target.value)} />
            <Button disabled={busy} onClick={doPromotion}>
              Request Promotion
            </Button>
          </div>

          {promotionId && (
            <div className="space-y-3">
              <div className="text-xs text-gray-500">promotion_id={promotionId}</div>
              <div className="flex gap-2">
                <Button disabled={busy} variant="secondary" onClick={doEvaluate}>
                  Evaluate Gate
                </Button>
                <Input className="max-w-sm" placeholder="ValGenesis record id (VG-...)" value={qmsId} onChange={(e) => setQmsId(e.target.value)} />
                <Button disabled={busy} variant="secondary" onClick={doAttachQms}>
                  Attach QMS
                </Button>

<div className="flex gap-2 flex-wrap mt-2" data-astrix-snapshot="qms-mock-controls">
  <Button variant="secondary" disabled={busy || !promotionId} onClick={doMockPushQms}>
    Mock ValGenesis: Create Record
  </Button>
  <Button variant="secondary" disabled={busy || !qmsId.trim()} onClick={doMockApprove}>
    Mock Approve
  </Button>
  <Button variant="secondary" disabled={busy || !qmsId.trim()} onClick={doMockReject}>
    Mock Reject
  </Button>
</div>

              </div>
              <div className="text-xs text-gray-500">
                Tip: after attaching QMS, simulate approval by calling <code>/qms/webhook</code> with status=APPROVED, then Evaluate Gate again.
              </div>

              {gateInfo && (
                <div className="rounded-xl border bg-white p-3">
                  <div className="text-sm font-medium mb-2">Gate Evaluation</div>
                  <pre className="text-xs overflow-auto max-h-80">{JSON.stringify(gateInfo, null, 2)}</pre>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
