"use client";

import * as React from "react";

export type WorkspaceCtx = {
  tenantId: string;
  workspaceId: string;
  baseUrl: string;      // e.g. http://65.0.110.125:8000
  token?: string;       // optional bearer token
};

const STORAGE_KEY = "astrix_ctx";

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadWorkspace(): WorkspaceCtx | null {
  return safeParse<WorkspaceCtx>(typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null);
}

export function saveWorkspace(ctx: WorkspaceCtx) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ctx));
}

export function clearWorkspace() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

type WorkspaceState = {
  ctx: WorkspaceCtx | null;
  setWorkspace: (next: WorkspaceCtx) => void;
  clear: () => void;
};

const WorkspaceContext = React.createContext<WorkspaceState | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ctx, setCtx] = React.useState<WorkspaceCtx | null>(() => {
    if (typeof window === "undefined") return null;
    return loadWorkspace();
  });

  const setWorkspace = React.useCallback((next: WorkspaceCtx) => {
    setCtx(next);
    saveWorkspace(next);
  }, []);

  const clear = React.useCallback(() => {
    setCtx(null);
    clearWorkspace();
  }, []);

  const value = React.useMemo(() => ({ ctx, setWorkspace, clear }), [ctx, setWorkspace, clear]);
React.useEffect(() => {
  if (typeof window === "undefined") return;
  // eslint-disable-next-line no-console
  console.log("WorkspaceProvider ctx =", ctx, "raw =", localStorage.getItem("astrix_ctx"));
}, [ctx]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}


/**
 * useWorkspace()
 * - Returns { ctx, setWorkspace, clear }
 * - Throws a clear error if provider is missing (prevents silent null bugs)
 */
export function useWorkspace() {
  const v = React.useContext(WorkspaceContext);
  if (!v) {
    throw new Error("useWorkspace must be used within <WorkspaceProvider>");
  }
  return v;
}

/**
 * Convenience: requires workspace ctx to be set, otherwise throws.
 * Use this in pages that MUST have tenant/workspace selected.
 */
export function requireWorkspaceCtx(ctx: WorkspaceCtx | null): WorkspaceCtx {
  if (!ctx) {
    throw new Error("Workspace context not set. Select a workspace first.");
  }
  return ctx;
}
