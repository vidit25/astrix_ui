// src/app/DevContextBootstrap.tsx
"use client";

import { useEffect } from "react";

const API_BASE =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "http://65.0.110.125:8000").replace(/\/+$/, "");

const DEV = {
  apiBaseUrl: API_BASE,
  tenantId: "8ccae6dc-8141-4e78-a9c1-39a216936db9",
  workspaceId: "be8df247-92d1-4222-bbf1-80f4d4e677b2",
  userId: "020076cc-ea4c-459b-8b6a-cedba3c0f1f5",
  viewerUserId: "003b8681-55b4-4dd9-b5cf-d62facc84ac1",
  repoId: "9dfb9977-ca8f-4a73-bba8-1ab5153b53c2",
  role: "admin" as const,
};


function isUUID(v: string | null): boolean {
  return !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

function setMany(keys: string[], value: string) {
  for (const k of keys) localStorage.setItem(k, value);
}

function setJSON(keys: string[], obj: unknown) {
  const s = JSON.stringify(obj);
  for (const k of keys) localStorage.setItem(k, s);
}

export default function DevContextBootstrap() {
  useEffect(() => {
    // Only apply in dev mode (local UI)
    if (process.env.NODE_ENV === "production") return;

    // If already valid, do nothing
    const existingWs =
      localStorage.getItem("astrix_workspace_id") ||
      localStorage.getItem("workspace_id") ||
      localStorage.getItem("workspaceId");

  const existingBase =
  localStorage.getItem("astrix_api_base_url") ||
  localStorage.getItem("apiBaseUrl") ||
  localStorage.getItem("API_BASE_URL");

const baseOk = !!existingBase && existingBase.replace(/\/+$/, "") === DEV.apiBaseUrl;

// If workspace is valid AND baseUrl matches, do nothing
if (isUUID(existingWs) && baseOk) return;

    // ---- 1) Set “simple” keys (covers many implementations)
    setMany(["astrix_api_base_url", "apiBaseUrl", "API_BASE_URL"], DEV.apiBaseUrl);

    setMany(["astrix_tenant_id", "tenant_id", "tenantId", "x_tenant_id"], DEV.tenantId);
    setMany(["astrix_workspace_id", "workspace_id", "workspaceId", "x_workspace_id"], DEV.workspaceId);
    setMany(["astrix_user_id", "user_id", "userId", "x_user_id"], DEV.userId);
    setMany(["astrix_viewer_user_id", "viewer_user_id", "viewerUserId"], DEV.viewerUserId);
    setMany(["astrix_repo_id", "repo_id", "repoId"], DEV.repoId);
    setMany(["astrix_role", "role", "user_role"], DEV.role);

    // ---- 2) Set context blobs (some apps only read JSON blobs)
    const blob = {
      apiBaseUrl: DEV.apiBaseUrl,
      tenantId: DEV.tenantId,
      workspaceId: DEV.workspaceId,
      userId: DEV.userId,
      role: DEV.role,
      repoId: DEV.repoId,
    };
    setJSON(["astrix_context", "context", "active_context", "dev_context"], blob);

    // ---- 3) Set Zustand persist shapes (VERY common)
    // Zustand persist typically stores: { state: {...}, version: 0 }
    // We write several likely storage keys so whichever your app uses will match.
    const zustandPersist = {
      state: {
        apiBaseUrl: DEV.apiBaseUrl,
        tenantId: DEV.tenantId,
        workspaceId: DEV.workspaceId,
        userId: DEV.userId,
        role: DEV.role,
        repoId: DEV.repoId,
        // also provide common nested shapes
        ctx: blob,
        context: blob,
        active: blob,
      },
      version: 0,
    };

    setJSON(
      [
        "astrix-store",
        "astrix_store",
        "astrix-context-store",
        "astrix_context_store",
        "context-store",
        "context_store",
        "app-store",
        "app_store",
      ],
      zustandPersist
    );

    // ---- 4) Global fallback (some code reads window.*)
    (window as any).__ASTRIX_CONTEXT__ = blob;

    // ---- 5) Force a single reload so guards re-evaluate cleanly
    const flag = "astrix_dev_context_bootstrapped";
    if (!sessionStorage.getItem(flag)) {
      sessionStorage.setItem(flag, "1");
      window.location.reload();
    }
  }, []);

  return null;
}
