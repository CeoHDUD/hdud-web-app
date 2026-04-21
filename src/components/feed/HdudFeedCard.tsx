// C:\HDUD_DATA\hdud-web-app\src\components\feed\HdudFeedCard.tsx

import { useEffect, useMemo, useState, type CSSProperties } from "react";

type FeedComment = {
  comment_id?: number;
  author_id?: number;
  author_name?: string | null;
  author_code?: string | null;
  content?: string | null;
  created_at?: string | null;
};

type SocialMeta = {
  event_type?: "LIKE" | "COMMENT" | "SHARE" | null;
  actor_author_id?: number | null;
  actor_name?: string | null;
};

type Counts = {
  likes?: number;
  comments?: number;
  shares?: number;
};

type Props = {
  sourceType: "MEMORY" | "CHAPTER";
  sourceId: number;
  title?: string | null;
  content?: string;
  createdAt?: string;
  imageUrl?: string | null;
  badges?: string[];
  imageAlt?: string;
  footerLabel?: string;
  authorName?: string | null;
  onClick?: () => void;
  variant?: "featured" | "compact";
  isOwner?: boolean;
  isFromNetwork?: boolean;
  isConnection?: boolean;
  social?: SocialMeta | null;
  counts?: Counts;
  likedByMe?: boolean;
  commentsPreview?: FeedComment[];
  onRefresh?: () => Promise<void> | void;
};

function sanitizeApiBase(value?: string | null): string {
  const raw = String(value || "").trim();

  if (!raw) return "/api";

  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, "");
  }

  const normalized = raw.startsWith("/") ? raw : `/${raw}`;
  return normalized.replace(/\/+$/, "");
}

function apiBase(): string {
  return sanitizeApiBase((import.meta as any).env?.VITE_API_BASE_URL);
}

function buildApiUrl(path: string): string {
  const base = apiBase();
  const cleanPath = `/${String(path || "").replace(/^\/+/, "")}`;
  return `${base}${cleanPath}`;
}

function getAnyToken(): string | null {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

function normalizeBadge(value: string) {
  return String(value || "").trim();
}

function dedupeBadges(input: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of input) {
    const badge = normalizeBadge(raw);
    if (!badge) continue;

    const key = badge.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    out.push(badge);
  }

  return out;
}

function isYouBadge(value: string) {
  return /^(você|voce)$/i.test(value);
}

function isConnectionBadge(value: string) {
  return /^conex[aã]o$/i.test(value);
}

function isNetworkBadge(value: string) {
  return /^sua rede$/i.test(value);
}

function isChapterPublishedBadge(value: string) {
  return /^cap[ií]tulo publicado$/i.test(value);
}

function isMemoryPublishedBadge(value: string) {
  return /^mem[oó]ria publicada$/i.test(value);
}

function buildSocialBadges({
  isOwner,
  isFromNetwork,
  isConnection,
}: {
  isOwner?: boolean;
  isFromNetwork?: boolean;
  isConnection?: boolean;
}) {
  if (isOwner) return ["Você"];
  if (isConnection) return ["Conexão"];
  if (isFromNetwork) return ["Sua rede"];
  return [];
}

function pickPrimaryBadge(input: string[]) {
  const cleaned = dedupeBadges(input);

  return (
    cleaned.find(isYouBadge) ||
    cleaned.find(isConnectionBadge) ||
    cleaned.find(isNetworkBadge) ||
    ""
  );
}

function resolveContentLabel(input: string[], sourceType: Props["sourceType"]) {
  const cleaned = dedupeBadges(input);

  if (cleaned.some(isChapterPublishedBadge)) return "CAPÍTULO";
  if (cleaned.some(isMemoryPublishedBadge)) return "MEMÓRIA";

  return sourceType === "CHAPTER" ? "CAPÍTULO" : "MEMÓRIA";
}

function getBadgeStyle(badge: string): CSSProperties {
  if (isYouBadge(badge)) {
    return {
      background: "linear-gradient(180deg, #ecfdf5 0%, #dcfce7 100%)",
      border: "1px solid #bbf7d0",
      color: "#166534",
    };
  }

  if (isConnectionBadge(badge)) {
    return {
      background: "linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)",
      border: "1px solid #bfdbfe",
      color: "#1d4ed8",
    };
  }

  if (isNetworkBadge(badge)) {
    return {
      background: "linear-gradient(180deg, #fff7ed 0%, #ffedd5 100%)",
      border: "1px solid #fed7aa",
      color: "#c2410c",
    };
  }

  return {
    background: "#f8fafc",
    border: "1px solid #dbe3ee",
    color: "#334155",
  };
}

function clampText(value: string, max = 280) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function normalizeCommentsPreview(input?: FeedComment[] | null) {
  if (!Array.isArray(input)) return [];

  return input
    .map((comment) => ({
      ...comment,
      author_name: String(comment?.author_name || "").trim() || "Autor",
      content: String(comment?.content || "").trim(),
    }))
    .filter((comment) => !!comment.content)
    .slice(0, 3);
}

function buildCommentSummary(count: number) {
  if (count <= 0) return null;
  if (count === 1) return "1 comentário nesta publicação";
  return `${count} comentários nesta publicação`;
}

function safeDateMs(value?: string | null) {
  if (!value) return null;

  const d1 = new Date(value);
  if (!Number.isNaN(d1.getTime())) return d1.getTime();

  const d2 = new Date(String(value).replace(" ", "T"));
  if (!Number.isNaN(d2.getTime())) return d2.getTime();

  return null;
}

function formatRelativePtBR(value?: string | null) {
  const ms = safeDateMs(value);
  if (!ms) return "agora";

  const diff = Date.now() - ms;
  const sec = Math.max(1, Math.floor(diff / 1000));

  if (sec < 60) return `há ${sec}s`;

  const min = Math.floor(sec / 60);
  if (min < 60) return `há ${min} min`;

  const hour = Math.floor(min / 60);
  if (hour < 24) return `há ${hour}h`;

  const day = Math.floor(hour / 24);
  if (day < 30) return `há ${day}d`;

  const month = Math.floor(day / 30);
  if (month < 12) return `há ${month}m`;

  const year = Math.floor(month / 12);
  return `há ${year}a`;
}

function formatAbsolutePtBR(value?: string | null) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return value;
  }
}

function computeInitialsFromText(value?: string | null) {
  const raw = String(value || "").trim();
  if (!raw) return "HD";

  const words = raw
    .split(/\s+/g)
    .map((part) => part.trim())
    .filter(Boolean);

  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return `${words[0].slice(0, 1)}${words[words.length - 1].slice(0, 1)}`.toUpperCase();
}

function resolveAuthorName({
  explicitAuthorName,
  badges,
  isOwner,
}: {
  explicitAuthorName?: string | null;
  badges: string[];
  isOwner?: boolean;
}) {
  const explicit = String(explicitAuthorName || "").trim();
  if (explicit) return explicit;
  if (isOwner || badges.some(isYouBadge)) return "Você";
  return "Autor HDUD";
}

function resolveFooterLabel(contentLabel: string, footerLabel?: string) {
  if (footerLabel && String(footerLabel).trim()) return String(footerLabel).trim();

  if (contentLabel === "CAPÍTULO") return "Capítulo publicado no ecossistema narrativo";
  return "Memória publicada no ecossistema narrativo";
}

function buildActorLine(social?: SocialMeta | null) {
  const actorName = String(social?.actor_name || "").trim();
  const eventType = String(social?.event_type || "").trim().toUpperCase();

  if (!actorName || !eventType) return null;
  if (eventType === "LIKE") return `${actorName} curtiu esta publicação`;
  if (eventType === "COMMENT") return `${actorName} comentou esta publicação`;
  if (eventType === "SHARE") return `${actorName} compartilhou esta publicação`;
  return null;
}

function formatCompactCount(value: number) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(value % 1000000 === 0 ? 0 : 1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  return String(value);
}

function resolveSurfaceAccent(contentLabel: string): {
  pillBg: string;
  pillColor: string;
  pillBorder: string;
  accentDot: string;
  accentSoft: string;
} {
  if (contentLabel === "CAPÍTULO") {
    return {
      pillBg: "#eff6ff",
      pillColor: "#1d4ed8",
      pillBorder: "#bfdbfe",
      accentDot: "#3b82f6",
      accentSoft: "rgba(59,130,246,0.12)",
    };
  }

  return {
    pillBg: "#f8fafc",
    pillColor: "#475569",
    pillBorder: "#dbe3ee",
    accentDot: "#64748b",
    accentSoft: "rgba(100,116,139,0.10)",
  };
}

function stripVariantParam(url: string): string {
  const clean = String(url || "").trim();
  if (!clean) return "";

  return clean
    .replace(/([?&])variant=[^&#]*(&?)/i, (_match, prefix, suffix) => {
      if (prefix === "?" && suffix) return "?";
      if (prefix === "&" && suffix) return "&";
      return "";
    })
    .replace(/[?&]$/, "")
    .replace(/\?&/, "?");
}

function appendQueryParam(url: string, key: string, value: string): string {
  const clean = String(url || "").trim();
  if (!clean) return clean;

  const joiner = clean.includes("?") ? "&" : "?";
  return `${clean}${joiner}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

function buildFeedImageUrl(url?: string | null): string | null {
  if (!url) return null;

  const clean = String(url).trim();
  if (!clean) return null;

  const withoutVariant = stripVariantParam(clean);

  if (withoutVariant.includes("/cdn/memories/")) {
    return appendQueryParam(withoutVariant, "variant", "feed");
  }

  if (/\/cdn\/memory-media\/\d+\/memory_\d+\/media_\d+\/(original|feed|thumb)$/i.test(withoutVariant)) {
    return withoutVariant.replace(/\/(original|thumb)$/i, "/feed");
  }

  return withoutVariant;
}

async function safeReadJson(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function readApiErrorMessage(response: Response, fallback: string) {
  const data = await safeReadJson(response);

  return (
    String(data?.error || "").trim() ||
    String(data?.detail || "").trim() ||
    String(data?.message || "").trim() ||
    `${fallback} (HTTP ${response.status}).`
  );
}

function ActionIcon({
  kind,
  filled = false,
}: {
  kind: "like" | "comment" | "share";
  filled?: boolean;
}) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: filled && kind === "like" ? "currentColor" : "none",
    xmlns: "http://www.w3.org/2000/svg",
  };

  if (kind === "comment") {
    return (
      <svg {...common} aria-hidden>
        <path
          d="M7 17.5L3.5 20V6a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "share") {
    return (
      <svg {...common} aria-hidden>
        <path
          d="M14 5h5v5M10 14 19 5M19 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg {...common} aria-hidden>
      <path
        d="M12.62 20.55a1 1 0 0 1-1.24 0C6.3 16.46 3 13.39 3 9.56 3 7 5.04 5 7.54 5c1.56 0 3.04.76 3.96 2.03A4.94 4.94 0 0 1 15.46 5C17.96 5 20 7 20 9.56c0 3.83-3.3 6.9-8.38 10.99Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SocialAction({
  label,
  icon,
  active = false,
  count = 0,
  disabled = false,
  onAction,
}: {
  label: string;
  icon: "like" | "comment" | "share";
  active?: boolean;
  count?: number;
  disabled?: boolean;
  onAction?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      onClick={onAction}
      disabled={disabled}
      style={{
        appearance: "none",
        border: active ? "1px solid #dbeafe" : "1px solid transparent",
        background: active ? "#eff6ff" : "transparent",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 42,
        width: "100%",
        padding: "8px 10px",
        borderRadius: 12,
        color: active ? "#1d4ed8" : "#475569",
        fontSize: 13,
        fontWeight: 900,
        cursor: disabled ? "default" : "pointer",
        transition:
          "background 160ms ease, color 160ms ease, border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease",
        opacity: disabled ? 0.7 : 1,
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        e.currentTarget.style.background = active ? "#dbeafe" : "#f8fafc";
        e.currentTarget.style.color = active ? "#1d4ed8" : "#0f172a";
        e.currentTarget.style.borderColor = active ? "#bfdbfe" : "#e2e8f0";
        e.currentTarget.style.transform = "translateY(-1px)";
        e.currentTarget.style.boxShadow = "0 8px 18px rgba(15, 23, 42, 0.06)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = active ? "#eff6ff" : "transparent";
        e.currentTarget.style.color = active ? "#1d4ed8" : "#475569";
        e.currentTarget.style.borderColor = active ? "#dbeafe" : "transparent";
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "none";
      }}
      aria-label={label}
      title={label}
    >
      <ActionIcon kind={icon} filled={active} />
      <span>{label}</span>
      <span style={{ opacity: 0.72 }}>{formatCompactCount(count)}</span>
    </button>
  );
}

export default function HdudFeedCard({
  sourceType,
  sourceId,
  title,
  content,
  createdAt,
  imageUrl,
  badges = [],
  imageAlt,
  footerLabel,
  authorName,
  onClick,
  variant = "compact",
  isOwner,
  isFromNetwork,
  isConnection,
  social,
  counts,
  likedByMe,
  commentsPreview,
  onRefresh,
}: Props) {
  const [imgError, setImgError] = useState(false);
  const [busyLike, setBusyLike] = useState(false);
  const [busyShare, setBusyShare] = useState(false);
  const [busyComment, setBusyComment] = useState(false);
  const [commentBoxOpen, setCommentBoxOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [comments, setComments] = useState<FeedComment[]>(normalizeCommentsPreview(commentsPreview));
  const [localCounts, setLocalCounts] = useState<Required<Counts>>({
    likes: Number(counts?.likes || 0),
    comments: Number(counts?.comments || 0),
    shares: Number(counts?.shares || 0),
  });
  const [localLiked, setLocalLiked] = useState(!!likedByMe);

  useEffect(() => {
    setComments(normalizeCommentsPreview(commentsPreview));
  }, [commentsPreview]);

  useEffect(() => {
    setLocalCounts({
      likes: Number(counts?.likes || 0),
      comments: Number(counts?.comments || 0),
      shares: Number(counts?.shares || 0),
    });
  }, [counts?.likes, counts?.comments, counts?.shares]);

  useEffect(() => {
    setLocalLiked(!!likedByMe);
  }, [likedByMe]);

  const normalizedImageUrl = useMemo(() => {
    return buildFeedImageUrl(imageUrl);
  }, [imageUrl]);

  const hasImage = !!normalizedImageUrl && !imgError;

  const normalizedBadges = useMemo(() => {
    const base = badges?.length ? badges : buildSocialBadges({ isOwner, isFromNetwork, isConnection });
    return dedupeBadges(base);
  }, [badges, isOwner, isFromNetwork, isConnection]);

  const socialBadge = useMemo(() => pickPrimaryBadge(normalizedBadges), [normalizedBadges]);

  const contentLabel = useMemo(() => {
    return resolveContentLabel(normalizedBadges, sourceType);
  }, [normalizedBadges, sourceType]);

  const resolvedAuthorName = useMemo(() => {
    return resolveAuthorName({
      explicitAuthorName: authorName,
      badges: normalizedBadges,
      isOwner,
    });
  }, [authorName, normalizedBadges, isOwner]);

  const authorInitials = useMemo(() => {
    return computeInitialsFromText(resolvedAuthorName || title);
  }, [resolvedAuthorName, title]);

  const postFooterLabel = useMemo(() => {
    return resolveFooterLabel(contentLabel, footerLabel);
  }, [contentLabel, footerLabel]);

  const preview = useMemo(() => {
    return clampText(content || "", hasImage ? 220 : 260);
  }, [content, hasImage]);

  const actorLine = useMemo(() => buildActorLine(social), [social]);
  const absoluteDate = useMemo(() => formatAbsolutePtBR(createdAt), [createdAt]);
  const relativeDate = useMemo(() => formatRelativePtBR(createdAt), [createdAt]);
  const accent = useMemo(() => resolveSurfaceAccent(contentLabel), [contentLabel]);
  const recentComments = useMemo(() => {
    return normalizeCommentsPreview(comments).slice(0, 2);
  }, [comments]);

  const hiddenCommentSummary = useMemo(() => {
    if (commentBoxOpen) return null;
    if (recentComments.length > 0) return null;
    return buildCommentSummary(localCounts.comments);
  }, [commentBoxOpen, recentComments, localCounts.comments]);

  const mediaAspectRatio = variant === "featured" ? "5 / 4" : "4 / 5";
  const contentPadding = variant === "featured" ? "14px 16px 12px" : "12px 14px 10px";

  const cardStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: 0,
    width: "100%",
    background: "#ffffff",
    border: "1px solid #e7ebf2",
    borderRadius: 20,
    boxShadow: "0 8px 22px rgba(15, 23, 42, 0.05)",
    overflow: "hidden",
    transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
    position: "relative",
  };

  const actorBarStyle: CSSProperties = {
    padding: "8px 14px 2px",
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#475569",
    fontSize: 11,
    fontWeight: 900,
    letterSpacing: "0.01em",
    background: "linear-gradient(180deg, rgba(248,250,252,0.88) 0%, rgba(255,255,255,0) 100%)",
  };

  const headerAvatarStyle: CSSProperties = {
    width: variant === "featured" ? 46 : 40,
    height: variant === "featured" ? 46 : 40,
    minWidth: variant === "featured" ? 46 : 40,
    borderRadius: "50%",
    background: "linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%)",
    border: "1px solid #dbe3ee",
    color: "#0f172a",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 900,
    letterSpacing: "0.08em",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 4px 12px rgba(15,23,42,0.05)",
  };

  const typePillStyle: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
    padding: "5px 9px",
    borderRadius: 999,
    fontSize: 10,
    fontWeight: 900,
    letterSpacing: "0.08em",
    border: `1px solid ${accent.pillBorder}`,
    color: accent.pillColor,
    background: accent.pillBg,
    whiteSpace: "nowrap",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8)",
  };

  const imageOuterStyle: CSSProperties = {
    padding: variant === "featured" ? "0 14px 12px" : "0 10px 10px",
    background: "#ffffff",
  };

  const imageWrapStyle: CSSProperties = {
    position: "relative",
    width: "100%",
    maxWidth: variant === "featured" ? 780 : "100%",
    margin: variant === "featured" ? "0 auto" : "0",
    aspectRatio: mediaAspectRatio,
    background: "linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)",
    overflow: "hidden",
    borderRadius: 14,
    border: "1px solid #eef2f7",
    boxShadow: "0 6px 18px rgba(15,23,42,0.05)",
  };

  const imageFallbackStyle: CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
    gap: 8,
    color: "#64748b",
    background:
      "radial-gradient(circle at top left, rgba(255,255,255,0.95) 0%, rgba(241,245,249,0.98) 42%, rgba(226,232,240,0.96) 100%)",
  };

  const imageStyle: CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: variant === "featured" ? "contain" : "cover",
    objectPosition: "center center",
    transition: "transform 260ms ease",
    display: "block",
  };

  const statsBarStyle: CSSProperties = {
    padding: "7px 14px 5px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
    color: "#64748b",
    fontSize: 11,
    fontWeight: 800,
    borderBottom: "1px solid #eef2f7",
    background: "#ffffff",
  };

  const actionBarStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 2,
    padding: "4px 8px 6px",
    background: "#ffffff",
  };

  const clickableBlockStyle: CSSProperties = {
    cursor: onClick ? "pointer" : "default",
  };

  const clickableImageStyle: CSSProperties = {
    cursor: onClick ? "pointer" : "default",
    display: "block",
  };

  const badgeStyle = socialBadge ? getBadgeStyle(socialBadge) : null;

  function handleOpen() {
    if (!onClick) return;
    onClick();
  }

  function handleOpenWithKeyboard(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  }

  async function handleLike(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    if (busyLike) return;

    const token = getAnyToken();
    if (!token) return;

    setBusyLike(true);

    try {
      const response = await fetch(buildApiUrl("/feed/like"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          target_type: sourceType,
          target_id: sourceId,
        }),
      });

      const data = await safeReadJson(response);

      if (!response.ok || !data?.ok) {
        throw new Error(
          String(data?.error || "").trim() ||
            String(data?.detail || "").trim() ||
            `Falha ao curtir (HTTP ${response.status}).`
        );
      }

      const nextLiked = !!data.liked;
      const nextLikes = Number(data?.counts?.likes ?? localCounts.likes);

      setLocalLiked(nextLiked);
      setLocalCounts((prev) => ({
        ...prev,
        likes: nextLikes,
      }));

      if (onRefresh) await onRefresh();
    } catch (err) {
      console.error("[HdudFeedCard.like]", err);
    } finally {
      setBusyLike(false);
    }
  }

  async function handleShare(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    if (busyShare) return;

    const token = getAnyToken();
    if (!token) return;

    setBusyShare(true);

    try {
      const response = await fetch(buildApiUrl("/feed/share"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          target_type: sourceType,
          target_id: sourceId,
        }),
      });

      const data = await safeReadJson(response);

      if (!response.ok || !data?.ok) {
        throw new Error(
          String(data?.error || "").trim() ||
            String(data?.detail || "").trim() ||
            `Falha ao compartilhar (HTTP ${response.status}).`
        );
      }

      const nextShares = Number(data?.counts?.shares ?? localCounts.shares);

      setLocalCounts((prev) => ({
        ...prev,
        shares: nextShares,
      }));

      if (onRefresh) await onRefresh();
    } catch (err) {
      console.error("[HdudFeedCard.share]", err);
    } finally {
      setBusyShare(false);
    }
  }

  async function handleSubmitComment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();

    const token = getAnyToken();
    if (!token || busyComment) return;

    const text = String(commentText || "").trim();
    if (!text) return;

    setBusyComment(true);
    setCommentError(null);

    try {
      const response = await fetch(buildApiUrl("/feed/comment"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          target_type: sourceType,
          target_id: sourceId,
          content: text,
        }),
      });

      if (!response.ok) {
        const message = await readApiErrorMessage(response, "Falha ao comentar");
        throw new Error(message);
      }

      const data = await safeReadJson(response);

      if (!data?.ok) {
        throw new Error(
          String(data?.error || "").trim() ||
            String(data?.detail || "").trim() ||
            "Falha ao comentar."
        );
      }

      setCommentText("");
      setCommentError(null);
      setCommentBoxOpen(true);
      setComments(
        Array.isArray(data?.comments_preview)
          ? normalizeCommentsPreview(data.comments_preview)
          : comments
      );
      setLocalCounts((prev) => ({
        ...prev,
        comments: Number(data?.counts?.comments ?? prev.comments),
      }));

      if (onRefresh) await onRefresh();
    } catch (err: any) {
      console.error("[HdudFeedCard.comment]", err);
      setCommentError(err?.message || "Não foi possível publicar o comentário.");
    } finally {
      setBusyComment(false);
    }
  }

  return (
    <article
      style={cardStyle}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "0 16px 34px rgba(15, 23, 42, 0.08)";
        e.currentTarget.style.borderColor = "#dbe3ee";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 8px 22px rgba(15, 23, 42, 0.05)";
        e.currentTarget.style.borderColor = "#e7ebf2";
      }}
    >
      <div
        aria-hidden
        style={{
          height: 3,
          width: "100%",
          background: `linear-gradient(90deg, ${accent.accentDot} 0%, ${accent.accentSoft} 100%)`,
        }}
      />

      {actorLine ? (
        <div style={actorBarStyle}>
          <span
            aria-hidden
            style={{
              width: 7,
              height: 7,
              borderRadius: 999,
              background: accent.accentDot,
              boxShadow: `0 0 0 4px ${accent.accentSoft}`,
              flex: "0 0 auto",
            }}
          />
          <span>{actorLine}</span>
        </div>
      ) : null}

      <div
        style={{
          padding: contentPadding,
          display: "grid",
          gap: 12,
        }}
      >
        <div
          role={onClick ? "button" : undefined}
          tabIndex={onClick ? 0 : undefined}
          onClick={handleOpen}
          onKeyDown={handleOpenWithKeyboard}
          style={{
            display: "grid",
            gridTemplateColumns: "auto minmax(0, 1fr) auto",
            gap: 12,
            alignItems: "center",
            ...clickableBlockStyle,
          }}
        >
          <div style={headerAvatarStyle} aria-hidden>
            {authorInitials}
          </div>

          <div style={{ minWidth: 0, display: "grid", gap: 4 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  fontSize: variant === "featured" ? 15 : 14,
                  fontWeight: 950,
                  color: "#0f172a",
                  lineHeight: 1.15,
                }}
              >
                {resolvedAuthorName}
              </div>

              {badgeStyle && socialBadge ? (
                <span
                  style={{
                    borderRadius: 999,
                    padding: "3px 8px",
                    fontSize: 10,
                    fontWeight: 900,
                    lineHeight: 1,
                    ...badgeStyle,
                  }}
                >
                  {socialBadge}
                </span>
              ) : null}
            </div>

            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: "#64748b",
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span title={absoluteDate || undefined}>{relativeDate}</span>
              {absoluteDate ? <span aria-hidden style={{ opacity: 0.5 }}>•</span> : null}
              {absoluteDate ? <span>{absoluteDate}</span> : null}
            </div>
          </div>

          <div style={typePillStyle}>
            <span
              aria-hidden
              style={{
                width: 6,
                height: 6,
                borderRadius: 999,
                background: accent.accentDot,
              }}
            />
            {contentLabel}
          </div>
        </div>

        <div
          role={onClick ? "button" : undefined}
          tabIndex={onClick ? 0 : undefined}
          onClick={handleOpen}
          onKeyDown={handleOpenWithKeyboard}
          style={{
            display: "grid",
            gap: 10,
            ...clickableBlockStyle,
          }}
        >
          <h2
            style={{
              margin: 0,
              color: "#0f172a",
              fontSize: variant === "featured" ? 22 : 20,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              fontWeight: 980,
            }}
          >
            {title || "(sem título)"}
          </h2>

          {preview ? (
            <p
              style={{
                margin: 0,
                color: "#334155",
                fontSize: 15,
                lineHeight: 1.6,
                fontWeight: 500,
              }}
            >
              {preview}
            </p>
          ) : null}
        </div>
      </div>

      {hasImage ? (
        <div style={imageOuterStyle}>
          <div
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            onClick={handleOpen}
            onKeyDown={handleOpenWithKeyboard}
            onMouseEnter={(e) => {
              const image = e.currentTarget.querySelector("img");
              if (image) {
                (image as HTMLImageElement).style.transform =
                  variant === "featured" ? "scale(1.003)" : "scale(1.01)";
              }
            }}
            onMouseLeave={(e) => {
              const image = e.currentTarget.querySelector("img");
              if (image) {
                (image as HTMLImageElement).style.transform = "scale(1)";
              }
            }}
            style={{
              ...imageWrapStyle,
              ...clickableImageStyle,
            }}
          >
            <img
              src={normalizedImageUrl || undefined}
              alt={imageAlt || title || "Imagem da publicação"}
              onError={() => setImgError(true)}
              style={imageStyle}
              loading="lazy"
            />
          </div>
        </div>
      ) : imageUrl ? (
        <div style={imageOuterStyle}>
          <div style={imageWrapStyle}>
            <div style={imageFallbackStyle}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  border: "1px solid #dbe3ee",
                  background: "rgba(255,255,255,0.9)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 950,
                  color: "#475569",
                  boxShadow: "0 8px 18px rgba(15,23,42,0.06)",
                }}
              >
                {contentLabel === "CAPÍTULO" ? "C" : "M"}
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 850,
                  color: "#475569",
                }}
              >
                Imagem indisponível
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div style={statsBarStyle}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              width: 16,
              height: 16,
              borderRadius: 999,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#e2e8f0",
              color: "#475569",
              fontSize: 10,
              fontWeight: 900,
            }}
          >
            ♥
          </span>
          <span>{localCounts.likes} curtidas</span>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            justifyContent: "flex-end",
          }}
        >
          <span>{localCounts.comments} comentários</span>
          <span>{localCounts.shares} compartilhamentos</span>
        </div>
      </div>

      {recentComments.length > 0 ? (
        <div
          style={{
            padding: "8px 14px 2px",
            display: "grid",
            gap: 8,
            background: "#ffffff",
          }}
        >
          {recentComments.map((comment, index) => (
            <div
              key={`${comment.comment_id || index}-${comment.author_name}`}
              style={{
                border: "1px solid #eef2f7",
                background: "#f8fafc",
                borderRadius: 12,
                padding: "10px 12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                  fontSize: 12,
                  color: "#64748b",
                }}
              >
                <strong style={{ color: "#0f172a", fontWeight: 900 }}>
                  {comment.author_name || "Autor"}
                </strong>
                <span>{formatRelativePtBR(comment.created_at || null)}</span>
              </div>

              <div
                style={{
                  marginTop: 4,
                  color: "#334155",
                  fontSize: 13,
                  lineHeight: 1.5,
                  fontWeight: 500,
                }}
              >
                {clampText(comment.content || "", 140)}
              </div>
            </div>
          ))}
        </div>
      ) : hiddenCommentSummary ? (
        <div
          style={{
            padding: "8px 14px 2px",
            color: "#64748b",
            fontSize: 12,
            fontWeight: 800,
            background: "#ffffff",
          }}
        >
          {hiddenCommentSummary}
        </div>
      ) : null}

      <div style={actionBarStyle}>
        <SocialAction
          label="Curtir"
          icon="like"
          active={localLiked}
          count={localCounts.likes}
          disabled={busyLike}
          onAction={handleLike}
        />
        <SocialAction
          label="Comentar"
          icon="comment"
          active={commentBoxOpen}
          count={localCounts.comments}
          disabled={busyComment}
          onAction={(e) => {
            e.stopPropagation();
            setCommentBoxOpen((prev) => !prev);
            setCommentError(null);
          }}
        />
        <SocialAction
          label="Compartilhar"
          icon="share"
          active={false}
          count={localCounts.shares}
          disabled={busyShare}
          onAction={handleShare}
        />
      </div>

      {commentBoxOpen ? (
        <div
          style={{
            padding: "6px 12px 14px",
            background: "#ffffff",
          }}
        >
          <form
            onSubmit={handleSubmitComment}
            style={{
              display: "grid",
              gap: 8,
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              padding: 10,
              background: "#f8fafc",
            }}
          >
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.currentTarget.value)}
              placeholder="Escreva um comentário…"
              rows={3}
              maxLength={600}
              style={{
                width: "100%",
                resize: "vertical",
                border: "1px solid #dbe3ee",
                borderRadius: 12,
                padding: "10px 12px",
                background: "#ffffff",
                color: "#0f172a",
                fontSize: 14,
                lineHeight: 1.5,
                outline: "none",
                boxSizing: "border-box",
              }}
            />

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  color: commentError ? "#b91c1c" : "#64748b",
                  fontWeight: 800,
                }}
              >
                {commentError || `${commentText.trim().length}/600`}
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCommentBoxOpen(false);
                    setCommentError(null);
                  }}
                  style={{
                    appearance: "none",
                    border: "1px solid #dbe3ee",
                    background: "#ffffff",
                    color: "#334155",
                    borderRadius: 12,
                    padding: "9px 12px",
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>

                <button
                  type="submit"
                  disabled={busyComment || !commentText.trim()}
                  style={{
                    appearance: "none",
                    border: "1px solid #bfdbfe",
                    background: busyComment || !commentText.trim() ? "#dbeafe" : "#1d4ed8",
                    color: busyComment || !commentText.trim() ? "#1d4ed8" : "#ffffff",
                    borderRadius: 12,
                    padding: "9px 12px",
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: busyComment || !commentText.trim() ? "default" : "pointer",
                    opacity: busyComment || !commentText.trim() ? 0.75 : 1,
                  }}
                >
                  {busyComment ? "Enviando…" : "Publicar comentário"}
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}

      <div
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={handleOpen}
        onKeyDown={handleOpenWithKeyboard}
        style={{
          padding: "10px 14px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          color: "#64748b",
          fontSize: 12,
          fontWeight: 800,
          background: "#ffffff",
          ...clickableBlockStyle,
        }}
      >
        <div
          style={{
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {postFooterLabel}
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: "#94a3b8",
          }}
        >
          <span
            aria-hidden
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: accent.accentDot,
              opacity: 0.8,
            }}
          />
          <span>{contentLabel}</span>
        </div>
      </div>
    </article>
  );
}