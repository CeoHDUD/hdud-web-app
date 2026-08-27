/* C:\HDUD_DATA\hdud-web-app\src\layouts\AppShell.tsx */

import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useUsage, buildUsageSnapshot } from "../hooks/useUsage";
import { useAuth } from "../context/AuthContext";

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
  memories2h: number;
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
  return (
    (import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000"
  ).replace("localhost", "127.0.0.1");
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
    if (lower === "null" || lower === "undefined" || lower === "false")
      return null;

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

function asPlainObject(value: any): Record<string, any> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, any>;
}

function normalizeProfilePayload(payload: any): Record<string, any> | null {
  const root = asPlainObject(payload);
  if (!root) return null;

  const profileNode = asPlainObject(root.profile);
  const authorNode = asPlainObject(root.author);
  const userNode = asPlainObject(root.user);
  const dataNode = asPlainObject(root.data);

  const base = profileNode || authorNode || userNode || dataNode || root;

  const merged = {
    ...(userNode || {}),
    ...(authorNode || {}),
    ...(profileNode || {}),
    ...(dataNode || {}),
    ...(base || {}),
  } as Record<string, any>;

  const authorId =
    merged.author_id ??
    merged.authorId ??
    authorNode?.author_id ??
    authorNode?.authorId ??
    userNode?.author_id ??
    userNode?.authorId ??
    profileNode?.author_id ??
    profileNode?.authorId ??
    null;

  const name =
    merged.name ??
    merged.display_name ??
    merged.name_public ??
    merged.author_name ??
    authorNode?.name_public ??
    authorNode?.name ??
    profileNode?.display_name ??
    profileNode?.name ??
    null;

  const avatarUrl =
    merged.avatar_url ??
    merged.avatarUrl ??
    merged.photo_url ??
    merged.photoUrl ??
    authorNode?.avatar_url ??
    profileNode?.avatar_url ??
    null;

  const headline =
    merged.headline ??
    merged.role ??
    merged.title ??
    profileNode?.headline ??
    profileNode?.role ??
    "";

  const bio =
    merged.bio ??
    merged.bio_short ??
    merged.subtitle ??
    merged.description ??
    merged.location_label ??
    profileNode?.bio ??
    profileNode?.bio_short ??
    profileNode?.description ??
    "";

  return {
    ...merged,
    author_id: authorId,
    authorId,
    name,
    display_name: merged.display_name ?? name,
    name_public: merged.name_public ?? name,
    avatar_url: avatarUrl,
    bio,
    headline,
  };
}

function hasUsefulProfile(profile: any): boolean {
  const p = normalizeProfilePayload(profile);
  if (!p) return false;

  const name = String(p.name ?? p.display_name ?? p.name_public ?? "").trim();
  const avatar = String(p.avatar_url ?? "").trim();

  return !!avatar || (!!name && name !== "Autor HDUD");
}

async function fetchProfileWithFallback(
  token: string,
): Promise<Record<string, any> | null> {
  const endpoints = ["/api/me/profile", "/me/profile", "/profile"];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(getApiBase() + endpoint, {
        method: "GET",
        cache: "no-store",
        headers: { Authorization: "Bearer " + token },
      });

      if (!res.ok) continue;

      const json = await res.json().catch(() => null);
      const normalized = normalizeProfilePayload(json);

      if (normalized && hasUsefulProfile(normalized)) {
        return normalized;
      }
    } catch {}
  }

  return null;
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

function normalizeDashboardFeedItems(
  payload: FeedResponse | null | undefined,
): DashboardPulseItem[] {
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
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function isSelfFeedItem(
  item: DashboardPulseItem,
  meAuthorId?: number | null,
): boolean {
  const relationship = normalizeRelationshipValue(
    item?.meta?.relationship_type,
  );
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
  const band =
    h < 6 ? "madrugada" : h < 12 ? "manhã" : h < 18 ? "tarde" : "noite";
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
        position: "relative",
        width: 64,
        height: 64,
        borderRadius: 18,
        border:
          "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
        background:
          "radial-gradient(circle at 35% 20%, color-mix(in srgb, var(--hdud-accent-bg) 70%, transparent), transparent 68%), var(--hdud-surface-2)",
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        boxShadow:
          "0 16px 38px color-mix(in srgb, var(--hdud-shadow-2) 16%, transparent), inset 0 1px 0 rgba(255,255,255,0.20)",
        flexShrink: 0,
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
            fontWeight: 950,
            letterSpacing: "-0.04em",
            color: "var(--hdud-text)",
          }}
        >
          {initials}
        </div>
      )}

      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 18,
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.22)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

type IconName =
  | "home"
  | "feed"
  | "chapters"
  | "books"
  | "memories"
  | "stories"
  | "cognitive"
  | "timeline"
  | "network"
  | "messages"
  | "notifications"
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
    case "stories":
      return (
        <svg {...common}>
          <path
            d="M12 21c4.4-2.9 6.7-6.1 6.7-9.5A6.7 6.7 0 0 0 12 4.8a6.7 6.7 0 0 0-6.7 6.7C5.3 14.9 7.6 18.1 12 21Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M12 15.1c1.9-1.3 2.9-2.7 2.9-4.1A2.9 2.9 0 0 0 12 8.1 2.9 2.9 0 0 0 9.1 11c0 1.4 1 2.8 2.9 4.1Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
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
    case "books":
      return (
        <svg {...common}>
          <path
            d="M5.5 4.5h9.2a2.1 2.1 0 0 1 2.1 2.1v13H7.6a2.1 2.1 0 0 0-2.1 2.1V4.5Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 4.5h7.2a2.1 2.1 0 0 1 2.1 2.1v13"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 9h6.2M8.5 13h6.2M8.5 17h4.4"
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
    case "messages":
      return (
        <svg {...common}>
          <path d="M4 5.8A2.8 2.8 0 0 1 6.8 3h10.4A2.8 2.8 0 0 1 20 5.8v7.4a2.8 2.8 0 0 1-2.8 2.8H10l-4.8 4v-4.3A2.8 2.8 0 0 1 4 13.2V5.8Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
          <path d="M8 8h8M8 12h5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
        </svg>
      );
    case "notifications":
      return (
        <svg {...common}>
          <path d="M6.5 16.8h11l-1.2-1.6V10a4.3 4.3 0 0 0-8.6 0v5.2l-1.2 1.6Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
          <path d="M10 19.4a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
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
    case "cognitive":
      return (
        <svg {...common}>
          <path
            d="M12 3.2c-4.5 0-8.1 3.35-8.1 7.85 0 2.5 1.12 4.72 2.88 6.17l-.58 3.12 3.14-.86c.84.28 1.74.43 2.66.43 4.5 0 8.1-3.52 8.1-8.02S16.5 3.2 12 3.2Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M8.15 11.15c1.18-1.25 2.47-1.25 3.85 0 1.38 1.25 2.67 1.25 3.85 0"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.4 14.65c1.02.82 2.2 1.23 3.6 1.23s2.58-.41 3.6-1.23"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M9.05 8.15h.01M12 7.45h.01M14.95 8.15h.01"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
}

export default function AppShell({ onLogout }: Props) {
  const { token, profile, setProfile } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const { data: usageData } = useUsage();

  const [dirty, setDirty] = useState<DirtyState>({ dirty: false });
  const [subscription, setSubscription] = useState<
    SubscriptionResponse["subscription"] | null
  >(null);
  const [dashboardPulse, setDashboardPulse] = useState<DashboardPulse>({
    signals24h: 0,
    memories2h: 0,
    chaptersToday: 0,
  });
  const [pulseRefreshing, setPulseRefreshing] = useState(false);
  const [socialUnread, setSocialUnread] = useState({ messages: 0, notifications: 0 });

  const previousPathRef = useRef(loc.pathname);

  useEffect(() => {
    if (!token) {
      previousPathRef.current = loc.pathname;
      return;
    }

    const previousPath = previousPathRef.current;
    const currentPath = loc.pathname;
    previousPathRef.current = currentPath;

    const leftNotifications =
      previousPath.startsWith("/notifications") &&
      !currentPath.startsWith("/notifications");

    const leftMessages =
      previousPath.startsWith("/messages") &&
      !currentPath.startsWith("/messages");

    if (!leftNotifications && !leftMessages) return;

    let cancelled = false;

    async function settleReadState() {
      const base = getApiBase();
      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      // Feedback imediato: o badge não deve permanecer visível enquanto o backend confirma.
      setSocialUnread((current) => ({
        messages: leftMessages ? 0 : current.messages,
        notifications: leftNotifications
          ? 0
          : leftMessages
            ? Math.max(0, current.notifications)
            : current.notifications,
      }));

      try {
        const requests: Promise<Response>[] = [];

        if (leftNotifications) {
          requests.push(
            fetch(`${base}/api/notifications/read-all`, {
              method: "POST",
              headers,
              cache: "no-store",
              body: "{}",
            }),
          );
        }

        if (leftMessages) {
          requests.push(
            fetch(`${base}/api/messages/read-all`, {
              method: "POST",
              headers,
              cache: "no-store",
              body: "{}",
            }),
          );
        }

        await Promise.all(requests);

        if (cancelled) return;

        // Confirma visualmente a leitura após a persistência.
        setSocialUnread((current) => ({
          messages: leftMessages ? 0 : current.messages,
          notifications: leftNotifications
            ? 0
            : leftMessages
              ? 0
              : current.notifications,
        }));

        window.dispatchEvent(new CustomEvent("hdud:social-unread-changed"));
      } catch {
        // O polling continua sendo a fonte de reconciliação em caso de falha transitória.
      }
    }

    void settleReadState();

    return () => {
      cancelled = true;
    };
  }, [loc.pathname, token]);


  useEffect(() => {
    if (!token) {
      setSocialUnread({ messages: 0, notifications: 0 });
      return;
    }

    let alive = true;
    async function loadSocialUnread() {
      try {
        const base = getApiBase();
        const headers = { Authorization: `Bearer ${token}` };
        const [m, n] = await Promise.all([
          fetch(`${base}/api/messages/unread-count`, { headers, cache: "no-store" }),
          fetch(`${base}/api/notifications/unread-count`, { headers, cache: "no-store" }),
        ]);
        const mj = m.ok ? await m.json() : {};
        const nj = n.ok ? await n.json() : {};
        if (alive) setSocialUnread({ messages: Number(mj?.unread_count || 0), notifications: Number(nj?.unread_count || 0) });
      } catch {
        if (alive) setSocialUnread((current) => current);
      }
    }

    void loadSocialUnread();

    function handleSocialUnreadChanged() {
      void loadSocialUnread();
    }

    window.addEventListener("hdud:social-unread-changed", handleSocialUnreadChanged);
    const timer = window.setInterval(loadSocialUnread, 10000);

    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("hdud:social-unread-changed", handleSocialUnreadChanged);
    };
  }, [token, loc.pathname]);

  const [miniProfile, setMiniProfile] = useState<MiniProfileState>({
    initials: "AN",
    avatar_url: null,
    name: "",
    bio: "",
    headline: "",
  });

  useEffect(() => {
    const raw = normalizeProfilePayload(profile);

    if (raw) {
      const name = String(
        raw?.name ?? raw?.display_name ?? raw?.name_public ?? "Autor HDUD",
      );
      const bio = String(raw?.bio ?? raw?.subtitle ?? raw?.description ?? "");
      const headline = String(
        raw?.headline ?? raw?.role ?? raw?.location ?? "",
      );
      const avatar_url = toAbsUrl(raw?.avatar_url ?? null);

      setMiniProfile({
        initials: safeInitials(name),
        avatar_url,
        name,
        bio,
        headline,
      });
    } else {
      setMiniProfile({
        initials: "AN",
        avatar_url: null,
        name: "",
        bio: "",
        headline: "",
      });
    }
  }, [profile]);

  useEffect(() => {
    let active = true;

    async function hydrateAuthenticatedProfile() {
      if (!token) return;

      const currentProfile = normalizeProfilePayload(profile);
      if (hasUsefulProfile(currentProfile)) return;

      const hydratedProfile = await fetchProfileWithFallback(token);
      if (!active || !hydratedProfile) return;

      setProfile(hydratedProfile);
    }

    void hydrateAuthenticatedProfile();

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    function loadDirtyState() {
      const dirtyRaw = safeJsonParse(localStorage.getItem("HDUD_DIRTY"));

      if (dirtyRaw) {
        setDirty({
          dirty: !!dirtyRaw?.dirty,
          message: dirtyRaw?.message,
          source: dirtyRaw?.source,
        });
      } else {
        setDirty({ dirty: false });
      }
    }

    loadDirtyState();

    function handleAuthChanged() {
      loadDirtyState();
    }

    function onStorage(e: StorageEvent) {
      if (e.key === "HDUD_DIRTY") loadDirtyState();
    }

    window.addEventListener("hdud:auth-changed", handleAuthChanged);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("hdud:auth-changed", handleAuthChanged);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSubscription() {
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
          sessionStorage.getItem("HDUD_SUBSCRIPTION_ENDPOINT_UNAVAILABLE") ===
          "1";
      } catch {}

      if (subscriptionUnavailable) {
        if (active) setSubscription(null);
        return;
      }

      try {
        const res = await fetch(`${getApiBase()}/api/me/subscription`, {
          method: "GET",
          cache: "no-store",
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!active) return;

        if (res.status === 404) {
          try {
            sessionStorage.setItem(
              "HDUD_SUBSCRIPTION_ENDPOINT_UNAVAILABLE",
              "1",
            );
          } catch {}
          setSubscription(null);
          return;
        }

        const json = (await res
          .json()
          .catch(() => null)) as SubscriptionResponse | null;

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
  }, [loc.pathname, token]);

  useEffect(() => {
    let active = true;

    async function loadDashboardPulse() {
      if (!token) {
        if (active) {
          setDashboardPulse({ signals24h: 0, memories2h: 0, chaptersToday: 0 });
        }
        return;
      }

      setPulseRefreshing(true);

      try {
        const myAuthorId = Number(
          profile?.author_id ?? profile?.authorId ?? NaN,
        );

        const res = await fetch(`${getApiBase()}/feed?limit=24`, {
          method: "GET",
          cache: "no-store",
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!active) return;

        if (!res.ok) {
          setDashboardPulse({ signals24h: 0, memories2h: 0, chaptersToday: 0 });
          return;
        }

        const json = (await res
          .json()
          .catch(() => null)) as FeedResponse | null;
        const items =
          normalizeDashboardFeedItems(json).filter(isStrictlyPublished);
        const socialOnly = items.filter(
          (item) => !isSelfFeedItem(item, myAuthorId),
        );

        const now = Date.now();
        const twoH = 2 * 60 * 60 * 1000;
        const day24 = 24 * 60 * 60 * 1000;

        const withMs = socialOnly.map((it) => {
          const ms = safeDateMs(it?.meta?.activity_at || it?.date || null);
          return { it, ms };
        });

        const last24h = withMs.filter(
          (x) => x.ms != null && now - (x.ms as number) <= day24,
        );
        const last2h = withMs.filter(
          (x) => x.ms != null && now - (x.ms as number) <= twoH,
        );
        const todayChapters = withMs.filter((x) => {
          if (x.it.type !== "chapter") return false;
          if (x.ms == null) return false;
          return isSameLocalDay(x.ms as number, now);
        });

        setDashboardPulse({
          signals24h: last24h.length,
          memories2h: last2h.filter((x) => x.it.type === "memory").length,
          chaptersToday: todayChapters.length,
        });
      } catch {
        if (!active) return;
        setDashboardPulse({ signals24h: 0, memories2h: 0, chaptersToday: 0 });
      } finally {
        if (active) setPulseRefreshing(false);
      }
    }

    if (loc.pathname.startsWith("/dashboard")) void loadDashboardPulse();

    return () => {
      active = false;
    };
  }, [loc.pathname, token, profile]);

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

  const usedPct = Math.max(
    0,
    Math.min(100, Math.round(Number(usageSnapshot?.usedPct || 0))),
  );
  const subscriptionStatus = String(subscription?.status || "").toUpperCase();
  const pendingType = String(
    subscription?.pending_change?.type || "",
  ).toUpperCase();
  const hasPendingCancellation =
    subscriptionStatus === "PENDING_CANCELLATION" ||
    pendingType === "CANCEL_AT_PERIOD_END";
  const hasPendingDowngrade =
    subscriptionStatus === "PENDING_DOWNGRADE" ||
    pendingType === "DOWNGRADE_NEXT_CYCLE";

  const currentPlanLabel = String(
    subscription?.current_plan_name ||
      usageData?.plan?.name ||
      subscription?.current_plan_code ||
      usageData?.plan?.code ||
      "Plano",
  );

  // Sidebar: Plano & Uso fica neutro por padrão e só entra em alerta
  // vermelho quando o consumo ultrapassa 90%.
  const isPlanUsageAlert = usedPct > 90;
  const usageAlertAccent = "#b42318";
  const usageAlertDot = "#ef4444";
  const usageAlertBorder = "#fecaca";
  const usageAlertBackground = "rgba(239,68,68,0.10)";

  const planNavTitle = useMemo(() => {
    if (hasPendingCancellation)
      return `Plano & Uso · ${currentPlanLabel} · risco de saída · ${usedPct}% utilizado`;
    if (hasPendingDowngrade)
      return `Plano & Uso · ${currentPlanLabel} · mudança agendada · ${usedPct}% utilizado`;
    return `Plano & Uso · ${currentPlanLabel} · ${usedPct}% utilizado`;
  }, [hasPendingCancellation, hasPendingDowngrade, currentPlanLabel, usedPct]);

  const navItems = useMemo(
    () => [
      { to: "/dashboard", label: "Dashboard", icon: "home" as const },
      { to: "/feed", label: "Feed", icon: "feed" as const },
      { to: "/memories", label: "Memórias", icon: "memories" as const },
      { to: "/stories", label: "Histórias", icon: "stories" as const },
      { to: "/chapters", label: "Capítulos", icon: "chapters" as const },
      { to: "/books", label: "Livro", icon: "books" as const },
      { to: "/network", label: "Rede", icon: "network" as const },
      { to: "/messages", label: "Mensagens", icon: "messages" as const },
      { to: "/notifications", label: "Notificações", icon: "notifications" as const },
    ],
    [],
  );

  const accountNavItems = useMemo(
    () => [
      { to: "/plans", label: "Plano & Uso", icon: "plans" as const },
      { to: "/profile", label: "Perfil", icon: "profile" as const },
    ],
    [],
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

  const isFeed = loc.pathname.startsWith("/feed");
  const isDashboardRoute = loc.pathname.startsWith("/dashboard");
  const isMemoryDetailRoute = /^\/memories\/[^/]+/.test(loc.pathname);
  const isMessagesRoute = loc.pathname.startsWith("/messages");
  const isSocialStageRoute = isFeed || isDashboardRoute || isMessagesRoute;

  const dayBand = useMemo(() => nowKey(), []);
  const epicentroLine = useMemo(() => {
    if (dayBand.includes("madrugada"))
      return "Silêncio por fora. Movimento por dentro.";
    if (dayBand.includes("manhã")) return "Comece publicando o que importa.";
    if (dayBand.includes("tarde")) return "O mundo segue — por dentro.";
    return "A noite guarda confissões.";
  }, [dayBand]);

  const HDUD_SHELL_NAV_WIDTH = 218;
  const HDUD_SHELL_RIGHT_RAIL_WIDTH = 260;

  const HDUD_SHELL_STAGE_MAX_WIDTH = 1840;
  const HDUD_SHELL_STAGE_GUTTER_LEFT = "clamp(10px, 1.2vw, 24px)";
  const HDUD_SHELL_STAGE_GUTTER_RIGHT = "clamp(10px, 1.2vw, 24px)";

  const isEditorStage =
    loc.pathname.startsWith("/memories") ||
    loc.pathname.startsWith("/stories") ||
    loc.pathname.startsWith("/chapters") ||
    loc.pathname.startsWith("/books") ||
    loc.pathname.startsWith("/network") ||
    loc.pathname.startsWith("/plans") ||
    loc.pathname.startsWith("/profile") ||
    loc.pathname.startsWith("/settings");

  const outletMaxWidth = isDashboardRoute
    ? 936
    : isFeed
      ? 860
      : isMessagesRoute
        ? 1380
        : isMemoryDetailRoute
        ? 1280
        : isEditorStage
          ? 1120
          : 1180;

  const outletPadding = isSocialStageRoute
    ? "18px 22px 28px 22px"
    : isEditorStage
      ? "18px 22px 28px 22px"
      : "10px 12px 18px 10px";

  const outletStageJustify: CSSProperties["justifyContent"] = isSocialStageRoute
    ? "flex-start"
    : "center";
  const outletStageMargin: CSSProperties["margin"] = isSocialStageRoute
    ? "0"
    : "0 auto";

  const outletStageMaxWidth = isDashboardRoute
    ? 1240
    : isFeed
      ? 1168
      : isMessagesRoute
        ? 1380
        : outletMaxWidth;

  const shellCardBase: CSSProperties = {
    position: "relative",
    overflow: "hidden",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 98%, transparent), color-mix(in srgb, var(--hdud-surface-2) 98%, transparent))",
    boxShadow:
      "0 20px 52px color-mix(in srgb, var(--hdud-shadow-2) 13%, transparent), inset 0 1px 0 rgba(255,255,255,0.28)",
    backdropFilter: "blur(16px)",
  };

  const leftCardStyle: CSSProperties = {
    ...shellCardBase,
    marginTop: 0,
    borderRadius: 20,
    padding: 12,
  };

  const compactMetricStyle: CSSProperties = {
    borderRadius: 15,
    padding: "10px 10px",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 94%, transparent), color-mix(in srgb, var(--hdud-surface) 90%, transparent))",
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 11,
    fontWeight: 900,
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.20)",
  };

  const leftActionButtonStyle: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    padding: "10px 11px",
    borderRadius: 14,
    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 92%, transparent), color-mix(in srgb, var(--hdud-surface-2) 94%, transparent))",
    fontWeight: 900,
    cursor: "pointer",
    textAlign: "left",
    color: "var(--hdud-text)",
    boxShadow:
      "0 8px 18px color-mix(in srgb, var(--hdud-shadow-1) 8%, transparent)",
    transition:
      "transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease",
  };

  return (
    <div
      className="hdud-shell-atmosphere"
      data-hdud-shell="true"
      style={{
        minHeight: "100vh",
        height: "100vh",
        width: "100%",
        background:
          "radial-gradient(980px 560px at 9% -4%, color-mix(in srgb, var(--hdud-accent-bg) 52%, transparent), transparent 66%), radial-gradient(860px 520px at 97% 7%, color-mix(in srgb, var(--hdud-warn-bg) 24%, transparent), transparent 70%), radial-gradient(720px 420px at 50% 105%, color-mix(in srgb, var(--hdud-surface-2) 74%, transparent), transparent 72%), var(--hdud-bg)",
        display: "flex",
        justifyContent: "center",
        alignItems: "stretch",
        paddingLeft: HDUD_SHELL_STAGE_GUTTER_LEFT,
        paddingRight: HDUD_SHELL_STAGE_GUTTER_RIGHT,
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: HDUD_SHELL_STAGE_MAX_WIDTH,
          display: "grid",
          gridTemplateColumns: isDashboardRoute
            ? `${HDUD_SHELL_NAV_WIDTH}px minmax(0, 1fr) ${HDUD_SHELL_RIGHT_RAIL_WIDTH}px`
            : `${HDUD_SHELL_NAV_WIDTH}px minmax(0, 1fr)`,
          columnGap: 0,
          height: "100vh",
          minHeight: 0,
          overflow: "hidden",
          background: "transparent",
        }}
      >
        <aside
          style={{
            position: "sticky",
            top: 14,
            alignSelf: "start",
            height: "min(820px, calc(100vh - 28px))",
            maxHeight: "min(820px, calc(100vh - 28px))",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            padding: "12px 10px",
            gap: 0,
            marginTop: 14,
            marginBottom: 14,
            borderRadius: 28,
            border:
              "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 96%, transparent), color-mix(in srgb, var(--hdud-surface-2) 98%, transparent))",
            backdropFilter: "blur(18px)",
            boxShadow:
              "0 24px 70px color-mix(in srgb, var(--hdud-shadow-2) 16%, transparent), inset 0 1px 0 rgba(255,255,255,0.22)",
            isolation: "isolate",
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              borderRadius: 26,
              overflow: "hidden",
              zIndex: 0,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -120,
                left: -80,
                width: 220,
                height: 220,
                borderRadius: 999,
                background:
                  "color-mix(in srgb, var(--hdud-accent-bg) 38%, transparent)",
                filter: "blur(62px)",
                opacity: 0.82,
              }}
            />

            <div
              style={{
                position: "absolute",
                bottom: -120,
                right: -80,
                width: 200,
                height: 200,
                borderRadius: 999,
                background:
                  "color-mix(in srgb, var(--hdud-warn-bg) 26%, transparent)",
                filter: "blur(62px)",
                opacity: 0.55,
              }}
            />
          </div>

          <div
            style={{
              position: "relative",
              zIndex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 2,
              width: "100%",
              height: "100%",
              minHeight: 0,
              alignItems: "stretch",
              overflowY: "auto",
              overflowX: "hidden",
              paddingBottom: 0,
              boxSizing: "border-box",
              scrollbarWidth: "none",
            }}
          >
            <button
              type="button"
              onClick={() => guardedNavigate("/profile")}
              title="Abrir perfil"
              aria-label="Abrir perfil"
              style={{
                width: "100%",
                border:
                  "1px solid color-mix(in srgb, var(--hdud-border) 76%, transparent)",
                borderRadius: 22,
                padding: 12,
                minHeight: 92,
                flexShrink: 0,
                marginBottom: 6,
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 96%, transparent), color-mix(in srgb, var(--hdud-surface-2) 92%, transparent))",
                boxShadow:
                  "0 14px 34px color-mix(in srgb, var(--hdud-shadow-1) 8%, transparent), inset 0 1px 0 rgba(255,255,255,0.22)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                cursor: "pointer",
                color: "var(--hdud-text)",
                textAlign: "left",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 18,
                  overflow: "hidden",
                  flexShrink: 0,
                  border:
                    "1px solid color-mix(in srgb, var(--hdud-border) 70%, transparent)",
                  background: "var(--hdud-surface-2)",
                  display: "grid",
                  placeItems: "center",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25)",
                }}
              >
                {miniProfile.avatar_url ? (
                  <img
                    src={miniProfile.avatar_url}
                    alt={miniProfile.name || "Autor HDUD"}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                    onError={(e) => {
                      (e.currentTarget as any).style.display = "none";
                    }}
                  />
                ) : (
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 950,
                      letterSpacing: "-0.04em",
                    }}
                  >
                    {miniProfile.initials}
                  </span>
                )}
              </div>

              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 950,
                    lineHeight: 1.15,
                    letterSpacing: "-0.04em",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {miniProfile.name || "Autor HDUD"}
                </div>
                <div
                  style={{
                    marginTop: 4,
                    fontSize: 11,
                    fontWeight: 800,
                    color: "var(--hdud-muted)",
                    lineHeight: 1.18,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {miniProfile.bio || "Presença narrativa"}
                </div>
                <div
                  style={{
                    marginTop: 2,
                    fontSize: 11,
                    fontWeight: 750,
                    color: "var(--hdud-muted)",
                    lineHeight: 1.18,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    opacity: 0.86,
                  }}
                >
                  {miniProfile.headline || "HDUD"}
                </div>
              </div>
            </button>

            {navItems.map((it) => {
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
                  title={it.label}
                  aria-label={it.label}
                  style={() => ({
                    position: "relative",
                    minHeight: 36,
                    flexShrink: 0,
                    width: "100%",
                    borderRadius: 16,
                    border: isActive
                      ? "1px solid var(--hdud-accent-border)"
                      : "1px solid transparent",
                    background: isActive
                      ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 86%, transparent), color-mix(in srgb, var(--hdud-surface) 94%, transparent))"
                      : "transparent",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    color: isActive
                      ? "var(--hdud-text)"
                      : "color-mix(in srgb, var(--hdud-text) 74%, transparent)",
                    textDecoration: "none",
                    padding: "0 10px",
                    boxSizing: "border-box",
                    transition:
                      "transform 180ms ease, box-shadow 180ms ease, background 180ms ease, border-color 180ms ease, opacity 180ms ease, color 180ms ease",
                    transform: isActive ? "translateX(1px)" : "translateX(0px)",
                    boxShadow: isActive
                      ? "0 14px 34px color-mix(in srgb, var(--hdud-accent-bg) 26%, transparent)"
                      : "none",
                    opacity: isActive ? 1 : 0.86,
                    overflow: "hidden",
                    fontSize: 13,
                    fontWeight: 930,
                    letterSpacing: "-0.02em",
                  })}
                >
                  {() => (
                    <>
                      {isActive ? (
                        <>
                          <span
                            aria-hidden
                            style={{
                              position: "absolute",
                              left: 0,
                              top: 10,
                              bottom: 10,
                              width: 3,
                              borderRadius: 999,
                              background: "var(--hdud-accent-border)",
                              boxShadow:
                                "0 0 16px color-mix(in srgb, var(--hdud-accent-border) 42%, transparent)",
                            }}
                          />
                          <div
                            aria-hidden
                            style={{
                              position: "absolute",
                              inset: 0,
                              borderRadius: 16,
                              background:
                                "radial-gradient(circle at 22% 50%, color-mix(in srgb, var(--hdud-accent-border) 12%, transparent) 0%, transparent 68%)",
                              pointerEvents: "none",
                            }}
                          />
                        </>
                      ) : null}

                      <span
                        aria-hidden
                        style={{
                          width: 25,
                          height: 25,
                          minWidth: 25,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          position: "relative",
                          zIndex: 1,
                          color: isActive
                            ? "var(--hdud-accent-border)"
                            : "currentColor",
                          filter: isActive
                            ? "drop-shadow(0 0 10px color-mix(in srgb, var(--hdud-accent-border) 18%, transparent))"
                            : "none",
                          transition:
                            "filter 180ms ease, transform 180ms ease, color 180ms ease",
                          transform: isActive ? "scale(1.04)" : "scale(1)",
                        }}
                      >
                        <Icon name={it.icon} />
                      </span>

                      <span
                        style={{
                          position: "relative",
                          zIndex: 1,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {it.label}
                      </span>
                      {it.to === "/messages" && socialUnread.messages > 0 ? (
                        <span style={{ marginLeft: "auto", minWidth: 19, height: 19, padding: "0 5px", borderRadius: 999, display: "grid", placeItems: "center", background: "var(--hdud-accent-border)", color: "var(--hdud-text)", fontSize: 9, fontWeight: 950, position: "relative", zIndex: 1 }}>
                          {socialUnread.messages > 99 ? "99+" : socialUnread.messages}
                        </span>
                      ) : null}
                      {it.to === "/notifications" && socialUnread.notifications > 0 ? (
                        <span style={{ marginLeft: "auto", minWidth: 19, height: 19, padding: "0 5px", borderRadius: 999, display: "grid", placeItems: "center", background: "var(--hdud-accent-border)", color: "var(--hdud-text)", fontSize: 9, fontWeight: 950, position: "relative", zIndex: 1 }}>
                          {socialUnread.notifications > 99 ? "99+" : socialUnread.notifications}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              );
            })}

            <div
              aria-hidden
              style={{
                height: 1,
                margin: "4px 10px 2px",
                background:
                  "color-mix(in srgb, var(--hdud-border) 82%, transparent)",
              }}
            />


            {accountNavItems.map((it) => {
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
                    position: "relative",
                    minHeight: 36,
                    flexShrink: 0,
                    width: "100%",
                    borderRadius: 15,
                    border: isActive
                      ? "1px solid var(--hdud-accent-border)"
                      : isPlans && isPlanUsageAlert
                        ? `1px solid ${usageAlertBorder}`
                        : "1px solid transparent",
                    background: isActive
                      ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 86%, transparent), color-mix(in srgb, var(--hdud-surface) 94%, transparent))"
                      : isPlans && isPlanUsageAlert
                        ? usageAlertBackground
                        : "transparent",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    color: isActive
                      ? "var(--hdud-text)"
                      : isPlans && isPlanUsageAlert
                        ? usageAlertAccent
                        : "color-mix(in srgb, var(--hdud-text) 70%, transparent)",
                    textDecoration: "none",
                    padding: "0 10px",
                    boxSizing: "border-box",
                    transition:
                      "transform 180ms ease, box-shadow 180ms ease, background 180ms ease, border-color 180ms ease, opacity 180ms ease, color 180ms ease",
                    transform: isActive ? "translateX(1px)" : "translateX(0px)",
                    boxShadow: isActive
                      ? "0 14px 34px color-mix(in srgb, var(--hdud-accent-bg) 24%, transparent)"
                      : "none",
                    opacity: isActive ? 1 : 0.84,
                    overflow: "hidden",
                    fontSize: 13,
                    fontWeight: 900,
                    letterSpacing: "-0.02em",
                  })}
                >
                  {() => (
                    <>
                      {isActive ? (
                        <span
                          aria-hidden
                          style={{
                            position: "absolute",
                            left: 0,
                            top: 8,
                            bottom: 8,
                            width: 3,
                            borderRadius: 999,
                            background: "var(--hdud-accent-border)",
                          }}
                        />
                      ) : null}

                      <span
                        aria-hidden
                        style={{
                          width: 25,
                          height: 25,
                          minWidth: 25,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          position: "relative",
                          zIndex: 1,
                          color: isActive
                            ? "var(--hdud-accent-border)"
                            : "currentColor",
                        }}
                      >
                        <Icon name={it.icon} />

                        {isPlans && isPlanUsageAlert && (
                          <span
                            style={{
                              position: "absolute",
                              top: 3,
                              right: 2,
                              width: 7,
                              height: 7,
                              borderRadius: 999,
                              background: usageAlertDot,
                              boxShadow: `0 0 0 3px rgba(255,255,255,0.95), 0 0 12px ${usageAlertDot}`,
                            }}
                          />
                        )}
                      </span>

                      <span
                        style={{
                          position: "relative",
                          zIndex: 1,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {it.label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}

            <button
              onClick={() => guardedNavigate("/settings")}
              title="Configurações"
              aria-label="Configurações"
              style={{
                position: "relative",
                minHeight: 36,
                flexShrink: 0,
                width: "100%",
                borderRadius: 15,
                border: loc.pathname.startsWith("/settings")
                  ? "1px solid var(--hdud-accent-border)"
                  : "1px solid transparent",
                background: loc.pathname.startsWith("/settings")
                  ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 86%, transparent), color-mix(in srgb, var(--hdud-surface) 94%, transparent))"
                  : "transparent",
                display: "flex",
                alignItems: "center",
                gap: 10,
                color: loc.pathname.startsWith("/settings")
                  ? "var(--hdud-text)"
                  : "color-mix(in srgb, var(--hdud-text) 70%, transparent)",
                padding: "0 10px",
                boxSizing: "border-box",
                cursor: "pointer",
                transition:
                  "transform 180ms ease, box-shadow 180ms ease, background 180ms ease, border-color 180ms ease, color 180ms ease",
                transform: loc.pathname.startsWith("/settings")
                  ? "translateX(1px)"
                  : "translateX(0px)",
                boxShadow: loc.pathname.startsWith("/settings")
                  ? "0 14px 34px color-mix(in srgb, var(--hdud-accent-bg) 24%, transparent)"
                  : "none",
                overflow: "hidden",
                fontSize: 13,
                fontWeight: 900,
                letterSpacing: "-0.02em",
              }}
            >
              {loc.pathname.startsWith("/settings") ? (
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 8,
                    bottom: 8,
                    width: 3,
                    borderRadius: 999,
                    background: "var(--hdud-accent-border)",
                  }}
                />
              ) : null}

              <span
                aria-hidden
                style={{
                  width: 25,
                  height: 25,
                  minWidth: 25,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  zIndex: 1,
                  color: loc.pathname.startsWith("/settings")
                    ? "var(--hdud-accent-border)"
                    : "currentColor",
                }}
              >
                <Icon name={"settings"} />
              </span>

              <span style={{ position: "relative", zIndex: 1 }}>
                Configurações
              </span>
            </button>

            <button
              onClick={handleLogout}
              title="Sair"
              aria-label="Sair"
              style={{
                position: "relative",
                minHeight: 36,
                flexShrink: 0,
                width: "100%",
                borderRadius: 15,
                border: "1px solid transparent",
                background: "transparent",
                display: "flex",
                alignItems: "center",
                gap: 10,
                color: "color-mix(in srgb, var(--hdud-text) 70%, transparent)",
                padding: "0 10px",
                boxSizing: "border-box",
                cursor: "pointer",
                opacity: 0.84,
                transition:
                  "opacity 180ms ease, transform 180ms ease, background 180ms ease, color 180ms ease",
                fontSize: 13,
                fontWeight: 900,
                letterSpacing: "-0.02em",
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 25,
                  height: 25,
                  minWidth: 25,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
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
              </span>

              <span>Sair</span>
            </button>
          </div>
        </aside>

        <main
          className="hdud-shell-main-scroll"
          style={{
            minWidth: 0,
            width: "100%",
            height: "100vh",
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
            display: "flex",
            justifyContent: outletStageJustify,
            alignSelf: "stretch",
            padding: outletPadding,
            boxSizing: "border-box",
            background: "transparent",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: outletStageMaxWidth,
              margin: outletStageMargin,
            }}
          >
            <Outlet />
          </div>
        </main>

        {isDashboardRoute ? (
          <aside
            style={{
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--hdud-bg) 94%, transparent), color-mix(in srgb, var(--hdud-surface-2) 18%, transparent))",
              borderLeft:
                "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
              padding: "14px 10px 10px 10px",
              height: "100vh",
              overflowY: "hidden",
              overflowX: "hidden",
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "grid", gap: 10 }}>
              <div style={leftCardStyle}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: 11,
                        fontWeight: 950,
                        letterSpacing: 0.7,
                        textTransform: "uppercase",
                      }}
                    >
                      <span>⚠️</span>
                      <span>Pulso narrativo</span>
                    </div>

                    <div
                      style={{
                        marginTop: 7,
                        fontSize: 13,
                        fontWeight: 950,
                        lineHeight: 1.2,
                        letterSpacing: "-0.04em",
                      }}
                    >
                      O presente está narrando.
                    </div>

                    <div
                      style={{
                        marginTop: 5,
                        fontSize: 11,
                        opacity: 0.74,
                        fontWeight: 750,
                        lineHeight: 1.28,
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
                      padding: "7px 10px",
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

                <div style={{ marginTop: 10, display: "grid", gap: 7 }}>
                  <div style={compactMetricStyle}>
                    <span style={{ fontSize: 14 }}>🟢</span>
                    <span>{dashboardPulse.signals24h} sinais reais (24h)</span>
                  </div>

                  <div style={compactMetricStyle}>
                    <span style={{ fontSize: 14 }}>🔥</span>
                    <span>{dashboardPulse.memories2h} memórias vivas (2h)</span>
                  </div>

                  <div style={compactMetricStyle}>
                    <span style={{ fontSize: 14 }}>✍️</span>
                    <span>{dashboardPulse.chaptersToday} capítulos (hoje)</span>
                  </div>
                </div>
              </div>

              <div style={leftCardStyle}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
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
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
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
                        fontSize: 11,
                        fontWeight: 850,
                        color: "var(--hdud-muted)",
                        letterSpacing: "0.03em",
                      }}
                    >
                      PUBLICAÇÃO
                    </div>
                    <div
                      style={{
                        marginTop: 2,
                        fontSize: 15,
                        fontWeight: 950,
                        lineHeight: 1.05,
                        letterSpacing: "-0.04em",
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
                    marginTop: 10,
                    width: "100%",
                    textAlign: "left",
                    border: "1px solid var(--hdud-accent-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 88%, transparent), color-mix(in srgb, var(--hdud-surface) 92%, transparent))",
                    borderRadius: 999,
                    padding: "10px 12px",
                    fontSize: 12,
                    fontWeight: 950,
                    cursor: "pointer",
                    color: "var(--hdud-text)",
                    boxShadow:
                      "0 12px 26px color-mix(in srgb, var(--hdud-accent-bg) 20%, transparent)",
                  }}
                  title="Começar publicação"
                >
                  O que merece virar memória hoje?
                </button>

                <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => guardedNavigate("/memories")}
                    style={leftActionButtonStyle}
                  >
                    <span style={{ fontSize: 14 }}>📝</span>
                    <span>Memória</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => guardedNavigate("/memories")}
                    style={leftActionButtonStyle}
                  >
                    <span style={{ fontSize: 14 }}>🖼️</span>
                    <span>Foto</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => guardedNavigate("/chapters")}
                    style={leftActionButtonStyle}
                  >
                    <span style={{ fontSize: 14 }}>📚</span>
                    <span>Escrever capítulo</span>
                  </button>
                </div>
              </div>

              <div style={leftCardStyle}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 980,
                    lineHeight: 1.18,
                    letterSpacing: -0.3,
                  }}
                >
                  Identidade é ativo.
                  <br />
                  Registro é poder.
                </div>
                <div
                  style={{
                    marginTop: 7,
                    fontSize: 11,
                    opacity: 0.78,
                    fontWeight: 750,
                    lineHeight: 1.28,
                  }}
                >
                  O HDUD trata memória como infraestrutura.
                </div>
              </div>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
