// src/lib/api.ts

export type WorkspaceCtx = {
  baseUrl: string;
  tenantId: string;
  workspaceId: string;
  userId: string;
  role?: string;
};

const DEV = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://65.0.110.125:8000",
  tenantId: "8ccae6dc-8141-4e78-a9c1-39a216936db9",
  workspaceId: "be8df247-92d1-4222-bbf1-80f4d4e677b2",
  userId: "020076cc-ea4c-459b-8b6a-cedba3c0f1f5",
};

function isUuid(v: any) {
  return (
    typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
  );
}

function readCtxFromStorage(): Partial<WorkspaceCtx> {
  if (typeof window === "undefined") return {};
  try {
    const raw =
      localStorage.getItem("astrix_ctx") ||
      localStorage.getItem("astrix_context") ||
      localStorage.getItem("context");
    if (raw) {
      const j = JSON.parse(raw);
      return {
        baseUrl: j.baseUrl || j.apiBaseUrl,
        tenantId: j.tenantId,
        workspaceId: j.workspaceId,
        userId: j.userId,
        role: j.role,
      };
    }
  } catch {
    // ignore
  }

  return {
    baseUrl: localStorage.getItem("astrix_api_base_url") || undefined,
    tenantId: localStorage.getItem("astrix_tenant_id") || localStorage.getItem("tenant_id") || undefined,
    workspaceId: localStorage.getItem("astrix_workspace_id") || localStorage.getItem("workspace_id") || undefined,
    userId: localStorage.getItem("astrix_user_id") || localStorage.getItem("user_id") || undefined,
    role: localStorage.getItem("astrix_role") || undefined,
  };
}

export function buildHeaders(ctx?: Partial<WorkspaceCtx>) {
  const fromStorage = readCtxFromStorage();
  const hostIsLocal = typeof window !== "undefined" && process.env.NODE_ENV !== "production";

  const tenantId = (ctx?.tenantId || fromStorage.tenantId || (hostIsLocal ? DEV.tenantId : "")) as string;
  const workspaceId = (ctx?.workspaceId || fromStorage.workspaceId || (hostIsLocal ? DEV.workspaceId : "")) as string;
  const userId = (ctx?.userId || fromStorage.userId || (hostIsLocal ? DEV.userId : "")) as string;

  const headers: Record<string, string> = {};

  if (isUuid(tenantId)) headers["X-Tenant-Id"] = tenantId;
  if (isUuid(workspaceId)) headers["X-Workspace-Id"] = workspaceId;
  if (isUuid(userId)) headers["X-User-Id"] = userId;

  const role = (ctx?.role || fromStorage.role || "").toString();
  if (role) headers["X-Role"] = role;

  return headers;
}
function normalizePath(input: unknown): string {
  if (typeof input === "string") return input;

  if (input && typeof input === "object") {
    const anyObj = input as any;

    // common fields we might receive
    const v = anyObj.path ?? anyObj.url ?? anyObj.href ?? anyObj.endpoint ?? anyObj.route;
    if (typeof v === "string") return v;

    // 🔥 actionable logging (browser + node)
    const keys = Object.keys(anyObj || {});
    let preview = "";
    try {
      preview = JSON.stringify(anyObj).slice(0, 500);
    } catch {
      preview = String(anyObj);
    }

    // This will show you EXACTLY what's being passed
    // so you can fix the callsite in 30 seconds.
    // eslint-disable-next-line no-console
    console.error("apiFetch(): invalid path object passed:", { keys, preview, anyObj });

    throw new Error(
      `apiFetch(): path object missing string field (path/url/href/endpoint/route). keys=${keys.join(",")}`
    );
  }

  throw new Error(`apiFetch(): path must be a string or object, got ${typeof input}`);
}

export function apiBaseUrl(ctx?: Partial<WorkspaceCtx>) {
  const fromStorage = readCtxFromStorage();
  const hostIsLocal = typeof window !== "undefined" && process.env.NODE_ENV !== "production";
  return (ctx?.baseUrl || fromStorage.baseUrl || (hostIsLocal ? DEV.baseUrl : "")).toString();
}

async function apiFetch(
  path: unknown,
  opts?: {
    ctx?: Partial<WorkspaceCtx>;
    method?: string;
    headers?: Record<string, string>;
    body?: any;
    signal?: AbortSignal;
  }
) {
  const ctx = opts?.ctx;
  const baseUrl = apiBaseUrl(ctx);
  if (!baseUrl) throw new Error("API baseUrl not set");

  const p = normalizePath(path).trim();
  if (!p) throw new Error("apiFetch(): path is empty");

  const base = baseUrl.replace(/\/+$/, ""); // remove trailing slash
  const url = p.startsWith("http") ? p : `${base}${p.startsWith("/") ? "" : "/"}${p}`;

  const method = opts?.method || "GET";
  const hdrs: Record<string, string> = { ...buildHeaders(ctx), ...(opts?.headers || {}) };

  const init: RequestInit = { method, headers: hdrs, signal: opts?.signal };

  if (opts?.body !== undefined) {
    if (!hdrs["Content-Type"]) hdrs["Content-Type"] = "application/json";
    init.body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
  }

  return fetch(url, init);
}


// Back-compat:
// - Old callsites in this repo use apiGet(ctx, "/path")
// - Newer/typical signature is apiGet("/path", ctx)
export async function apiGet<T = any>(
  a: string | Partial<WorkspaceCtx>,
  b?: string | Partial<WorkspaceCtx>
): Promise<T> {
  const path = typeof a === "string" ? a : (b as string);
  const ctx = typeof a === "string" ? (b as Partial<WorkspaceCtx> | undefined) : (a as Partial<WorkspaceCtx>);

  if (typeof path !== "string") {
    throw new Error("apiGet(): expected (ctx, path) or (path, ctx)");
  }

  const res = await apiFetch(path, { ctx, method: "GET" });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

// Back-compat:
// - Old callsites in this repo use apiPost(ctx, "/path", body?, headers?)
// - Newer/typical signature is apiPost("/path", body, ctx?, headers?)
export async function apiPost<T = any>(
  a: string | Partial<WorkspaceCtx>,
  b: any,
  c?: any,
  d?: Record<string, string>
): Promise<T> {
  const isAPath = typeof a === "string";

  const path = isAPath ? (a as string) : (b as string);
  const body = isAPath ? b : c;
  const ctx = isAPath ? (c as Partial<WorkspaceCtx> | undefined) : (a as Partial<WorkspaceCtx>);
  const extraHeaders = isAPath ? d : (d as Record<string, string> | undefined);

  if (typeof path !== "string") {
    throw new Error("apiPost(): expected (ctx, path, body?, headers?) or (path, body, ctx?, headers?)");
  }

  const res = await apiFetch(path, { ctx, method: "POST", body, headers: extraHeaders });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}
