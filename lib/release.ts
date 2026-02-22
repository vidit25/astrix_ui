import { apiGet, apiPost } from "./api";

export type ChangeUnit = {
  id: string;
  name: string;
  domain: string;
  change_type: string;
  status: string;
  inherent_risk_score: number;
  inherent_risk_level: string;
  residual_risk_score: number;
  residual_risk_level: string;
  created_at?: string | null;
};

export type ReleaseCandidate = {
  id: string;
  name: string;
  status: string;
  aggregate_risk_score: number;
  aggregate_risk_level: string;
  created_at?: string | null;
};

export type ReleaseUnitRow = {
  link_id: string;
  included: boolean;
  blocked: boolean;
  reason: string;
  change_unit: {
    id: string;
    name: string;
    domain: string;
    change_type: string;
    residual_risk_score: number;
    residual_risk_level: string;
    status: string;
  };
};

export async function listChangeUnits(repoId?: string) {
  const qs = repoId ? `?repo_id=${encodeURIComponent(repoId)}` : "";
  return apiGet<ChangeUnit[]>(`/release/change-units${qs}`);
}

export async function createChangeUnit(body: any) {
  return apiPost<{ id: string }>(`/release/change-units`, body);
}

export async function listReleases() {
  return apiGet<ReleaseCandidate[]>(`/release/releases`);
}

export async function createRelease(body: any) {
  return apiPost<{ id: string }>(`/release/releases`, body);
}

export async function listReleaseUnits(releaseId: string) {
  return apiGet<ReleaseUnitRow[]>(`/release/releases/${releaseId}/units`);
}

export async function includeChangeUnit(releaseId: string, changeUnitId: string, included: boolean) {
  return apiPost(`/release/releases/${releaseId}/include/${changeUnitId}?included=${included}`, {});
}

export async function requestPromotion(body: any) {
  return apiPost(`/release/promotions`, body);
}

export async function evaluatePromotion(promotionId: string) {
  return apiPost(`/release/promotions/${promotionId}/evaluate`, {});
}

export async function attachQms(promotionId: string, externalId: string, status: string) {
  return apiPost(`/release/promotions/${promotionId}/attach-qms?external_id=${encodeURIComponent(externalId)}&status=${encodeURIComponent(status)}`, {});
}


export async function mockPushQms(promotionId: string) {
  return apiPost(`/qms/mock/push?promotion_id=${encodeURIComponent(promotionId)}`, {});
}

export async function mockApproveQms(externalId: string) {
  return apiPost(`/qms/mock/approve?external_id=${encodeURIComponent(externalId)}`, {});
}

export async function mockRejectQms(externalId: string) {
  return apiPost(`/qms/mock/reject?external_id=${encodeURIComponent(externalId)}`, {});
}

export async function autogenChangeUnitsGitDiff(releaseId: string, body: any) {
  return apiPost(`/release/releases/${releaseId}/autogen/git-diff`, body);
}

export async function rebuildDeps(releaseId: string) {
  return apiPost(`/release/releases/${releaseId}/deps/rebuild`, {});
}

export async function getDeps(releaseId: string) {
  return apiGet<any>(`/release/releases/${releaseId}/deps`);
}

export async function rolloverRelease(releaseId: string, newName: string) {
  return apiPost(`/release/releases/${releaseId}/rollover`, { new_name: newName });
}
