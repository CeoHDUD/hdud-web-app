export type AdminArea = {
  key: string;
  label: string;
  path: string;
  permission: string;
};

export const ADMIN_AREAS: AdminArea[] = [
  { key: "plans", label: "Planos", path: "/admin/plans", permission: "PLAN_READ" },
  { key: "campaigns", label: "Campanhas", path: "/admin/campaigns", permission: "CAMPAIGN_READ" },
  { key: "ai", label: "Governança & IA", path: "/admin/ai-governance", permission: "AI_LEDGER_READ" },
  { key: "metrics", label: "Métricas", path: "/admin/metrics", permission: "METRICS_READ" },
  { key: "ads", label: "Ads", path: "/admin/ads", permission: "ADS_READ" },
  { key: "operators", label: "Operadores", path: "/admin/operators", permission: "USER_CREATE" },
];

export function firstAdminPath(permissions: unknown): string {
  const set = new Set<string>((Array.isArray(permissions) ? permissions : []).map((v) => String(v)));
  return ADMIN_AREAS.find((area) => set.has(area.permission))?.path || "/login/admin";
}

export function firstAdminPathFromStorage(): string {
  try {
    const raw = localStorage.getItem("HDUD_PROFILE");
    if (!raw) return "/login/admin";
    const profile = JSON.parse(raw);
    return firstAdminPath(profile?.permissions || []);
  } catch {
    return "/login/admin";
  }
}

export function canAccessAdminPathFromStorage(pathname: string): boolean {
  try {
    const raw = localStorage.getItem("HDUD_PROFILE");
    if (!raw) return false;
    const profile = JSON.parse(raw);
    const permissions = new Set<string>((Array.isArray(profile?.permissions) ? profile.permissions : []).map((v: unknown) => String(v)));
    const area = ADMIN_AREAS.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
    return area ? permissions.has(area.permission) : true;
  } catch {
    return false;
  }
}
