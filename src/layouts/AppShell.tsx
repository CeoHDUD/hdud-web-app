/* C:\HDUD_DATA\hdud-web-app\src\layouts\AppShell.tsx */

import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useUsage, buildUsageSnapshot } from "../hooks/useUsage";

type Props = { onLogout: () => void };

const DEBUG_AUTH = (import.meta as any).env?.VITE_DEBUG_AUTH === "1";

type AuthDebugStatus = "ok" | "refreshed" | "fail";

type DirtyState = {
  dirty: boolean;
  message?: string;
  source?: string;
};

type MiniProfileState = {
  initials: string;
  avatar_url: string | null;
  name: string;
  bio: string;
  headline: string;
};

type SubscriptionPendingChange = {
  change_id?: number | null;
  status?: string | null;
  type?: "DOWNGRADE_NEXT_CYCLE" | "CANCEL_AT_PERIOD_END" | string | null;
  current_plan_code?: string | null;
  current_plan_name?: string | null;
  next_plan_code?: string | null;
  next_plan_name?: string | null;
  effective_at?: string | null;
  requested_at?: string | null;
  applied_at?: string | null;
  cancelled_at?: string | null;
};

type SubscriptionResponse = {
  ok?: boolean;
  subscription?: {
    status?:
      | "ACTIVE"
      | "PENDING_DOWNGRADE"
      | "PENDING_CANCELLATION"
      | "CANCELLED"
      | string;
    status_label?: string | null;
    current_plan_code?: string | null;
    current_plan_name?: string | null;
    current_period_start?: string | null;
    current_period_end?: string | null;
    pending_change?: SubscriptionPendingChange | null;
  } | null;
};

type DashboardPulseItem = {
  type?: "memory" | "chapter";
  date?: string | null;
  authorId?: number | string | null;
  meta?: {
    status?: string | null;
    publication_status?: string | null;
    activity_at?: string | null;
    author_id?: number | string | null;
    relationship_type?: string | null;
  };
};

type FeedResponse = {
  items?: DashboardPulseItem[];
  legacy?: {
    items?: DashboardPulseItem[];
  };
};

type DashboardPulse = {
  signals24h: number;
  stories2h: number;
  chaptersToday: number;
};

function safeJsonParse(v: string | null) {
  if (!v) return null;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

function getApiBase() {
  return ((import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000")
    .replace("localhost", "127.0.0.1");
}

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

function safeInitials(name?: string | null) {
  const s = String(name ?? "").trim();
  if (!s) return "AN";
  const parts = s.split(/\s+/g).filter(Boolean);
  const a = (parts[0]?.[0] ?? "A").toUpperCase();
  const b = (parts[1]?.[0] ?? parts[0]?.[1] ?? "N").toUpperCase();
  return `${a}${b}`.slice(0, 2);
}

function toAbsUrl(s: string | null) {
  if (!s) return null;

  try {
    const value = String(s).trim();
    if (!value) return null;

    const lower = value.toLowerCase();
    if (lower === "null" || lower === "undefined" || lower === "false") {
      return null;
    }

    if (/^https?:\/\//i.test(value)) {
      return value
        .replace("http://localhost", "http://127.0.0.1")
        .replace("https://localhost", "https://127.0.0.1");
    }

    if (value.startsWith("/")) {
      const API_BASE_URL =
        (import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000";

      return `${API_BASE_URL.replace("localhost", "127.0.0.1")}${value}`;
    }

    return null;
  } catch {
    return null;
  }
}

function formatSeconds(sec: number) {
  if (!sec || sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m} min`;
  return `${m}m ${s}s`;
}

function safeDateMs(value?: string | null) {
  if (!value) return null;

  const d1 = new Date(value);
  if (!Number.isNaN(d1.getTime())) return d1.getTime();

  const d2 = new Date(String(value).replace(" ", "T"));
  if (!Number.isNaN(d2.getTime())) return d2.getTime();

  return null;
}

function isSameLocalDay(aMs: number, bMs: number) {
  const a = new Date(aMs);
  const b = new Date(bMs);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function normalizeDashboardFeedItems(payload: FeedResponse | null | undefined): DashboardPulseItem[] {
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.legacy?.items)) return payload.legacy.items;
  return [];
}

function isStrictlyPublished(item: DashboardPulseItem): boolean {
  if (!item) return false;
  if (item.type !== "memory" && item.type !== "chapter") return false;

  const rawStatus = item?.meta?.publication_status ?? item?.meta?.status ?? "";
  const status = String(rawStatus).trim().toUpperCase();

  return status === "PUBLISHED" || status === "PUBLIC" || status === "SHARED";
}

function normalizeRelationshipValue(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

function isSelfFeedItem(item: DashboardPulseItem, meAuthorId?: number | null): boolean {
  const relationship = normalizeRelationshipValue(item?.meta?.relationship_type);
  if (relationship === "self" || relationship === "owner") return true;

  const feedAuthorId = Number(item?.authorId ?? item?.meta?.author_id ?? NaN);
  if (
    Number.isFinite(feedAuthorId) &&
    Number.isFinite(Number(meAuthorId)) &&
    feedAuthorId === Number(meAuthorId)
  ) {
    return true;
  }

  return false;
}

function nowKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = d.getHours();
  const band = h < 6 ? "madrugada" : h < 12 ? "manhã" : h < 18 ? "tarde" : "noite";
  return `${y}-${m}-${day}-${band}`;
}

function MiniProfileAvatar({
  name,
  initials,
  avatarUrl,
}: {
  name: string;
  initials: string;
  avatarUrl: string | null;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl, name]);

  const showImage = !!avatarUrl && !imgFailed && avatarUrl.includes("/cdn/");

  return (
    <div
      style={{
        width: 72,
        height: 72,
        borderRadius: 16,
        border: "1px solid var(--hdud-border)",
        background: "rgba(255,255,255,0.04)",
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
      }}
      aria-label={name}
      title={name}
    >
      {showImage ? (
        <img
          src={avatarUrl}
          alt={name}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "grid",
            placeItems: "center",
            fontWeight: 800,
            letterSpacing: "-0.02em",
          }}
        >
          {initials}
        </div>
      )}
    </div>
  );
}

type IconName =
  | "home"
  | "feed"
  | "chapters"
  | "memories"
  | "timeline"
  | "network"
  | "plans"
  | "profile"
  | "settings";

function Icon({ name }: { name: IconName }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": true,
  } as const;

  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path
            d="M4 10.6 12 4l8 6.6V20a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 20v-9.4Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 21.8V14a1.2 1.2 0 0 1 1.2-1.2h3.2A1.2 1.2 0 0 1 14.8 14v7.8"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "feed":
      return (
        <svg {...common}>
          <path
            d="M5 6h14M5 12h14M5 18h10"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "chapters":
      return (
        <svg {...common}>
          <path
            d="M6 4h10a2 2 0 0 1 2 2v14H8a2 2 0 0 0-2 2V4Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M8 8h8M8 12h8M8 16h6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "memories":
      return (
        <svg {...common}>
          <path
            d="M7 21h10a2 2 0 0 0 2-2V8l-5-5H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M14 3v5h5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M8 13h8M8 17h6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "timeline":
      return (
        <svg {...common}>
          <path
            d="M6 6h6M6 12h10M6 18h14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M4 6h.01M4 12h.01M4 18h.01"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "network":
      return (
        <svg {...common}>
          <path
            d="M8 10.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <path
            d="M17 8.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <path
            d="M6 20.8v-.7A4.1 4.1 0 0 1 10.1 16h3.1a4.1 4.1 0 0 1 4.1 4.1v.7"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17.8 20.8v-.5a3.4 3.4 0 0 0-2.1-3.2"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "plans":
      return (
        <svg {...common}>
          <rect
            x="3.5"
            y="6"
            width="17"
            height="12"
            rx="2.4"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <path
            d="M3.5 10.2h17"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M7.5 14.8h3.2"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "profile":
      return (
        <svg {...common}>
          <path
            d="M20 21a8 8 0 0 0-16 0"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M12 13a4.2 4.2 0 1 0 0-8.4A4.2 4.2 0 0 0 12 13Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <path
            d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <path
            d="M19.4 15a8.6 8.6 0 0 0 .06-1 8.6 8.6 0 0 0-.06-1l2.06-1.6-2-3.46-2.5 1a8.7 8.7 0 0 0-1.72-1l-.38-2.68H9.1l-.38 2.68a8.7 8.7 0 0 0-1.72 1l-2.5-1-2 3.46L4.6 13a8.6 8.6 0 0 0-.06 1 8.6 8.6 0 0 0 .06 1l-2.06 1.6 2 3.46 2.5-1a8.7 8.7 0 0 0 1.72 1l.38 2.68h5.8l.38-2.68a8.7 8.7 0 0 0 1.72-1l2.5 1 2-3.46L19.4 15Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      return null;
  }
}

export default function AppShell({ onLogout }: Props) {
  const loc = useLocation();
  const nav = useNavigate();
  const { data: usageData, isValidating: isUsageValidating } = useUsage();

  const [dirty, setDirty] = useState<DirtyState>({ dirty: false });
  const [subscription, setSubscription] = useState<SubscriptionResponse["subscription"] | null>(null);
  const [dashboardPulse, setDashboardPulse] = useState<DashboardPulse>({
    signals24h: 0,
    stories2h: 0,
    chaptersToday: 0,
  });
  const [pulseRefreshing, setPulseRefreshing] = useState(false);

  const [miniProfile, setMiniProfile] = useState<MiniProfileState>({
    initials: "AN",
    avatar_url: null,
    name: "Alexandre Neves",
    bio: "DBA Senior | HDUD",
    headline: "Founder | CEO HDUD",
  });

  useEffect(() => {
    const raw = safeJsonParse(localStorage.getItem("HDUD_PROFILE"));
    if (raw) {
      const name = String(raw?.name ?? "Alexandre Neves");
      const bio = String(raw?.bio ?? "DBA Senior | HDUD");
      const headline = String(raw?.headline ?? "Founder | CEO HDUD");
      const avatar_url = toAbsUrl(raw?.avatar_url ?? null);

      setMiniProfile({
        initials: safeInitials(name),
        avatar_url,
        name,
        bio,
        headline,
      });
    }

    const dirtyRaw = safeJsonParse(localStorage.getItem("HDUD_DIRTY"));
    if (dirtyRaw) {
      setDirty({
        dirty: !!dirtyRaw?.dirty,
        message: dirtyRaw?.message,
        source: dirtyRaw?.source,
      });
    }
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "HDUD_PROFILE") {
        const raw = safeJsonParse(e.newValue);
        const name = String(raw?.name ?? "Alexandre Neves");
        const bio = String(raw?.bio ?? "DBA Senior | HDUD");
        const headline = String(raw?.headline ?? "Founder | CEO HDUD");
        const avatar_url = toAbsUrl(raw?.avatar_url ?? null);

        setMiniProfile({
          initials: safeInitials(name),
          avatar_url,
          name,
          bio,
          headline,
        });
      }

      if (e.key === "HDUD_DIRTY") {
        const raw = safeJsonParse(e.newValue);
        setDirty({
          dirty: !!raw?.dirty,
          message: raw?.message,
          source: raw?.source,
        });
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSubscription() {
      const token = getTokenFromStorage();
      if (!token) {
        if (active) setSubscription(null);
        try {
          sessionStorage.removeItem("HDUD_SUBSCRIPTION_ENDPOINT_UNAVAILABLE");
        } catch {}
        return;
      }

      let subscriptionUnavailable = false;
      try {
        subscriptionUnavailable =
          sessionStorage.getItem("HDUD_SUBSCRIPTION_ENDPOINT_UNAVAILABLE") === "1";
      } catch {}

      if (subscriptionUnavailable) {
        if (active) setSubscription(null);
        return;
      }

      try {
        const res = await fetch(`${getApiBase()}/api/me/subscription`, {
          method: "GET",
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!active) return;

        if (res.status === 404) {
          try {
            sessionStorage.setItem("HDUD_SUBSCRIPTION_ENDPOINT_UNAVAILABLE", "1");
          } catch {}
          setSubscription(null);
          return;
        }

        const json = (await res.json().catch(() => null)) as SubscriptionResponse | null;

        if (!active) return;

        if (res.ok && json?.ok) {
          try {
            sessionStorage.removeItem("HDUD_SUBSCRIPTION_ENDPOINT_UNAVAILABLE");
          } catch {}
          setSubscription(json.subscription || null);
        } else {
          setSubscription(null);
        }
      } catch {
        if (active) setSubscription(null);
      }
    }

    void loadSubscription();

    return () => {
      active = false;
    };
  }, [loc.pathname]);

  useEffect(() => {
    let active = true;

    async function loadDashboardPulse() {
      const token = getTokenFromStorage();
      if (!token) {
        if (active) {
          setDashboardPulse({
            signals24h: 0,
            stories2h: 0,
            chaptersToday: 0,
          });
        }
        return;
      }

      setPulseRefreshing(true);

      try {
        const meRaw = safeJsonParse(localStorage.getItem("HDUD_PROFILE"));
        const myAuthorId = Number(meRaw?.author_id ?? NaN);

        const res = await fetch(`${getApiBase()}/feed?limit=24`, {
          method: "GET",
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!active) return;

        if (!res.ok) {
          setDashboardPulse({
            signals24h: 0,
            stories2h: 0,
            chaptersToday: 0,
          });
          return;
        }

        const json = (await res.json().catch(() => null)) as FeedResponse | null;
        const items = normalizeDashboardFeedItems(json).filter(isStrictlyPublished);
        const socialOnly = items.filter((item) => !isSelfFeedItem(item, myAuthorId));

        const now = Date.now();
        const twoH = 2 * 60 * 60 * 1000;
        const day24 = 24 * 60 * 60 * 1000;

        const withMs = socialOnly.map((it) => {
          const ms = safeDateMs(it?.meta?.activity_at || it?.date || null);
          return { it, ms };
        });

        const last24h = withMs.filter((x) => x.ms != null && now - (x.ms as number) <= day24);
        const last2h = withMs.filter((x) => x.ms != null && now - (x.ms as number) <= twoH);
        const todayChapters = withMs.filter((x) => {
          if (x.it.type !== "chapter") return false;
          if (x.ms == null) return false;
          return isSameLocalDay(x.ms as number, now);
        });

        setDashboardPulse({
          signals24h: last24h.length,
          stories2h: last2h.filter((x) => x.it.type === "memory").length,
          chaptersToday: todayChapters.length,
        });
      } catch {
        if (!active) return;
        setDashboardPulse({
          signals24h: 0,
          stories2h: 0,
          chaptersToday: 0,
        });
      } finally {
        if (active) setPulseRefreshing(false);
      }
    }

    if (loc.pathname.startsWith("/dashboard")) {
      void loadDashboardPulse();
    }

    return () => {
      active = false;
    };
  }, [loc.pathname]);

  function confirmIfDirty(nextPath?: string) {
    if (!dirty.dirty) return true;

    const msg =
      dirty.message ||
      "Você tem alterações não salvas. Se sair agora, pode perder o que digitou.";
    const extra = nextPath ? `\n\nIr para: ${nextPath}` : "";
    return window.confirm(`${msg}${extra}\n\nContinuar mesmo assim?`);
  }

  function guardedNavigate(path: string) {
    if (!confirmIfDirty(path)) return;
    nav(path);
  }

  function handleLogout() {
    if (!confirmIfDirty("Sair")) return;
    onLogout();
  }

  const usageSnapshot = useMemo(() => {
    if (!usageData) return null;
    return buildUsageSnapshot(usageData);
  }, [usageData]);

  const usedPct = Math.max(0, Math.min(100, Math.round(Number(usageSnapshot?.usedPct || 0))));
  const remainingPct = Math.max(
    0,
    Math.min(100, Math.round(Number(usageSnapshot?.remainingPct || 0)))
  );

  const usageLevel = usageSnapshot?.level || "normal";
  const isNearLimit = !!usageSnapshot?.isNearLimit;
  const isExhausted = !!usageSnapshot?.isExhausted;
  const consumedSeconds = Number(usageSnapshot?.consumedSeconds || 0);
  const reservedSeconds = Number(usageSnapshot?.reservedSeconds || 0);
  const remainingSeconds = Number(usageSnapshot?.remainingSeconds || 0);

  const subscriptionStatus = String(subscription?.status || "").toUpperCase();
  const pendingType = String(subscription?.pending_change?.type || "").toUpperCase();
  const hasPendingCancellation =
    subscriptionStatus === "PENDING_CANCELLATION" || pendingType === "CANCEL_AT_PERIOD_END";

  const hasPendingDowngrade =
    subscriptionStatus === "PENDING_DOWNGRADE" || pendingType === "DOWNGRADE_NEXT_CYCLE";

  const currentPlanLabel = String(
    subscription?.current_plan_name ||
      usageData?.plan?.name ||
      subscription?.current_plan_code ||
      usageData?.plan?.code ||
      "Plano"
  );

  const resolvedVisualLevel = useMemo(() => {
    if (hasPendingCancellation) return "recovery";
    if (hasPendingDowngrade) return "attention";
    return usageLevel;
  }, [hasPendingCancellation, hasPendingDowngrade, usageLevel]);

  const usageAccent = useMemo(() => {
    if (resolvedVisualLevel === "recovery") return "#b42318";
    if (resolvedVisualLevel === "attention") return "#9a3412";
    if (resolvedVisualLevel === "critical") return "#b42318";
    if (resolvedVisualLevel === "warning") return "#b54708";
    return "#166534";
  }, [resolvedVisualLevel]);

  const usageBarColor = useMemo(() => {
    if (resolvedVisualLevel === "recovery") return "#ef4444";
    if (resolvedVisualLevel === "attention") return "#f97316";
    if (resolvedVisualLevel === "critical") return "#ef4444";
    if (resolvedVisualLevel === "warning") return "#f59e0b";
    return "#22c55e";
  }, [resolvedVisualLevel]);

  const usageSoftBorder = useMemo(() => {
    if (resolvedVisualLevel === "recovery") return "#fecdd3";
    if (resolvedVisualLevel === "attention") return "#fed7aa";
    if (resolvedVisualLevel === "critical") return "#fecaca";
    if (resolvedVisualLevel === "warning") return "#fde68a";
    return "#bbf7d0";
  }, [resolvedVisualLevel]);

  const usageIndicatorBackground = useMemo(() => {
    if (resolvedVisualLevel === "recovery") return "rgba(239,68,68,0.10)";
    if (resolvedVisualLevel === "attention") return "rgba(249,115,22,0.10)";
    if (resolvedVisualLevel === "critical") return "rgba(239,68,68,0.10)";
    if (resolvedVisualLevel === "warning") return "rgba(245,158,11,0.12)";
    return "rgba(34,197,94,0.10)";
  }, [resolvedVisualLevel]);

  const usageStatusPill = useMemo(() => {
    if (hasPendingCancellation) {
      return {
        label: "Cancelamento agendado",
        bg: "#fff1f2",
        border: "#fecdd3",
        text: "#b42318",
      };
    }

    if (hasPendingDowngrade) {
      return {
        label: "Downgrade agendado",
        bg: "#fff7ed",
        border: "#fed7aa",
        text: "#9a3412",
      };
    }

    if (isExhausted) {
      return {
        label: "Uso interrompido",
        bg: "#fef2f2",
        border: "#fecaca",
        text: "#b42318",
      };
    }

    if (isNearLimit) {
      return {
        label: "Próximo do limite",
        bg: "#fffbeb",
        border: "#fde68a",
        text: "#b54708",
      };
    }

    return {
      label: "Uso sob controle",
      bg: "#f0fdf4",
      border: "#bbf7d0",
      text: "#166534",
    };
  }, [hasPendingCancellation, hasPendingDowngrade, isExhausted, isNearLimit]);

  const planNavTitle = useMemo(() => {
    if (hasPendingCancellation) {
      return `Plano & Uso · ${currentPlanLabel} · risco de saída · ${usedPct}% utilizado`;
    }

    if (hasPendingDowngrade) {
      return `Plano & Uso · ${currentPlanLabel} · mudança agendada · ${usedPct}% utilizado`;
    }

    return `Plano & Uso · ${currentPlanLabel} · ${usedPct}% utilizado`;
  }, [hasPendingCancellation, hasPendingDowngrade, currentPlanLabel, usedPct]);

  const navItems = useMemo(
    () => [
      { to: "/dashboard", label: "Início", icon: "home" as const },
      { to: "/feed", label: "Feed", icon: "feed" as const },
      { to: "/chapters", label: "Capítulos", icon: "chapters" as const },
      { to: "/memories", label: "Memórias", icon: "memories" as const },
      { to: "/timeline", label: "Timeline", icon: "timeline" as const },
      { to: "/network", label: "Minha Rede", icon: "network" as const },
      { to: "/plans", label: "Plano & Uso", icon: "plans" as const },
      { to: "/profile", label: "Perfil", icon: "profile" as const },
    ],
    []
  );

  const [authDebug, setAuthDebug] = useState<AuthDebugStatus>("ok");
  useEffect(() => {
    if (!DEBUG_AUTH) return;
    const t = setInterval(() => {
      const raw = localStorage.getItem("HDUD_TOKEN") || "";
      setAuthDebug(raw ? "ok" : "fail");
    }, 1500);
    return () => clearInterval(t);
  }, []);

  const isDashboard = loc.pathname.startsWith("/dashboard");
  const dayBand = useMemo(() => nowKey(), []);
  const epicentroLine = useMemo(() => {
    if (dayBand.includes("madrugada")) return "Silêncio por fora. Movimento por dentro.";
    if (dayBand.includes("manhã")) return "Comece publicando o que importa.";
    if (dayBand.includes("tarde")) return "O mundo segue — por dentro.";
    return "A noite guarda confissões.";
  }, [dayBand]);

  const leftCardStyle: React.CSSProperties = {
    marginTop: 12,
    border: "1px solid var(--hdud-border)",
    background: "var(--hdud-card)",
    borderRadius: 18,
    boxShadow: "var(--hdud-shadow-1)",
    padding: 14,
  };

  const compactMetricStyle: React.CSSProperties = {
    borderRadius: 14,
    padding: "10px 12px",
    border: "1px solid var(--hdud-border)",
    background: "color-mix(in srgb, var(--hdud-surface-2) 94%, transparent)",
    display: "flex",
    alignItems: "center",
    gap: 10,
    fontSize: 12,
    fontWeight: 900,
  };

  const leftActionButtonStyle: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    padding: "11px 12px",
    borderRadius: 14,
    border: "1px solid var(--hdud-border)",
    background: "transparent",
    fontWeight: 900,
    cursor: "pointer",
    textAlign: "left",
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "56px 300px minmax(0, 1fr)",
        minHeight: "100vh",
        background: "var(--hdud-bg)",
      }}
    >
      <aside
        style={{
          borderRight: "1px solid var(--hdud-border)",
          background: "var(--hdud-surface)",
          position: "sticky",
          top: 0,
          alignSelf: "stretch",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "10px 0",
          gap: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            width: "100%",
            alignItems: "center",
            height: "100%",
          }}
        >
          {navItems.map((it) => {
            const isPlans = it.to === "/plans";
            const isActive = loc.pathname.startsWith(it.to);

            return (
              <NavLink
                key={it.to}
                to={it.to}
                onClick={(e) => {
                  if (!confirmIfDirty(it.to)) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
                title={isPlans ? planNavTitle : it.label}
                aria-label={it.label}
                style={() => ({
                  height: 40,
                  width: 40,
                  borderRadius: 10,
                  border: isActive
                    ? "1px solid var(--hdud-accent-border)"
                    : isPlans
                      ? `1px solid ${usageSoftBorder}`
                      : "1px solid transparent",
                  background: isActive
                    ? "var(--hdud-accent-bg)"
                    : isPlans
                      ? usageIndicatorBackground
                      : "transparent",
                  display: "grid",
                  placeItems: "center",
                  color: isPlans ? usageAccent : "var(--hdud-text)",
                  position: "relative",
                })}
              >
                {() => (
                  <span
                    aria-hidden
                    style={{
                      width: 22,
                      height: 22,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name={it.icon} />
                    {isPlans && (
                      <span
                        style={{
                          position: "absolute",
                          top: 4,
                          right: 4,
                          width: 7,
                          height: 7,
                          borderRadius: 999,
                          background: usageBarColor,
                          boxShadow: "0 0 0 3px rgba(255,255,255,0.95)",
                        }}
                      />
                    )}
                  </span>
                )}
              </NavLink>
            );
          })}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              width: "100%",
              alignItems: "center",
              paddingBottom: 6,
            }}
          >
            <button
              onClick={() => guardedNavigate("/settings")}
              title="Configurações"
              aria-label="Configurações"
              style={{
                height: 40,
                width: 40,
                borderRadius: 10,
                border: loc.pathname.startsWith("/settings")
                  ? "1px solid var(--hdud-accent-border)"
                  : "1px solid transparent",
                background: loc.pathname.startsWith("/settings")
                  ? "var(--hdud-accent-bg)"
                  : "transparent",
                display: "grid",
                placeItems: "center",
                color: "var(--hdud-text)",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                if (loc.pathname.startsWith("/settings")) return;
                e.currentTarget.style.background = "rgba(255,255,255,0.03)";
                e.currentTarget.style.borderColor = "var(--hdud-border)";
              }}
              onMouseLeave={(e) => {
                if (loc.pathname.startsWith("/settings")) return;
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "transparent";
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 22,
                  height: 22,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name={"settings"} />
              </span>
            </button>

            <button
              onClick={handleLogout}
              title="Sair"
              aria-label="Sair"
              style={{
                height: 40,
                width: 40,
                borderRadius: 10,
                border: "1px solid transparent",
                background: "transparent",
                display: "grid",
                placeItems: "center",
                color: "var(--hdud-text)",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255,255,255,0.03)";
                e.currentTarget.style.borderColor = "var(--hdud-border)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "transparent";
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M16 17l5-5-5-5M21 12H9"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      <aside
        style={{
          borderRight: "1px solid var(--hdud-border)",
          background: "var(--hdud-bg)",
          padding: 14,
          position: "sticky",
          top: 0,
          alignSelf: "stretch",
          height: "100vh",
          overflowY: "auto",
        }}
      >
        <div
          style={{
            background: "var(--hdud-surface)",
            border: "1px solid var(--hdud-border)",
            borderRadius: 18,
            padding: 14,
            boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <MiniProfileAvatar
              name={miniProfile.name}
              initials={miniProfile.initials}
              avatarUrl={miniProfile.avatar_url}
            />

            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, lineHeight: 1.1, fontSize: 16 }}>
                {miniProfile.name}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--hdud-muted)",
                  marginTop: 2,
                }}
              >
                {miniProfile.bio}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--hdud-muted)",
                  marginTop: 2,
                }}
              >
                {miniProfile.headline}
              </div>
            </div>
          </div>

          {DEBUG_AUTH && (
            <div style={{ marginTop: 10, fontSize: 12, color: "var(--hdud-muted)" }}>
              auth: <b>{authDebug}</b>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => guardedNavigate("/plans")}
          title="Abrir detalhes de plano e uso"
          aria-label="Abrir detalhes de plano e uso"
          style={{
            marginTop: 12,
            width: "100%",
            textAlign: "left",
            background: "#ffffff",
            border: `1px solid ${usageSoftBorder}`,
            borderRadius: 18,
            padding: 14,
            boxShadow:
              resolvedVisualLevel === "recovery"
                ? "0 14px 30px rgba(239,68,68,0.12)"
                : resolvedVisualLevel === "attention"
                  ? "0 14px 30px rgba(249,115,22,0.10)"
                  : resolvedVisualLevel === "critical"
                    ? "0 14px 30px rgba(239,68,68,0.10)"
                    : resolvedVisualLevel === "warning"
                      ? "0 14px 30px rgba(245,158,11,0.10)"
                      : "0 10px 24px rgba(15,23,42,0.06)",
            cursor: "pointer",
            transition: "transform 120ms ease, box-shadow 120ms ease, border-color 120ms ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-1px)";
            e.currentTarget.style.boxShadow =
              resolvedVisualLevel === "recovery"
                ? "0 18px 36px rgba(239,68,68,0.16)"
                : resolvedVisualLevel === "attention"
                  ? "0 18px 36px rgba(249,115,22,0.14)"
                  : resolvedVisualLevel === "critical"
                    ? "0 18px 36px rgba(239,68,68,0.14)"
                    : resolvedVisualLevel === "warning"
                      ? "0 18px 36px rgba(245,158,11,0.14)"
                      : "0 14px 30px rgba(15,23,42,0.10)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow =
              resolvedVisualLevel === "recovery"
                ? "0 14px 30px rgba(239,68,68,0.12)"
                : resolvedVisualLevel === "attention"
                  ? "0 14px 30px rgba(249,115,22,0.10)"
                  : resolvedVisualLevel === "critical"
                    ? "0 14px 30px rgba(239,68,68,0.10)"
                    : resolvedVisualLevel === "warning"
                      ? "0 14px 30px rgba(245,158,11,0.10)"
                      : "0 10px 24px rgba(15,23,42,0.06)";
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: "#6b7280",
                letterSpacing: "0.02em",
              }}
            >
              💳 Plano & Uso
            </div>

            <div
              style={{
                marginTop: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 900,
                  color: "#111827",
                  lineHeight: 1.1,
                }}
              >
                {currentPlanLabel}
              </div>

              <div
                style={{
                  borderRadius: 999,
                  padding: "6px 10px",
                  fontSize: 11,
                  fontWeight: 900,
                  background: usageStatusPill.bg,
                  color: usageStatusPill.text,
                  border: `1px solid ${usageStatusPill.border}`,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {usageStatusPill.label}
              </div>
            </div>
          </div>

          {isUsageValidating && (
            <div
              style={{
                marginTop: 8,
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: 11,
                color: "#9ca3af",
                fontWeight: 800,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: usageBarColor,
                  display: "inline-block",
                  boxShadow: `0 0 0 4px ${usageIndicatorBackground}`,
                }}
              />
              Atualizando uso...
            </div>
          )}

          <div
            style={{
              marginTop: 10,
              height: 10,
              borderRadius: 999,
              background: "#eef2f7",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${usedPct}%`,
                height: "100%",
                borderRadius: 999,
                background: usageBarColor,
                transition: "width 180ms ease",
              }}
            />
          </div>

          <div
            style={{
              marginTop: 8,
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              fontSize: 12,
              color: "#667085",
              fontWeight: 700,
            }}
          >
            <span>{usedPct}% utilizado</span>
            <span>{remainingPct}% restante</span>
          </div>

          <div
            style={{
              marginTop: 10,
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              fontSize: 12,
              color: "#667085",
            }}
          >
            <span>
              Consumido:{" "}
              <strong style={{ color: "#111827" }}>
                {formatSeconds(consumedSeconds)}
              </strong>
            </span>
            <span>
              Restante:{" "}
              <strong style={{ color: "#111827" }}>
                {formatSeconds(remainingSeconds)}
              </strong>
            </span>
          </div>

          {reservedSeconds > 0 && (
            <div
              style={{
                marginTop: 8,
                fontSize: 12,
                color: usageAccent,
                fontWeight: 800,
              }}
            >
              Em processamento: {formatSeconds(reservedSeconds)}
            </div>
          )}
        </button>

        {isDashboard ? (
          <>
            <div style={leftCardStyle}>
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      fontSize: 12,
                      fontWeight: 950,
                      letterSpacing: 0.8,
                      textTransform: "uppercase",
                    }}
                  >
                    <span>⚠️</span>
                    <span>Epicentro</span>
                  </div>

                  <div
                    style={{
                      marginTop: 8,
                      fontSize: 13,
                      fontWeight: 900,
                      lineHeight: 1.25,
                    }}
                  >
                    O mundo é por dentro.
                  </div>

                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 12,
                      opacity: 0.74,
                      fontWeight: 750,
                      lineHeight: 1.35,
                    }}
                  >
                    {epicentroLine}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => guardedNavigate("/dashboard")}
                  style={{
                    borderRadius: 999,
                    padding: "8px 12px",
                    fontWeight: 900,
                    background: "var(--hdud-surface-2)",
                    border: "1px solid var(--hdud-border)",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                  title="Atualizar dashboard"
                >
                  {pulseRefreshing ? "Atualizando…" : "Atualizar"}
                </button>
              </div>

              <div
                style={{
                  marginTop: 12,
                  display: "grid",
                  gap: 8,
                }}
              >
                <div style={compactMetricStyle}>
                  <span style={{ fontSize: 14 }}>🟢</span>
                  <span>{dashboardPulse.signals24h} sinais (24h)</span>
                </div>

                <div style={compactMetricStyle}>
                  <span style={{ fontSize: 14 }}>🔥</span>
                  <span>{dashboardPulse.stories2h} histórias (2h)</span>
                </div>

                <div style={compactMetricStyle}>
                  <span style={{ fontSize: 14 }}>✍️</span>
                  <span>{dashboardPulse.chaptersToday} capítulos (hoje)</span>
                </div>
              </div>
            </div>

            <div style={leftCardStyle}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    border: "1px solid var(--hdud-border)",
                    background: "var(--hdud-surface-2)",
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 900,
                    userSelect: "none",
                    boxShadow: "var(--hdud-shadow-0)",
                    flexShrink: 0,
                  }}
                  title={miniProfile.avatar_url ? "Avatar" : "Sem avatar"}
                >
                  {miniProfile.avatar_url ? (
                    <img
                      src={miniProfile.avatar_url}
                      alt="avatar"
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      onError={(e) => {
                        (e.currentTarget as any).style.display = "none";
                      }}
                    />
                  ) : (
                    <div style={{ fontSize: 14 }}>{miniProfile.initials}</div>
                  )}
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: "var(--hdud-muted)",
                      letterSpacing: "0.02em",
                    }}
                  >
                    PUBLICAÇÃO
                  </div>

                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 16,
                      fontWeight: 950,
                      lineHeight: 1.1,
                    }}
                  >
                    Começar publicação
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => guardedNavigate("/memories")}
                style={{
                  marginTop: 12,
                  width: "100%",
                  textAlign: "left",
                  border: "1px solid var(--hdud-accent-border)",
                  background: "var(--hdud-accent-bg)",
                  borderRadius: 999,
                  padding: "13px 14px",
                  fontSize: 13,
                  fontWeight: 950,
                  cursor: "pointer",
                  boxShadow: "0 10px 24px rgba(15,23,42,0.08)",
                }}
                title="Começar publicação"
              >
                O que merece virar memória hoje?
              </button>

              <div
                style={{
                  marginTop: 12,
                  display: "grid",
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  onClick={() => guardedNavigate("/memories")}
                  style={leftActionButtonStyle}
                >
                  <span style={{ fontSize: 15 }}>📝</span>
                  <span>Memória</span>
                </button>

                <button
                  type="button"
                  onClick={() => guardedNavigate("/memories")}
                  style={leftActionButtonStyle}
                >
                  <span style={{ fontSize: 15 }}>🖼️</span>
                  <span>Foto</span>
                </button>

                <button
                  type="button"
                  onClick={() => guardedNavigate("/chapters")}
                  style={leftActionButtonStyle}
                >
                  <span style={{ fontSize: 15 }}>📚</span>
                  <span>Escrever capítulo</span>
                </button>
              </div>
            </div>
          </>
        ) : null}
      </aside>

      <main style={{ minWidth: 0, width: "100%" }}>
        <div
          style={{
            padding: "12px 8px 18px 8px",
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <Outlet />
        </div>
      </main>
    </div>
  );
}