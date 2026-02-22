"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createRelease, listReleases, ReleaseCandidate } from "@/lib/release";

export default function ReleaseHome() {
  const [items, setItems] = useState<ReleaseCandidate[]>([]);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const r = await listReleases();
    setItems(r);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onCreate() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await createRelease({ name, description: desc });
      setName("");
      setDesc("");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-6 space-y-6" data-astrix-snapshot="release-home">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Release Candidates</h1>
          <p className="text-sm text-gray-500">
            Merge allowed. Promotion controlled. QA is canonical baseline.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="text-sm font-medium">Create release candidate</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input placeholder="Release name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <Button disabled={busy} onClick={onCreate}>
              Create
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {items.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">
                    <Link className="hover:underline" href={`/release/${r.id}`}>
                      {r.name}
                    </Link>
                  </div>
                  <div className="text-xs text-gray-500">
                    status={r.status} • aggregate_risk={r.aggregate_risk_score} ({r.aggregate_risk_level})
                  </div>
                </div>
                <Link href={`/release/${r.id}`}>
                  <Button variant="secondary">Open</Button>
                </Link>
              </div>
            ))}
            {items.length === 0 && (
              <div className="p-4 text-sm text-gray-500">No releases yet.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
