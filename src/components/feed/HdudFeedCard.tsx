// C:\HDUD_DATA\hdud-web-app\src\components\feed\HdudFeedCard.tsx

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import InteractionsModal from "./InteractionsModal";
import { useAuth } from "../../context/AuthContext";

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

type InteractionTab = "likes" | "comments" | "shares";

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
  onOpenLikes?: () => void;
  onOpenComments?: () => void;
  onOpenShares?: () => void;
};

function sanitizeApiBase(value?: string | null): string {
  const raw = String(value || "").trim();
  if (!raw) return "/api";
  if (/^https?:\/\//i.test(raw)) return raw.replace(/\/+$/, "");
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
  return cleaned.find(isYouBadge) || cleaned.find(isConnectionBadge) || cleaned.find(isNetworkBadge) || "";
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
      background:
        "linear-gradient(180deg, color-mix(in srgb, var(--hdud-success-bg) 88%, #ffffff), color-mix(in srgb, var(--hdud-success-bg) 72%, #ffffff))",
      border: "1px solid var(--hdud-success-border)",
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
      background:
        "linear-gradient(180deg, color-mix(in srgb, var(--hdud-warn-bg) 76%, #ffffff), color-mix(in srgb, var(--hdud-warn-bg) 56%, #ffffff))",
      border: "1px solid var(--hdud-warn-border)",
      color: "#9a3412",
    };
  }

  return {
    background: "var(--hdud-surface-2)",
    border: "1px solid var(--hdud-border)",
    color: "var(--hdud-text)",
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
  if (count === 1) return "1 eco narrativo nesta publicação";
  return `${count} ecos narrativos nesta publicação`;
}

function buildNarrativePulseLabel(counts: Required<Counts>) {
  const total = Number(counts.likes || 0) + Number(counts.comments || 0) + Number(counts.shares || 0);
  if (total <= 0) return "Ainda sem ecos sociais";
  if (total === 1) return "1 eco real no ecossistema";
  return `${formatCompactCount(total)} ecos reais no ecossistema`;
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
  topLine: string;
} {
  if (contentLabel === "CAPÍTULO") {
    return {
      pillBg: "linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)",
      pillColor: "#1d4ed8",
      pillBorder: "#bfdbfe",
      accentDot: "#3b82f6",
      accentSoft: "rgba(59,130,246,0.12)",
      topLine: "linear-gradient(90deg, #3b82f6 0%, rgba(59,130,246,0.10) 100%)",
    };
  }

  return {
    pillBg:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 92%, #ffffff), color-mix(in srgb, var(--hdud-surface) 96%, #ffffff))",
    pillColor: "var(--hdud-text)",
    pillBorder: "var(--hdud-border)",
    accentDot: "color-mix(in srgb, var(--hdud-accent-border) 82%, #64748b)",
    accentSoft: "color-mix(in srgb, var(--hdud-accent-bg) 62%, transparent)",
    topLine:
      "linear-gradient(90deg, color-mix(in srgb, var(--hdud-accent-border) 90%, #64748b) 0%, color-mix(in srgb, var(--hdud-accent-bg) 44%, transparent) 100%)",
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
  if (!contentType.toLowerCase().includes("application/json")) return null;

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
        border: active
          ? "1px solid color-mix(in srgb, var(--hdud-accent-border) 80%, transparent)"
          : "1px solid transparent",
        background: active
          ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 84%, #ffffff), color-mix(in srgb, var(--hdud-surface) 94%, #ffffff))"
          : "transparent",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 44,
        width: "100%",
        padding: "8px 10px",
        borderRadius: 15,
        color: active ? "var(--hdud-text)" : "color-mix(in srgb, var(--hdud-text) 72%, transparent)",
        fontSize: 13,
        fontWeight: 900,
        cursor: disabled ? "default" : "pointer",
        transition:
          "background 160ms ease, color 160ms ease, border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease",
        opacity: disabled ? 0.7 : 1,
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        e.currentTarget.style.background = active
          ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 96%, #ffffff), color-mix(in srgb, var(--hdud-surface) 96%, #ffffff))"
          : "color-mix(in srgb, var(--hdud-hover) 72%, transparent)";
        e.currentTarget.style.color = "var(--hdud-text)";
        e.currentTarget.style.borderColor = "color-mix(in srgb, var(--hdud-border) 86%, transparent)";
        e.currentTarget.style.transform = "translateY(-1px)";
        e.currentTarget.style.boxShadow = "0 12px 24px color-mix(in srgb, var(--hdud-shadow-1) 16%, transparent)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = active
          ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 84%, #ffffff), color-mix(in srgb, var(--hdud-surface) 94%, #ffffff))"
          : "transparent";
        e.currentTarget.style.color = active ? "var(--hdud-text)" : "color-mix(in srgb, var(--hdud-text) 72%, transparent)";
        e.currentTarget.style.borderColor = active
          ? "color-mix(in srgb, var(--hdud-accent-border) 80%, transparent)"
          : "transparent";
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
  onOpenLikes,
  onOpenComments,
  onOpenShares,
}: Props) {
  void onOpenLikes;
  void onOpenComments;
  void onOpenShares;

  const { token } = useAuth();

  const [imgError, setImgError] = useState(false);
  const [busyLike, setBusyLike] = useState(false);
  const [busyShare, setBusyShare] = useState(false);
  const [shareBoxOpen, setShareBoxOpen] = useState(false);
  const [shareComment, setShareComment] = useState("");
  const [shareExternalUrl, setShareExternalUrl] = useState("");
  const [shareError, setShareError] = useState<string | null>(null);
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
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<InteractionTab>("likes");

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

  const normalizedImageUrl = useMemo(() => buildFeedImageUrl(imageUrl), [imageUrl]);
  const hasImage = !!normalizedImageUrl && !imgError;

  const normalizedBadges = useMemo(() => {
    const base = badges?.length ? badges : buildSocialBadges({ isOwner, isFromNetwork, isConnection });
    return dedupeBadges(base);
  }, [badges, isOwner, isFromNetwork, isConnection]);

  const socialBadge = useMemo(() => pickPrimaryBadge(normalizedBadges), [normalizedBadges]);
  const contentLabel = useMemo(() => resolveContentLabel(normalizedBadges, sourceType), [normalizedBadges, sourceType]);

  const resolvedAuthorName = useMemo(() => {
    return resolveAuthorName({
      explicitAuthorName: authorName,
      badges: normalizedBadges,
      isOwner,
    });
  }, [authorName, normalizedBadges, isOwner]);

  const authorInitials = useMemo(() => computeInitialsFromText(resolvedAuthorName || title), [resolvedAuthorName, title]);
  const postFooterLabel = useMemo(() => resolveFooterLabel(contentLabel, footerLabel), [contentLabel, footerLabel]);

  const preview = useMemo(() => {
    const base = String(content || "").trim();
    if (base) return clampText(base, hasImage ? 220 : 260);
    return "Publicação disponível no feed.";
  }, [content, hasImage]);

  const actorLine = useMemo(() => buildActorLine(social), [social]);
  const absoluteDate = useMemo(() => formatAbsolutePtBR(createdAt), [createdAt]);
  const relativeDate = useMemo(() => formatRelativePtBR(createdAt), [createdAt]);
  const accent = useMemo(() => resolveSurfaceAccent(contentLabel), [contentLabel]);
  const recentComments = useMemo(() => normalizeCommentsPreview(comments).slice(0, 2), [comments]);
  const narrativePulseLabel = useMemo(() => buildNarrativePulseLabel(localCounts), [localCounts]);

  const hiddenCommentSummary = useMemo(() => {
    if (commentBoxOpen) return null;
    if (recentComments.length > 0) return null;
    return buildCommentSummary(localCounts.comments);
  }, [commentBoxOpen, recentComments, localCounts.comments]);

  const contentPadding = variant === "featured" ? "18px 18px 16px" : "16px 16px 14px";

  const cardStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: 0,
    width: "100%",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 99%, #ffffff), color-mix(in srgb, var(--hdud-surface-2) 97%, #ffffff))",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
    borderRadius: 30,
    boxShadow:
      "var(--hdud-depth-publication, 0 26px 76px color-mix(in srgb, var(--hdud-shadow-2) 15%, transparent)), inset 0 1px 0 rgba(255,255,255,0.38)",
    overflow: "hidden",
    transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease, background 180ms ease",
    position: "relative",
    backdropFilter: "blur(14px)",
  };

  const actorBarStyle: CSSProperties = {
    padding: "9px 15px 2px",
    display: "flex",
    alignItems: "center",
    gap: 9,
    color: "color-mix(in srgb, var(--hdud-text) 72%, transparent)",
    fontSize: 11,
    fontWeight: 900,
    letterSpacing: "0.01em",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 92%, transparent) 0%, transparent 100%)",
  };

  const headerAvatarStyle: CSSProperties = {
    width: variant === "featured" ? 48 : 42,
    height: variant === "featured" ? 48 : 42,
    minWidth: variant === "featured" ? 48 : 42,
    borderRadius: "50%",
    background:
      "radial-gradient(circle at 35% 22%, color-mix(in srgb, var(--hdud-accent-bg) 72%, #ffffff), transparent 68%), linear-gradient(180deg, var(--hdud-surface) 0%, var(--hdud-surface-2) 100%)",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
    color: "var(--hdud-text)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 950,
    letterSpacing: "0.08em",
    boxShadow:
      "inset 0 1px 0 rgba(255,255,255,0.82), 0 8px 18px color-mix(in srgb, var(--hdud-shadow-1) 12%, transparent)",
  };

  const typePillStyle: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 10,
    fontWeight: 950,
    letterSpacing: "0.08em",
    border: `1px solid ${accent.pillBorder}`,
    color: accent.pillColor,
    background: accent.pillBg,
    whiteSpace: "nowrap",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8)",
  };

  const imageOuterStyle: CSSProperties = {
    margin: "16px 0 0",
    width: "100%",
    overflow: "hidden",
    boxSizing: "border-box",
    lineHeight: 0,
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 92%, #ffffff) 0%, color-mix(in srgb, var(--hdud-surface) 98%, #ffffff) 100%)",
    borderTop: "1px solid color-mix(in srgb, var(--hdud-border) 42%, transparent)",
    borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 48%, transparent)",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -1px 0 rgba(255,255,255,0.18)",
  };

  const imageWrapStyle: CSSProperties = {
    position: "relative",
    width: "100%",
    height: variant === "featured" ? 500 : 390,
    maxHeight: "54vh",
    margin: "0 auto",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 90%, #eef2f7) 0%, color-mix(in srgb, var(--hdud-surface) 92%, #ffffff) 100%)",
    borderRadius: 0,
    boxSizing: "border-box",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4)",
  };

  const imageStyle: CSSProperties = {
    display: "block",
    width: "100%",
    height: "100%",
    objectFit: "contain",
    objectPosition: "center center",
    borderRadius: 0,
    verticalAlign: "middle",
    transition: "transform 180ms ease",
  };

  const statsBarStyle: CSSProperties = {
    padding: "9px 16px 7px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
    color: "color-mix(in srgb, var(--hdud-text) 62%, transparent)",
    fontSize: 11,
    fontWeight: 850,
    borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 42%, transparent)",
    background: "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 98%, #ffffff), color-mix(in srgb, var(--hdud-surface-2) 86%, #ffffff))",
  };

  const actionBarStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 8,
    padding: "9px 12px 13px",
    background: "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 98%, #ffffff), color-mix(in srgb, var(--hdud-surface-2) 88%, #ffffff))",
  };

  const clickableBlockStyle: CSSProperties = {
    cursor: onClick ? "pointer" : "default",
  };

  const clickableImageStyle: CSSProperties = {
    cursor: onClick ? "pointer" : "default",
    display: "block",
  };

  const badgeStyle = socialBadge ? getBadgeStyle(socialBadge) : null;

  function openInteractionsModal(tab: InteractionTab) {
    setModalTab(tab);
    setModalOpen(true);
  }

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

      setLocalLiked(!!data.liked);
      setLocalCounts((prev) => ({
        ...prev,
        likes: Number(data?.counts?.likes ?? prev.likes),
      }));

      if (onRefresh) await onRefresh();
      window.dispatchEvent(new Event("hdud:feed-refresh"));
    } catch (err) {
      console.error("[HdudFeedCard.like]", err);
    } finally {
      setBusyLike(false);
    }
  }

  async function handleSubmitShare(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();

    if (busyShare) return;
    if (!token) return;

    const comment = String(shareComment || "").trim();
    const externalUrl = String(shareExternalUrl || "").trim();
    const shareType = externalUrl ? "EXTERNAL" : "INTERNAL";

    if (comment.length > 800) {
      setShareError("Comentário do compartilhamento excede 800 caracteres.");
      return;
    }

    if (externalUrl && !/^https?:\/\//i.test(externalUrl)) {
      setShareError("Informe uma URL começando com http:// ou https://.");
      return;
    }

    setBusyShare(true);
    setShareError(null);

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
          share_type: shareType,
          comment: comment || null,
          external_url: externalUrl || null,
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

      setLocalCounts((prev) => ({
        ...prev,
        shares: Number(data?.counts?.shares ?? prev.shares),
      }));

      setShareComment("");
      setShareExternalUrl("");
      setShareError(null);
      setShareBoxOpen(false);

      if (onRefresh) await onRefresh();
      window.dispatchEvent(new Event("hdud:feed-refresh"));
    } catch (err: any) {
      console.error("[HdudFeedCard.share]", err);
      setShareError(err?.message || "Não foi possível compartilhar agora.");
    } finally {
      setBusyShare(false);
    }
  }

  async function handleSubmitComment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();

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
      window.dispatchEvent(new Event("hdud:feed-refresh"));
    } catch (err: any) {
      console.error("[HdudFeedCard.comment]", err);
      setCommentError(err?.message || "Não foi possível publicar o comentário.");
    } finally {
      setBusyComment(false);
    }
  }
  return (
    <article
      className="hdud-feed-card-viva"
      data-hdud-feed-card="true"
      aria-label={`${contentLabel}: ${title || "Publicação HDUD"}`}
      style={cardStyle}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow =
          "var(--hdud-depth-publication-hover, 0 34px 86px color-mix(in srgb, var(--hdud-shadow-2) 22%, transparent)), inset 0 1px 0 rgba(255,255,255,0.44)";
        e.currentTarget.style.borderColor = "color-mix(in srgb, var(--hdud-accent-border) 36%, var(--hdud-border))";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow =
          "var(--hdud-depth-publication, 0 26px 76px color-mix(in srgb, var(--hdud-shadow-2) 15%, transparent)), inset 0 1px 0 rgba(255,255,255,0.38)";
        e.currentTarget.style.borderColor = "color-mix(in srgb, var(--hdud-border) 78%, transparent)";
      }}
    >
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: "0 0 auto 0",
          height: 3,
          width: "100%",
          background: accent.topLine,
          zIndex: 2,
        }}
      />

      <div
        aria-hidden
        style={{
          position: "absolute",
          top: -120,
          right: -120,
          width: 260,
          height: 260,
          borderRadius: 999,
          background: "radial-gradient(circle, color-mix(in srgb, var(--hdud-accent-bg) 32%, transparent) 0%, transparent 68%)",
          pointerEvents: "none",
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

      <div style={{ padding: contentPadding, display: "grid", gap: 12 }}>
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
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", minWidth: 0 }}>
              <div
                style={{
                  fontSize: variant === "featured" ? 15 : 14,
                  fontWeight: 950,
                  color: "var(--hdud-text)",
                  lineHeight: 1.15,
                  letterSpacing: "-0.035em",
                }}
              >
                {resolvedAuthorName}
              </div>

              {badgeStyle && socialBadge ? (
                <span
                  style={{
                    borderRadius: 999,
                    padding: "4px 8px",
                    fontSize: 10,
                    fontWeight: 950,
                    lineHeight: 1,
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)",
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
                color: "var(--hdud-muted)",
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span title={absoluteDate || undefined}>Publicado {relativeDate}</span>
              <span aria-hidden style={{ opacity: 0.42 }}>•</span>
              <span>{narrativePulseLabel}</span>
            </div>
          </div>

          <div style={typePillStyle}>
            <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: accent.accentDot }} />
            {contentLabel}
          </div>
        </div>

        <div
          role={onClick ? "button" : undefined}
          tabIndex={onClick ? 0 : undefined}
          onClick={handleOpen}
          onKeyDown={handleOpenWithKeyboard}
          style={{ display: "grid", gap: 10, ...clickableBlockStyle }}
        >
          <h2
            style={{
              margin: 0,
              color: "var(--hdud-text)",
              fontSize: variant === "featured" ? 22 : 20,
              lineHeight: 1.08,
              letterSpacing: "-0.05em",
              maxWidth: "92%",
              fontWeight: 980,
            }}
          >
            {title || (contentLabel === "CAPÍTULO" ? "Capítulo publicado" : "Memória publicada")}
          </h2>

          {preview ? (
            <p
              style={{
                margin: 0,
                color: "color-mix(in srgb, var(--hdud-text) 78%, transparent)",
                fontSize: 15,
                lineHeight: 1.62,
                fontWeight: 650,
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
              if (image) (image as HTMLImageElement).style.transform = "scale(1.008)";
            }}
            onMouseLeave={(e) => {
              const image = e.currentTarget.querySelector("img");
              if (image) (image as HTMLImageElement).style.transform = "scale(1)";
            }}
            className="hdud-feed-image-wrapper"
            style={{ ...imageWrapStyle, ...clickableImageStyle }}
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
      ) : null}

      <div style={statsBarStyle}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openInteractionsModal("likes");
          }}
          style={{
            appearance: "none",
            border: "none",
            background: "transparent",
            padding: 0,
            margin: 0,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
            flexWrap: "wrap",
            color: "var(--hdud-muted)",
            fontSize: 11,
            fontWeight: 850,
            cursor: "pointer",
          }}
          title="Ver curtidas"
        >
          <span
            style={{
              width: 17,
              height: 17,
              borderRadius: 999,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 82%, #ffffff), color-mix(in srgb, var(--hdud-surface-2) 90%, #ffffff))",
              color: "var(--hdud-text)",
              fontSize: 10,
              fontWeight: 950,
              border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
            }}
          >
            ♥
          </span>
          <span>{localCounts.likes} curtidas</span>
        </button>

        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openInteractionsModal("comments");
            }}
            style={{
              appearance: "none",
              border: "none",
              background: "transparent",
              padding: 0,
              margin: 0,
              color: "var(--hdud-muted)",
              fontSize: 11,
              fontWeight: 850,
              cursor: "pointer",
            }}
            title="Ver comentários"
          >
            {localCounts.comments} comentários
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openInteractionsModal("shares");
            }}
            style={{
              appearance: "none",
              border: "none",
              background: "transparent",
              padding: 0,
              margin: 0,
              color: "var(--hdud-muted)",
              fontSize: 11,
              fontWeight: 850,
              cursor: "pointer",
            }}
            title="Ver compartilhamentos"
          >
            {localCounts.shares} compartilhamentos
          </button>
        </div>
      </div>

      {recentComments.length > 0 ? (
        <div
          style={{
            padding: "8px 15px 2px",
            display: "grid",
            gap: 8,
            background: "color-mix(in srgb, var(--hdud-surface) 98%, #ffffff)",
          }}
        >
          {recentComments.map((comment, index) => (
            <div
              key={`${comment.comment_id || index}-${comment.author_name}`}
              style={{
                border: "1px solid color-mix(in srgb, var(--hdud-border) 64%, transparent)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 96%, #ffffff), color-mix(in srgb, var(--hdud-surface) 98%, #ffffff))",
                borderRadius: 14,
                padding: "10px 12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 12, color: "var(--hdud-muted)" }}>
                <strong style={{ color: "var(--hdud-text)", fontWeight: 950 }}>{comment.author_name || "Autor"}</strong>
                <span>{formatRelativePtBR(comment.created_at || null)}</span>
              </div>

              <div
                style={{
                  marginTop: 4,
                  color: "color-mix(in srgb, var(--hdud-text) 78%, transparent)",
                  fontSize: 13,
                  lineHeight: 1.5,
                  fontWeight: 650,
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
            padding: "8px 15px 2px",
            color: "var(--hdud-muted)",
            fontSize: 12,
            fontWeight: 850,
            background: "color-mix(in srgb, var(--hdud-surface) 98%, #ffffff)",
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
          onAction={(e) => {
            e.stopPropagation();
            void handleLike(e);
          }}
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
          active={shareBoxOpen}
          count={localCounts.shares}
          disabled={busyShare}
          onAction={(e) => {
            e.stopPropagation();
            setShareBoxOpen((prev) => !prev);
            setShareError(null);
          }}
        />
      </div>

      {shareBoxOpen ? (
        <div style={{ padding: "6px 12px 14px", background: "color-mix(in srgb, var(--hdud-surface) 98%, #ffffff)" }}>
          <form
            onSubmit={handleSubmitShare}
            style={{
              display: "grid",
              gap: 10,
              border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
              borderRadius: 18,
              padding: 12,
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 96%, #ffffff), color-mix(in srgb, var(--hdud-surface) 98%, #ffffff))",
              boxShadow: "0 10px 24px color-mix(in srgb, var(--hdud-shadow-1) 10%, transparent)",
            }}
          >
            <div style={{ display: "grid", gap: 3 }}>
              <strong style={{ color: "var(--hdud-text)", fontSize: 13, fontWeight: 950 }}>Compartilhar publicação</strong>
              <span style={{ color: "var(--hdud-muted)", fontSize: 12, fontWeight: 750 }}>
                Adicione um comentário ou informe uma URL externa, se desejar.
              </span>
            </div>

            <textarea
              value={shareComment}
              onChange={(e) => setShareComment(e.currentTarget.value)}
              placeholder="Escreva uma nota para acompanhar o compartilhamento…"
              rows={3}
              maxLength={800}
              style={{
                width: "100%",
                resize: "vertical",
                border: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
                borderRadius: 13,
                padding: "10px 12px",
                background: "var(--hdud-surface)",
                color: "var(--hdud-text)",
                fontSize: 14,
                lineHeight: 1.5,
                outline: "none",
                boxSizing: "border-box",
              }}
            />

            <input
              value={shareExternalUrl}
              onChange={(e) => setShareExternalUrl(e.currentTarget.value)}
              placeholder="Link externo opcional: https://..."
              maxLength={500}
              style={{
                width: "100%",
                border: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
                borderRadius: 13,
                padding: "10px 12px",
                background: "var(--hdud-surface)",
                color: "var(--hdud-text)",
                fontSize: 14,
                outline: "none",
                boxSizing: "border-box",
              }}
            />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 12, color: shareError ? "#b91c1c" : "var(--hdud-muted)", fontWeight: 850 }}>
                {shareError || `${shareComment.trim().length}/800`}
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShareBoxOpen(false);
                    setShareError(null);
                  }}
                  style={{
                    appearance: "none",
                    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
                    background: "var(--hdud-surface)",
                    color: "var(--hdud-text)",
                    borderRadius: 13,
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
                  disabled={busyShare}
                  style={{
                    appearance: "none",
                    border: "1px solid color-mix(in srgb, var(--hdud-accent-border) 92%, transparent)",
                    background: busyShare
                      ? "color-mix(in srgb, var(--hdud-accent-bg) 72%, #ffffff)"
                      : "var(--hdud-primary-bg)",
                    color: busyShare ? "var(--hdud-text)" : "var(--hdud-primary-text)",
                    borderRadius: 13,
                    padding: "9px 12px",
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: busyShare ? "default" : "pointer",
                    opacity: busyShare ? 0.75 : 1,
                  }}
                >
                  {busyShare ? "Compartilhando…" : "Compartilhar"}
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}

      {commentBoxOpen ? (
        <div style={{ padding: "6px 12px 14px", background: "color-mix(in srgb, var(--hdud-surface) 98%, #ffffff)" }}>
          <form
            onSubmit={handleSubmitComment}
            style={{
              display: "grid",
              gap: 8,
              border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
              borderRadius: 16,
              padding: 10,
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 96%, #ffffff), color-mix(in srgb, var(--hdud-surface) 98%, #ffffff))",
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
                border: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
                borderRadius: 13,
                padding: "10px 12px",
                background: "var(--hdud-surface)",
                color: "var(--hdud-text)",
                fontSize: 14,
                lineHeight: 1.5,
                outline: "none",
                boxSizing: "border-box",
              }}
            />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 12, color: commentError ? "#b91c1c" : "var(--hdud-muted)", fontWeight: 850 }}>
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
                    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
                    background: "var(--hdud-surface)",
                    color: "var(--hdud-text)",
                    borderRadius: 13,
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
                    border: "1px solid color-mix(in srgb, var(--hdud-accent-border) 92%, transparent)",
                    background:
                      busyComment || !commentText.trim()
                        ? "color-mix(in srgb, var(--hdud-accent-bg) 72%, #ffffff)"
                        : "var(--hdud-primary-bg)",
                    color: busyComment || !commentText.trim() ? "var(--hdud-text)" : "var(--hdud-primary-text)",
                    borderRadius: 13,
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
          padding: "10px 15px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          color: "var(--hdud-muted)",
          fontSize: 12,
          fontWeight: 850,
          background: "color-mix(in srgb, var(--hdud-surface) 98%, #ffffff)",
          ...clickableBlockStyle,
        }}
      >
        <div style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {postFooterLabel}
        </div>

        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "color-mix(in srgb, var(--hdud-muted) 72%, transparent)" }}>
          <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: accent.accentDot, opacity: 0.8 }} />
          <span>{contentLabel}</span>
        </div>
      </div>

      <InteractionsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        targetType={sourceType}
        targetId={sourceId}
        initialTab={modalTab}
      />
    </article>
  );
}