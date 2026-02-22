"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ContextState, AuthMode } from "@/lib/api";

const KEY = "astrix.ctx.v1";

type CtxApi = {
  ctx: ContextState;
  patch: (p: Partial<ContextState>) => void;
  reset: () => void;
};

const DEFAULT_CTX: ContextState = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://65.0.110.125:8000",
  authMode: "dev",
  tenantId: "",
  workspaceId: "",
  userId: "",
};

function loadCtx(): ContextState {
  if (typeof window === "undefined") return { ...DEFAULT_CTX };
  const raw = window.localStorage.getItem(KEY);
  try {
    return raw ? { ...DEFAULT_CTX, ...(JSON.parse(raw) as any) } : { ...DEFAULT_CTX };
  } catch {
    return { ...DEFAULT_CTX };
  }
}

function persistCtx(ctx: ContextState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(ctx));
}

const ContextCtx = React.createContext<CtxApi | null>(null);

/** Global provider so "Save" updates propagate across the whole app immediately. */
export function ContextProvider({ children }: { children: React.ReactNode }) {
  const [ctx, setCtx] = React.useState<ContextState>(() => loadCtx());

  const patch = React.useCallback((p: Partial<ContextState>) => {
    setCtx(prev => {
      const next = { ...prev, ...p };
      persistCtx(next);
      return next;
    });
  }, []);

  const reset = React.useCallback(() => {
    setCtx(() => {
      persistCtx(DEFAULT_CTX);
      return { ...DEFAULT_CTX };
    });
  }, []);

  // Sync across tabs/windows
  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        setCtx(loadCtx());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <ContextCtx.Provider value={{ ctx, patch, reset }}>
      {children}
    </ContextCtx.Provider>
  );
}

export function useCtx(): [ContextState, (p: Partial<ContextState>) => void] {
  const v = React.useContext(ContextCtx);
  if (!v) {
    // Fallback (should not happen if ContextProvider is mounted)
    const [ctx, setCtx] = React.useState<ContextState>(() => loadCtx());
    const patch = (p: Partial<ContextState>) => {
      setCtx(prev => {
        const next = { ...prev, ...p };
        persistCtx(next);
        return next;
      });
    };
    return [ctx, patch];
  }
  return [v.ctx, v.patch];
}

export function ContextSwitcher() {
  const v = React.useContext(ContextCtx);
  const [ctx, patch] = useCtx();
  const reset = v?.reset ?? (() => patch(DEFAULT_CTX));

  const [tmp, setTmp] = React.useState(ctx);
  React.useEffect(() => setTmp(ctx), [ctx]);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold">Context</div>
        <select
          className="h-9 rounded-xl border border-gray-200 bg-white px-2 text-sm"
          value={tmp.authMode}
          onChange={(e) => setTmp(v => ({ ...v, authMode: e.target.value as AuthMode }))}
        >
          <option value="dev">dev (X-headers)</option>
          <option value="prod">prod (Bearer token)</option>
        </select>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2">
        <Input placeholder="Base URL (process.env.NEXT_PUBLIC_API_BASE_URL)" value={tmp.baseUrl} onChange={(e)=>setTmp(v=>({...v, baseUrl: e.target.value}))} />
        <Input placeholder="Tenant UUID" value={tmp.tenantId} onChange={(e)=>setTmp(v=>({...v, tenantId: e.target.value}))} />
        <Input placeholder="Workspace UUID" value={tmp.workspaceId} onChange={(e)=>setTmp(v=>({...v, workspaceId: e.target.value}))} />
        <Input placeholder="User UUID" value={tmp.userId} onChange={(e)=>setTmp(v=>({...v, userId: e.target.value}))} />
      </div>

      <div className="mt-3 flex gap-2">
        <Button onClick={() => patch(tmp)}>Save</Button>
        <Button variant="secondary" onClick={() => { setTmp(DEFAULT_CTX); reset(); }}>Reset</Button>
      </div>

      <div className="mt-3 text-xs text-gray-500">
        Tip: run <span className="font-mono">docker compose run --rm api python scripts/seed_dev.py</span> and paste UUIDs here.
      </div>
    </div>
  );
}
