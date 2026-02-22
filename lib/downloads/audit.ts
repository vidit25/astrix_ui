import { apiBaseUrl, buildHeaders } from "@/lib/api";

export async function downloadAudit(runId: string, opts?: { filename?: string; format?: "pdf" | "json" }) {
  if (!runId || typeof runId !== "string") {
    throw new Error(`downloadAudit expected runId:string, got: ${typeof runId}`);
  }

  const base = apiBaseUrl();
  const fmt = (opts?.format || "pdf").toLowerCase();
  const url = `${base.replace(/\/+$/, "")}/audit/runs/${encodeURIComponent(runId)}/download?format=${encodeURIComponent(fmt)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      ...buildHeaders(),
      "Accept": fmt === "json" ? "application/json" : "application/pdf",
    },
  });

  if (!res.ok) {
    throw new Error(`Audit download failed (${res.status})`);
  }

  const blob = await res.blob();
  const blobUrl = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = opts?.filename ?? `astrix-report-${runId}.${fmt === "json" ? "json" : "pdf"}`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.URL.revokeObjectURL(blobUrl);
}