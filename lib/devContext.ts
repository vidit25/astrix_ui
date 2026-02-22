// src/lib/devContext.ts
/**
 * Astrix Dev Context Bootstrap
 *
 * Purpose:
 * - Permanently ensure a valid Tenant/Workspace/User context exists in localStorage for dev (X-headers) mode.
 * - Avoid manual copy/paste and the "Workspace context not set" guard.
 *
 * Usage:
 * - Call `ensureDevContext()` once on app startup (e.g. in a top-level client provider/layout).
 */

export type AstrixDevContext = {
  apiBaseUrl: string;
  tenantId: string;
  workspaceId: string;
  userId: string;
  viewerUserId: string;
  repoId: string;
  role: "admin" | "viewer";
};

const DEV: AstrixDevContext = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://65.0.110.125:8000",
  tenantId: "8ccae6dc-8141-4e78-a9c1-39a216936db9",
  workspaceId: "be8df247-92d1-4222-bbf1-80f4d4e677b2",
  userId: "020076cc-ea4c-459b-8b6a-cedba3c0f1f5",
  viewerUserId: "003b8681-55b4-4dd9-b5cf-d62facc84ac1",
  repoId: "9dfb9977-ca8f-4a73-bba8-1ab5153b53c2",
  role: "admin",
};

/**
 * Keys we write for compatibility with different parts of the UI.
 * Keep this list broad so older code paths keep working.
 */
const KEYS = {
  // "official" astrix keys (recommended)
  apiBaseUrl: "astrix_api_base_url",
  tenantId: "astrix_tenant_id",
  workspaceId: "astrix_workspace_id",
  userId: "astrix_user_id",
  role: "astrix_role",
  repoId: "astrix_repo_id",

  // common fallback keys used by various codebases
  tenant_id: "tenant_id",
  workspace_id: "workspace_id",
  user_id: "user_id",
//   workspaceId: "workspaceId",
//   tenantId: "tenantId",
//   userId: "userId",

  // context blob fallback
  contextBlob1: "astrix_context",
  contextBlob2: "context",
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function getSelectedMode(): string {
  // If your context switcher persists a mode selection, add its key here.
  // We also treat dev mode as default by default.
  const hostIsLocal = isBrowser() && process.env.NODE_ENV !== "production";
  const mode =
    (isBrowser() && (localStorage.getItem("astrix_context_mode") || localStorage.getItem("context_mode"))) || "";
  return mode || (hostIsLocal ? "dev" : "");
}

function hasValidUuid(v: string | null | undefined): boolean {
  if (!v) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

/**
 * Ensures dev context exists and is valid.
 * - Only runs in browser
 * - Only applies when "dev" mode is selected OR running in dev mode
 */
export function ensureDevContext(opts?: { preferViewer?: boolean; force?: boolean }): void {
  if (!isBrowser()) return;

  const mode = getSelectedMode();
  const shouldApply = mode.toLowerCase().includes("dev") || process.env.NODE_ENV !== "production";
  if (!shouldApply) return;

  const force = Boolean(opts?.force);
  const preferViewer = Boolean(opts?.preferViewer);

  const desiredUserId = preferViewer ? DEV.viewerUserId : DEV.userId;
  const desiredRole: AstrixDevContext["role"] = preferViewer ? "viewer" : DEV.role;

  const existingWorkspace =
    localStorage.getItem(KEYS.workspaceId) ||
    localStorage.getItem(KEYS.workspace_id) ||
    localStorage.getItem(KEYS.workspaceId);

  const existingTenant =
    localStorage.getItem(KEYS.tenantId) || localStorage.getItem(KEYS.tenant_id) || localStorage.getItem(KEYS.tenantId);

  const existingUser =
    localStorage.getItem(KEYS.userId) || localStorage.getItem(KEYS.user_id) || localStorage.getItem(KEYS.userId);

  const valid =
    hasValidUuid(existingWorkspace) && hasValidUuid(existingTenant) && hasValidUuid(existingUser);

  if (valid && !force) return;

  // Write canonical keys
  localStorage.setItem(KEYS.apiBaseUrl, DEV.apiBaseUrl);
  localStorage.setItem(KEYS.tenantId, DEV.tenantId);
  localStorage.setItem(KEYS.workspaceId, DEV.workspaceId);
  localStorage.setItem(KEYS.userId, desiredUserId);
  localStorage.setItem(KEYS.role, desiredRole);
  localStorage.setItem(KEYS.repoId, DEV.repoId);

  // Write compatibility keys (so older reads still work)
  localStorage.setItem(KEYS.tenant_id, DEV.tenantId);
  localStorage.setItem(KEYS.workspace_id, DEV.workspaceId);
  localStorage.setItem(KEYS.user_id, desiredUserId);

  localStorage.setItem(KEYS.tenantId, DEV.tenantId);
  localStorage.setItem(KEYS.workspaceId, DEV.workspaceId);
  localStorage.setItem(KEYS.userId, desiredUserId);

  // Store as a blob too (some apps only read a JSON context)
  const blob = {
    apiBaseUrl: DEV.apiBaseUrl,
    tenantId: DEV.tenantId,
    workspaceId: DEV.workspaceId,
    userId: desiredUserId,
    role: desiredRole,
    repoId: DEV.repoId,
  };
  localStorage.setItem(KEYS.contextBlob1, JSON.stringify(blob));
  localStorage.setItem(KEYS.contextBlob2, JSON.stringify(blob));

  // Optional: if your UI stores mode selection, set it to dev so it remains stable.
  if (!localStorage.getItem("astrix_context_mode")) {
    localStorage.setItem("astrix_context_mode", "dev (X-headers)");
  }
}

/**
 * Utility: allow quick switch between admin and viewer identities in dev.
 */
export function setDevUser(kind: "admin" | "viewer"): void {
  ensureDevContext({ force: true, preferViewer: kind === "viewer" });
}
