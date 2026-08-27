// C:\HDUD_DATA\hdud-web-app\src\components\feed\HdudFeedCard.tsx

import React, { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
  sourceType: "MEMORY" | "CHAPTER" | "BOOK";
  sourceId: number;
  title?: string | null;
  content?: string;
  createdAt?: string;
  imageUrl?: string | null;
  badges?: string[];
  imageAlt?: string;
  footerLabel?: string;
  authorId?: number | null;
  authorName?: string | null;
  onAuthorClick?: () => void;
  onClick?: () => void;
  variant?: "featured" | "compact";
  isOwner?: boolean;
  isFromNetwork?: boolean;
  isConnection?: boolean;
  social?: SocialMeta | null;
  counts?: Counts;
  likedByMe?: boolean;
  commentsPreview?: FeedComment[];
  initialChapterDetail?: { body?: string | null; memories?: ChapterFeedMemory[] | null } | null;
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
  const cleanPath = `/${String(path || "").replace(/^\/+/, "")}`;
  return `${apiBase()}${cleanPath}`;
}

function normalizeBadge(value: string) {
  return String(value || "").trim();
}

function dedupeBadges(input: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of input || []) {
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
  if (sourceType === "BOOK") return "LIVRO";
  if (sourceType === "CHAPTER") return "CAPÍTULO";
  return "MEMÓRIA";
}

function getBadgeStyle(badge: string): CSSProperties {
  if (isYouBadge(badge)) {
    return {
      background: "linear-gradient(180deg, var(--hdud-tone-accent-soft) 0%, var(--hdud-tone-accent-soft-2) 100%)",
      border: "1px solid var(--hdud-tone-accent-border)",
      color: "var(--hdud-tone-accent-text)",
    };
  }

  if (isConnectionBadge(badge)) {
    return {
      background: "linear-gradient(180deg, var(--hdud-tone-accent-soft) 0%, var(--hdud-tone-accent-soft-2) 100%)",
      border: "1px solid var(--hdud-tone-accent-border)",
      color: "var(--hdud-tone-accent-text)",
    };
  }

  if (isNetworkBadge(badge)) {
    return {
      background: "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 92%, var(--hdud-tone-accent-soft)) 0%, var(--hdud-tone-accent-soft-2) 100%)",
      border: "1px solid var(--hdud-tone-accent-border)",
      color: "var(--hdud-tone-accent-text)",
    };
  }

  return {
    background: "var(--hdud-surface-2)",
    border: "1px solid var(--hdud-border)",
    color: "var(--hdud-text)",
  };
}

function normalizeText(value?: string | null) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function clampText(value: string, max = 180) {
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
  if (total <= 0) return "Ainda sem ecos";
  if (total === 1) return "1 eco real";
  return `${formatCompactCount(total)} ecos reais`;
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
  if (contentLabel === "CAPÍTULO") return "Capítulo publicado no livro vivo";
  if (contentLabel === "LIVRO") return "Livro publicado no ecossistema narrativo";
  return "Memória publicada como página viva";
}

function buildActorLine(social?: SocialMeta | null) {
  const actorName = String(social?.actor_name || "").trim();
  const eventType = String(social?.event_type || "").trim().toUpperCase();

  if (!actorName || !eventType) return null;
  if (eventType === "LIKE") return `${actorName} sentiu esta página viva`;
  if (eventType === "COMMENT") return `${actorName} deixou um eco nesta página viva`;
  if (eventType === "SHARE") return `${actorName} compartilhou esta página viva`;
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
  pageGlow: string;
} {
  if (contentLabel === "CAPÍTULO") {
    return {
      pillBg: "linear-gradient(180deg, var(--hdud-tone-accent-soft) 0%, var(--hdud-tone-accent-soft-2) 100%)",
      pillColor: "var(--hdud-tone-accent-text)",
      pillBorder: "var(--hdud-tone-accent-border)",
      accentDot: "var(--hdud-tone-accent)",
      accentSoft: "rgba(59,130,246,0.12)",
      topLine: "linear-gradient(90deg, var(--hdud-tone-accent) 0%, color-mix(in srgb, var(--hdud-tone-accent) 8%, transparent) 100%)",
      pageGlow: "color-mix(in srgb, var(--hdud-tone-accent) 10%, transparent)",
    };
  }

  if (contentLabel === "LIVRO") {
    return {
      pillBg: "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 92%, var(--hdud-tone-accent-soft)) 0%, var(--hdud-tone-accent-soft-2) 100%)",
      pillColor: "var(--hdud-tone-accent-text)",
      pillBorder: "var(--hdud-tone-accent-border)",
      accentDot: "var(--hdud-tone-accent)",
      accentSoft: "rgba(249,115,22,0.12)",
      topLine: "linear-gradient(90deg, var(--hdud-tone-accent) 0%, color-mix(in srgb, var(--hdud-tone-accent) 8%, transparent) 100%)",
      pageGlow: "rgba(249,115,22,0.10)",
    };
  }

  return {
    pillBg: "linear-gradient(180deg, var(--hdud-tone-accent-soft) 0%, var(--hdud-tone-accent-soft-2) 100%)",
    pillColor: "var(--hdud-tone-accent-text)",
    pillBorder: "var(--hdud-tone-accent-border)",
    accentDot: "var(--hdud-tone-accent)",
    accentSoft: "color-mix(in srgb, var(--hdud-tone-accent) 12%, transparent)",
    topLine: "linear-gradient(90deg, var(--hdud-tone-accent) 0%, color-mix(in srgb, var(--hdud-tone-accent) 8%, transparent) 100%)",
    pageGlow: "color-mix(in srgb, var(--hdud-tone-accent) 9%, transparent)",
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

function buildFeedImageUrl(url?: string | null): string | null {
  if (!url) return null;

  const clean = String(url).trim();
  if (!clean) return null;

  const withoutVariant = stripVariantParam(clean);

  if (withoutVariant.includes("/cdn/memories/")) {
    return `${withoutVariant}${withoutVariant.includes("?") ? "&" : "?"}variant=original`;
  }

  if (/\/cdn\/memory-media\/\d+\/memory_\d+\/media_\d+\/(original|feed|thumb)$/i.test(withoutVariant)) {
    return withoutVariant.replace(/\/(original|feed|thumb)$/i, "/original");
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

function pickFullMemoryContentPayload(data: any): string {
  const candidates = [
    data?.content,
    data?.memory?.content,
    data?.memory_content,
    data?.narrative_content,
    data?.refined_content,
    data?.body,
    data?.text,
    data?.item?.content,
    data?.item?.memory?.content,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeText(candidate);
    if (normalized) return normalized;
  }

  return "";
}

function looksTruncated(value?: string | null): boolean {
  const raw = String(value || "").trim();
  if (!raw) return false;
  return /…$|\.\.\.$/.test(raw) || raw.length <= 360;
}


type FeedLayoutMode =
  | "memory_short"
  | "memory_medium"
  | "memory_long"
  | "memory_collage"
  | "chapter_visual"
  | "text_only";

function compactPlainTextLength(value?: string | null) {
  return String(value || "").replace(/\s+/g, " ").trim().length;
}

function looksLikeCollage({
  title,
  text,
  imageUrl,
  badges,
}: {
  title?: string | null;
  text?: string | null;
  imageUrl?: string | null;
  badges?: string[];
}) {
  const haystack = [title, text, imageUrl, ...(badges || [])]
    .map((part) => String(part || "").toLowerCase())
    .join(" ");

  return /collage|colagem|grid|mosaic|mosaico|clean_canvas|canvas/.test(haystack);
}

function resolveFeedLayoutMode({
  hasImage,
  isChapterLike,
  text,
  title,
  imageUrl,
  badges,
}: {
  hasImage: boolean;
  isChapterLike: boolean;
  text?: string | null;
  title?: string | null;
  imageUrl?: string | null;
  badges?: string[];
}): FeedLayoutMode {
  if (!hasImage) return isChapterLike ? "chapter_visual" : "text_only";

  if (looksLikeCollage({ title, text, imageUrl, badges })) return "memory_collage";

  const length = compactPlainTextLength(text);
  if (length <= 390) return "memory_short";
  if (length <= 900) return "memory_medium";
  return "memory_long";
}

function isSplitLayout(_mode?: FeedLayoutMode) {
  return false;
}

function isFloatLayout(mode: FeedLayoutMode) {
  return (
    mode === "memory_short" ||
    mode === "memory_medium" ||
    mode === "memory_long" ||
    mode === "memory_collage"
  );
}

function isStackedImageLayout(mode?: FeedLayoutMode) {
  // Identidade HDUD: imagem + texto lateral continua sendo o padrão.
  // Somente memórias realmente curtas usam o fallback editorial vertical,
  // evitando uma grande área branca ao lado de fotografias altas.
  return mode === "memory_short";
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
        border: active ? "1px solid color-mix(in srgb, var(--hdud-tone-accent) 18%, transparent)" : "1px solid transparent",
        background: active ? "color-mix(in srgb, var(--hdud-tone-accent) 7%, transparent)" : "transparent",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 40,
        width: "100%",
        padding: "8px 10px",
        borderRadius: 14,
        color: active ? "var(--hdud-text)" : "color-mix(in srgb, var(--hdud-text) 66%, transparent)",
        fontSize: 13,
        fontWeight: 850,
        cursor: disabled ? "default" : "pointer",
        transition: "background 160ms ease, color 160ms ease, border-color 160ms ease, transform 160ms ease",
        opacity: disabled ? 0.7 : 1,
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        e.currentTarget.style.background = active ? "color-mix(in srgb, var(--hdud-tone-accent) 10%, transparent)" : "rgba(15, 23, 42, 0.035)";
        e.currentTarget.style.color = "var(--hdud-text)";
        e.currentTarget.style.borderColor = "color-mix(in srgb, var(--hdud-border) 88%, transparent)";
        e.currentTarget.style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = active ? "color-mix(in srgb, var(--hdud-tone-accent) 7%, transparent)" : "transparent";
        e.currentTarget.style.color = active ? "var(--hdud-text)" : "color-mix(in srgb, var(--hdud-text) 66%, transparent)";
        e.currentTarget.style.borderColor = active ? "color-mix(in srgb, var(--hdud-tone-accent) 18%, transparent)" : "transparent";
        e.currentTarget.style.transform = "translateY(0)";
      }}
      aria-label={label}
      title={label}
    >
      <ActionIcon kind={icon} filled={active} />
      <span>{label}</span>
      {count > 0 ? <span style={{ opacity: 0.72 }}>{formatCompactCount(count)}</span> : null}
    </button>
  );
}


type ChapterFeedMemory = {
  memory_id: number;
  author_id?: number | null;
  title?: string | null;
  media_id?: number | null;
  image_url?: string | null;
  feed_url?: string | null;
  photo_url?: string | null;
  sort_order?: number | null;
};

type ChapterFeedDetail = {
  body: string;
  memories: ChapterFeedMemory[];
};

function positiveInt(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function chapterBodyFromPayload(payload: any): string {
  const root = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  const version = root?.current_version || root?.currentVersion || root?.version || {};
  return String(
    root?.body ??
      root?.content ??
      root?.manuscript ??
      version?.body ??
      version?.content ??
      root?.chapter?.body ??
      root?.chapter?.content ??
      ""
  ).trim();
}

function chapterMemoriesFromPayload(payload: any): ChapterFeedMemory[] {
  const root = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  const list = Array.isArray(root)
    ? root
    : Array.isArray(root?.items)
      ? root.items
      : Array.isArray(root?.memories)
        ? root.memories
        : [];

  return list
    .map((item: any) => ({
      memory_id: Number(item?.memory_id ?? item?.id ?? 0),
      author_id: positiveInt(item?.author_id),
      title: item?.title ?? null,
      media_id: positiveInt(item?.media_id),
      image_url: item?.image_url ?? null,
      feed_url: item?.feed_url ?? null,
      photo_url: item?.photo_url ?? null,
      sort_order: Number.isFinite(Number(item?.sort_order)) ? Number(item.sort_order) : null,
    }))
    .filter((item: ChapterFeedMemory) => item.memory_id > 0)
    .sort((a: ChapterFeedMemory, b: ChapterFeedMemory) => Number(a.sort_order ?? 999999) - Number(b.sort_order ?? 999999));
}

function chapterMemoryImage(memory: ChapterFeedMemory): string | null {
  const authorId = positiveInt(memory.author_id);
  const memoryId = positiveInt(memory.memory_id);
  const mediaId = positiveInt(memory.media_id);

  if (authorId && memoryId && mediaId) {
    return `/cdn/memory-media/${authorId}/${memoryId}/${mediaId}/original`;
  }

  const direct = String(memory.image_url || memory.feed_url || memory.photo_url || "").trim();
  if (!direct) return null;

  const normalized = buildFeedImageUrl(direct);
  if (!normalized) return null;

  const isSupportedSource =
    normalized.startsWith("/") ||
    /^https?:\/\//i.test(normalized) ||
    /^data:image\//i.test(normalized) ||
    /^blob:/i.test(normalized);

  return isSupportedSource ? normalized : null;
}

function chapterParagraphs(value: string, chapterTitle: string): string[] {
  const normalized = String(value || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return [];

  const paragraphs = normalized.split(/\n\s*\n+/).map((item) => item.trim()).filter(Boolean);
  const comparable = (text: string) => text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  if (paragraphs.length && comparable(paragraphs[0]) === comparable(chapterTitle)) paragraphs.shift();
  return paragraphs;
}

function ChapterEditorialPublication({ title, detail, isFeatured }: { title: string; detail: ChapterFeedDetail | null; isFeatured: boolean }) {
  const paragraphs = chapterParagraphs(detail?.body || "", title);
  const illustrated = (detail?.memories || []).filter((memory) => !!chapterMemoryImage(memory));
  const placements = new Map<number, ChapterFeedMemory[]>();

  illustrated.forEach((memory, index) => {
    const paragraphIndex = index === 0
      ? 0
      : Math.min(Math.max(1, paragraphs.length - 1), Math.max(1, Math.round((index / illustrated.length) * Math.max(1, paragraphs.length - 1))));
    placements.set(paragraphIndex, [...(placements.get(paragraphIndex) || []), memory]);
  });

  if (!detail?.body) {
    return <div style={{ color: "var(--hdud-muted)", fontSize: 14, fontWeight: 800, lineHeight: 1.65 }}>Preparando a leitura completa do capítulo…</div>;
  }

  return (
    <article className={`hdud-feed-chapter-reader ${isFeatured ? "hdud-feed-chapter-reader-featured" : "hdud-feed-chapter-reader-compact"}`}>
      <div className="hdud-feed-chapter-copy">
        {paragraphs.map((paragraph, paragraphIndex) => (
          <div key={`${paragraphIndex}-${paragraph.slice(0, 20)}`}>
            {(placements.get(paragraphIndex) || []).map((memory, imageIndex) => {
              const src = chapterMemoryImage(memory);
              if (!src) return null;
              const side = (paragraphIndex + imageIndex) % 2 === 0 ? "left" : "right";
              return (
                <figure key={`${memory.memory_id}-${imageIndex}`} className={`hdud-feed-chapter-image hdud-feed-chapter-image-${side}`}>
                  <img
                    src={src}
                    alt={memory.title || title}
                    loading="lazy"
                    onError={(event) => {
                      const figure = event.currentTarget.closest("figure");
                      if (figure instanceof HTMLElement) {
                        figure.style.display = "none";
                      }
                    }}
                  />
                </figure>
              );
            })}
            <p>{paragraph}</p>
          </div>
        ))}
        <div style={{ clear: "both" }} />
      </div>
    </article>
  );
}

function ChapterVisual({ accent, title }: { accent: ReturnType<typeof resolveSurfaceAccent>; title: string }) {
  return (
    <div
      aria-hidden
      style={{
        position: "relative",
        borderRadius: 24,
        minHeight: 210,
        overflow: "hidden",
        border: "1px solid color-mix(in srgb, var(--hdud-tone-accent) 14%, transparent)",
        background:
          "radial-gradient(circle at 18% 18%, color-mix(in srgb, var(--hdud-tone-accent) 18%, transparent) 0%, transparent 32%), linear-gradient(135deg, rgba(239,246,255,0.98) 0%, rgba(255,255,255,0.96) 48%, rgba(219,234,254,0.76) 100%)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 16px 34px rgba(15,23,42,0.08)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 26,
          borderRadius: 20,
          border: "1px solid color-mix(in srgb, var(--hdud-tone-accent) 16%, transparent)",
          background: "color-mix(in srgb, var(--hdud-tone-page-bg) 78%, transparent)",
          boxShadow: "0 14px 30px rgba(15,23,42,0.07)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 46,
          top: 46,
          width: 76,
          height: 7,
          borderRadius: 99,
          background: accent.accentDot,
          opacity: 0.9,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 46,
          top: 70,
          right: 58,
          height: 9,
          borderRadius: 99,
          background: "color-mix(in srgb, var(--hdud-tone-accent) 14%, transparent)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 46,
          top: 94,
          right: 96,
          height: 9,
          borderRadius: 99,
          background: "color-mix(in srgb, var(--hdud-tone-accent) 10%, transparent)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 46,
          bottom: 42,
          right: 46,
          color: "var(--hdud-tone-accent-text)",
          fontWeight: 970,
          letterSpacing: "-0.05em",
          lineHeight: 1.05,
          fontSize: 24,
          maxWidth: 360,
        }}
      >
        {title || "Capítulo vivo"}
      </div>
    </div>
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
  authorId,
  authorName,
  onAuthorClick,
  onClick,
  variant = "compact",
  isOwner,
  isFromNetwork,
  isConnection,
  social,
  counts,
  likedByMe,
  commentsPreview,
  initialChapterDetail,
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
  const [authorAvatarError, setAuthorAvatarError] = useState(false);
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
  const commentTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const commentComposerShouldFocusRef = useRef(false);
  const [comments, setComments] = useState<FeedComment[]>(normalizeCommentsPreview(commentsPreview));
  const [localCounts, setLocalCounts] = useState<Required<Counts>>({
    likes: Number(counts?.likes || 0),
    comments: Number(counts?.comments || 0),
    shares: Number(counts?.shares || 0),
  });
  const [localLiked, setLocalLiked] = useState(!!likedByMe);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<InteractionTab>("likes");
  const [fullMemoryContent, setFullMemoryContent] = useState<string>("");
  const [chapterDetail, setChapterDetail] = useState<ChapterFeedDetail | null>(() => ({
    body: normalizeText(initialChapterDetail?.body),
    memories: Array.isArray(initialChapterDetail?.memories) ? initialChapterDetail.memories : [],
  }));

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

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  useEffect(() => {
    if (!commentBoxOpen || !commentComposerShouldFocusRef.current) return;

    commentComposerShouldFocusRef.current = false;

    const frame = window.requestAnimationFrame(() => {
      const textarea = commentTextareaRef.current;
      if (!textarea) return;

      textarea.focus({ preventScroll: true });
      textarea.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [commentBoxOpen]);

  useEffect(() => {
    let cancelled = false;

    async function loadFullMemoryContent() {
      const current = normalizeText(content);

      setFullMemoryContent("");

      if (sourceType !== "MEMORY") return;
      if (!sourceId || !token) return;

      /*
        O feed pode receber um resumo do backend.
        Para a publicação HDUD acontecer como página viva, o card busca a memória completa.
        O texto só é substituído quando a memória aberta trouxer conteúdo maior que o payload do feed.
      */
      if (current && !looksTruncated(current) && current.length > 720) return;

      try {
        const response = await fetch(buildApiUrl(`/memory/${sourceId}`), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) return;

        const data = await safeReadJson(response);
        const full = pickFullMemoryContentPayload(data);

        if (cancelled) return;
        if (!full) return;

        if (!current || full.length > current.length) {
          setFullMemoryContent(full);
        }
      } catch (err) {
        console.error("[HdudFeedCard.fullMemoryContent]", err);
      }
    }

    void loadFullMemoryContent();

    return () => {
      cancelled = true;
    };
  }, [sourceType, sourceId, token, content]);

  useEffect(() => {
    let cancelled = false;

    async function loadChapterDetail() {
      const embeddedBody = normalizeText(initialChapterDetail?.body);
      const embeddedMemories = Array.isArray(initialChapterDetail?.memories) ? initialChapterDetail.memories : [];

      setChapterDetail({ body: embeddedBody, memories: embeddedMemories });
      if (sourceType !== "CHAPTER" || !sourceId || !token) return;
      if (embeddedBody && embeddedMemories.length > 0) return;

      try {
        const detailPromise = embeddedBody
          ? Promise.resolve<Response | null>(null)
          : fetch(buildApiUrl(`/chapters/${sourceId}`), { headers: { Authorization: `Bearer ${token}` } });
        const memoriesPromise = embeddedMemories.length > 0
          ? Promise.resolve<Response | null>(null)
          : fetch(buildApiUrl(`/chapters/${sourceId}/memories`), { headers: { Authorization: `Bearer ${token}` } });

        const [detailResponse, memoriesResponse] = await Promise.all([detailPromise, memoriesPromise]);
        if (detailResponse && !detailResponse.ok) return;

        const detailPayload = detailResponse ? await safeReadJson(detailResponse) : null;
        const memoriesPayload = memoriesResponse?.ok ? await safeReadJson(memoriesResponse) : null;
        if (cancelled) return;

        setChapterDetail({
          body: embeddedBody || chapterBodyFromPayload(detailPayload) || normalizeText(content),
          memories: embeddedMemories.length > 0 ? embeddedMemories : chapterMemoriesFromPayload(memoriesPayload),
        });
      } catch (err) {
        console.error("[HdudFeedCard.chapterDetail]", err);
        if (!cancelled) setChapterDetail({ body: normalizeText(content), memories: [] });
      }
    }

    void loadChapterDetail();
    return () => { cancelled = true; };
  }, [sourceType, sourceId, token, content, initialChapterDetail]);

  const normalizedImageUrl = useMemo(() => buildFeedImageUrl(imageUrl), [imageUrl]);
  const hasImage = !!normalizedImageUrl && !imgError;
  const canonicalAuthorAvatarUrl = authorId && !authorAvatarError ? `/cdn/avatars/${authorId}/avatar` : null;

  useEffect(() => {
    setAuthorAvatarError(false);
  }, [authorId]);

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
  const editorialText = useMemo(() => {
    const full = normalizeText(fullMemoryContent);
    const fromFeed = normalizeText(content);

    if (full && (!fromFeed || full.length > fromFeed.length)) return full;
    return fromFeed;
  }, [fullMemoryContent, content]);
  const actorLine = useMemo(() => buildActorLine(social), [social]);
  const absoluteDate = useMemo(() => formatAbsolutePtBR(createdAt), [createdAt]);
  const relativeDate = useMemo(() => formatRelativePtBR(createdAt), [createdAt]);
  const accent = useMemo(() => resolveSurfaceAccent(contentLabel), [contentLabel]);
  const recentComments = useMemo(() => normalizeCommentsPreview(comments).slice(0, 2), [comments]);
  const narrativePulseLabel = useMemo(() => buildNarrativePulseLabel(localCounts), [localCounts]);
  const safeTitle = String(title || "").trim() || (contentLabel === "CAPÍTULO" ? "Capítulo publicado" : contentLabel === "LIVRO" ? "Livro publicado" : "Memória publicada");
  const canOpenAuthor = Boolean(authorId && onAuthorClick);
  const handleAuthorOpen = (event: React.MouseEvent | React.KeyboardEvent) => {
    if (!canOpenAuthor) return;
    event.stopPropagation();
    onAuthorClick?.();
  };

  const hiddenCommentSummary = useMemo(() => {
    if (commentBoxOpen) return null;
    if (recentComments.length > 0) return null;
    return buildCommentSummary(localCounts.comments);
  }, [commentBoxOpen, recentComments, localCounts.comments]);

  const isChapterLike = contentLabel === "CAPÍTULO" || contentLabel === "LIVRO";
  const isFeatured = variant === "featured";
  const layoutMode = useMemo(
    () =>
      resolveFeedLayoutMode({
        hasImage,
        isChapterLike,
        text: editorialText,
        title: safeTitle,
        imageUrl: normalizedImageUrl,
        badges: normalizedBadges,
      }),
    [hasImage, isChapterLike, editorialText, safeTitle, normalizedImageUrl, normalizedBadges]
  );
  const splitLayout = isSplitLayout(layoutMode);
  const floatLayout = isFloatLayout(layoutMode);
  const stackedImageLayout = isStackedImageLayout(layoutMode);
  const badgeStyle = socialBadge ? getBadgeStyle(socialBadge) : null;

  const cardStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    position: "relative",
    overflow: "hidden",
    borderRadius: isFeatured ? 34 : 32,
    border: "1px solid color-mix(in srgb, var(--hdud-border) 62%, transparent)",
    background:
      "radial-gradient(circle at 92% 0%, color-mix(in srgb, var(--hdud-tone-accent) 8%, transparent) 0%, transparent 30%), radial-gradient(circle at 0% 100%, color-mix(in srgb, var(--hdud-surface) 80%, transparent) 0%, transparent 34%), var(--hdud-tone-card-bg)",
    boxShadow: "var(--hdud-shadow-2), inset 0 1px 0 rgba(255,255,255,0.22)",
    transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
  };

  const topLineStyle: CSSProperties = {
    position: "absolute",
    inset: "0 0 auto 0",
    height: 4,
    width: "100%",
    background: accent.topLine,
    zIndex: 2,
  };

  const actorBarStyle: CSSProperties = {
    padding: "12px 22px 0",
    display: "flex",
    alignItems: "center",
    gap: 9,
    color: "color-mix(in srgb, var(--hdud-text) 62%, transparent)",
    fontSize: 12,
    fontWeight: 850,
  };

  const pageStyle: CSSProperties = {
    margin: actorLine ? "12px 16px 0" : "16px 16px 0",
    borderRadius: 28,
    background: "var(--hdud-tone-page-bg)",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 50%, transparent)",
    boxShadow: "0 14px 34px color-mix(in srgb, var(--hdud-shadow-1) 34%, transparent)" ,
    overflow: "visible",
  };

  const headerStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr) auto",
    gap: 12,
    alignItems: "center",
    padding: isFeatured ? "20px 22px 8px" : "18px 20px 6px",
  };

  const avatarStyle: CSSProperties = {
    width: isFeatured ? 48 : 44,
    height: isFeatured ? 48 : 44,
    minWidth: isFeatured ? 48 : 44,
    borderRadius: "50%",
    background:
      "radial-gradient(circle at 35% 22%, color-mix(in srgb, var(--hdud-tone-accent) 14%, transparent), transparent 68%), var(--hdud-tone-panel-bg)",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
    color: "var(--hdud-text)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 950,
    letterSpacing: "0.08em",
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

  const titleStyle: CSSProperties = {
    margin: 0,
    color: "var(--hdud-text)",
    fontSize: isFeatured ? 30 : 25,
    lineHeight: 1.06,
    letterSpacing: "-0.055em",
    fontWeight: 970,
    maxWidth: 760,
  };

  const narrativeAreaStyle: CSSProperties = {
    padding: isFeatured ? "12px 22px 22px" : "12px 20px 20px",
  };

  const withImageGridStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: isFeatured ? "minmax(280px, 0.98fr) minmax(260px, 0.82fr)" : "minmax(250px, 0.95fr) minmax(230px, 0.78fr)",
    gap: isFeatured ? 24 : 22,
    alignItems: "start",
  };

  const adaptiveSplitGridStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns:
      layoutMode === "memory_collage"
        ? isFeatured
          ? "minmax(320px, 1.2fr) minmax(260px, 0.8fr)"
          : "minmax(290px, 1.12fr) minmax(230px, 0.78fr)"
        : isFeatured
          ? "minmax(300px, 1.05fr) minmax(260px, 0.86fr)"
          : "minmax(270px, 1fr) minmax(230px, 0.82fr)",
    gap: isFeatured ? 24 : 20,
    alignItems: "start",
  };

  const imageFrameStyle: CSSProperties = {
    position: "relative",
    width: "100%",
    overflow: "hidden",
    borderRadius: 22,
    background: "var(--hdud-tone-page-bg)",
    border: "1px solid rgba(15,23,42,0.045)",
    boxShadow: "0 12px 28px rgba(15,23,42,0.045)",
    lineHeight: 0,
  };

  const imageStackFrameStyle: CSSProperties = {
    ...imageFrameStyle,
    width: "fit-content",
    maxWidth: "100%",
    justifySelf: "center",
    margin: isFeatured ? "0 auto 16px" : "0 auto 14px",
    background: "transparent",
  };

  const imageSplitFrameStyle: CSSProperties = {
    ...imageFrameStyle,
    margin: 0,
  };

  const imageFloatFrameStyle: CSSProperties = {
    ...imageFrameStyle,
    float: "left",
    width: isFeatured ? "38%" : "36%",
    maxWidth: isFeatured ? 620 : 560,
    minWidth: 280,
    margin: isFeatured ? "0 26px 16px 0" : "0 24px 14px 0",
  };

  const imageStyle: CSSProperties = {
    display: "block",
    width: stackedImageLayout ? "auto" : "100%",
    maxWidth: "100%",
    height: "auto",
    maxHeight: stackedImageLayout ? (isFeatured ? 720 : 660) : splitLayout ? (isFeatured ? 620 : 560) : isFeatured ? 660 : 600,
    objectFit: "contain",
    objectPosition: "center center",
    borderRadius: 20,
    background: "var(--hdud-tone-page-bg)",
    verticalAlign: "middle",
    transform: "none",
    transformOrigin: "center center",
    transition: "filter 180ms ease",
    filter: "saturate(1.08) contrast(1.02) brightness(1.01)",
  };

  const textColumnStyle: CSSProperties = {
    color: "color-mix(in srgb, var(--hdud-text) 88%, transparent)",
    fontSize: isFeatured ? 17 : 16,
    lineHeight: splitLayout ? 1.55 : 1.62,
    fontWeight: splitLayout ? 740 : 720,
    whiteSpace: "pre-line",
    letterSpacing: "-0.018em",
    textAlign: "justify",
    textJustify: "inter-word",
    hyphens: "auto",
    paddingTop: splitLayout ? 2 : 0,
  };

  const textPageOnlyStyle: CSSProperties = {
    color: "color-mix(in srgb, var(--hdud-text) 88%, transparent)",
    fontSize: isFeatured ? 19 : 18,
    lineHeight: 1.72,
    fontWeight: 690,
    whiteSpace: "pre-line",
    letterSpacing: "-0.014em",
    textAlign: "justify",
    textJustify: "inter-word",
    hyphens: "auto",
    padding: "4px 2px 0",
  };

  const actionBarStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 8,
    padding: "10px 14px 12px",
    margin: "0 14px",
    borderTop: "1px solid color-mix(in srgb, var(--hdud-border) 56%, transparent)",
    background: "color-mix(in srgb, var(--hdud-tone-page-bg) 62%, transparent)",
  };

  const footerStyle: CSSProperties = {
    padding: "10px 20px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    color: "var(--hdud-muted)",
    fontSize: 12,
    fontWeight: 820,
    background: "transparent",
  };

  const clickableBlockStyle: CSSProperties = {
    cursor: onClick ? "pointer" : "default",
  };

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

  function openCommentComposer() {
    setCommentError(null);

    if (!commentBoxOpen) {
      commentComposerShouldFocusRef.current = true;
      setCommentBoxOpen(true);
      return;
    }

    const textarea = commentTextareaRef.current;
    if (!textarea) return;

    textarea.focus({ preventScroll: true });
    textarea.scrollIntoView({ behavior: "smooth", block: "center" });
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

      if (data?.liked) openCommentComposer();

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
      setComments(Array.isArray(data?.comments_preview) ? normalizeCommentsPreview(data.comments_preview) : comments);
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
      aria-label={`${contentLabel}: ${safeTitle}`}
      style={cardStyle}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "var(--hdud-shadow-3), inset 0 1px 0 rgba(255,255,255,0.20)";
        e.currentTarget.style.borderColor = "color-mix(in srgb, var(--hdud-tone-accent) 16%, transparent)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "var(--hdud-shadow-2), inset 0 1px 0 rgba(255,255,255,0.18)";
        e.currentTarget.style.borderColor = "color-mix(in srgb, var(--hdud-border) 70%, transparent)";
      }}
    >
      <style>{`
        @media (min-width: 981px) {
          .hdud-feed-card-viva .hdud-feed-image-float {
            width: 42% !important;
            max-width: 560px !important;
            min-width: 280px !important;
          }
        }

        @media (min-width: 1180px) {
          .hdud-feed-card-viva .hdud-feed-image-float {
            width: 45% !important;
            max-width: 620px !important;
          }
        }

        @media (max-width: 980px) {
          .hdud-feed-card-viva .hdud-feed-story-grid,
          .hdud-feed-card-viva .hdud-feed-adaptive-grid {
            grid-template-columns: 1fr !important;
          }
          .hdud-feed-card-viva .hdud-feed-image-float {
            float: none !important;
            width: 100% !important;
            max-width: none !important;
            min-width: 0 !important;
            margin: 0 0 14px 0 !important;
          }
        }

        @media (max-width: 640px) {
          .hdud-feed-card-viva {
            border-radius: 24px !important;
          }
          .hdud-feed-card-viva .hdud-feed-card-page {
            margin-left: 8px !important;
            margin-right: 8px !important;
            border-radius: 22px !important;
          }
          .hdud-feed-card-viva .hdud-feed-card-header {
            grid-template-columns: auto minmax(0, 1fr) !important;
          }
          .hdud-feed-card-viva .hdud-feed-card-type-pill {
            grid-column: 1 / -1 !important;
            justify-self: start !important;
          }
        }

        .hdud-feed-card-viva .hdud-feed-chapter-reader {
          display: block;
          width: 100%;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-copy p {
          margin: 0 0 1.15em;
          font-family: inherit;
          font-size: 16px;
          line-height: 1.62;
          font-weight: 720;
          letter-spacing: -0.018em;
          color: color-mix(in srgb, var(--hdud-text) 88%, transparent);
          white-space: pre-wrap;
          text-wrap: pretty;
          text-align: justify;
          text-justify: inter-word;
          hyphens: auto;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-reader-featured .hdud-feed-chapter-copy p {
          font-size: 17px;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-image {
          width: min(36%, 560px);
          margin-top: 0;
          margin-bottom: 14px;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-reader-featured .hdud-feed-chapter-image {
          width: min(38%, 620px);
          margin-bottom: 16px;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-image-left {
          float: left;
          margin-right: 24px;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-reader-featured .hdud-feed-chapter-image-left {
          margin-right: 26px;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-image-right {
          float: right;
          margin-left: 24px;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-reader-featured .hdud-feed-chapter-image-right {
          margin-left: 26px;
        }
        .hdud-feed-card-viva .hdud-feed-chapter-image img {
          display: block;
          width: 100%;
          height: auto;
          max-height: 520px;
          object-fit: contain;
          border-radius: 12px;
          background: var(--hdud-tone-page-bg);
        }
        @media (max-width: 720px) {
          .hdud-feed-card-viva .hdud-feed-chapter-image-left,
          .hdud-feed-card-viva .hdud-feed-chapter-image-right {
            float: none;
            width: 100%;
            max-width: none;
            margin: 0 0 16px;
          }
        }

        .hdud-feed-card-viva .hdud-feed-image-float img,
        .hdud-feed-card-viva .hdud-feed-image-stack img,
        .hdud-feed-card-viva .hdud-feed-image-split img {
          object-fit: contain !important;
          object-position: center center !important;
          transform: none !important;
          background: var(--hdud-tone-page-bg) !important;
        }
      `}</style>

      <div aria-hidden style={topLineStyle} />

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

      <div className="hdud-feed-card-page" style={pageStyle}>
        <div
          className="hdud-feed-card-header"
          role={onClick ? "button" : undefined}
          tabIndex={onClick ? 0 : undefined}
          onClick={handleOpen}
          onKeyDown={handleOpenWithKeyboard}
          style={{ ...headerStyle, ...clickableBlockStyle }}
        >
          <div
            style={{
              ...avatarStyle,
              cursor: canOpenAuthor ? "pointer" : "default",
              transition: "transform 160ms ease, border-color 160ms ease",
            }}
            role={canOpenAuthor ? "link" : undefined}
            tabIndex={canOpenAuthor ? 0 : undefined}
            aria-label={canOpenAuthor ? `Abrir perfil de ${resolvedAuthorName}` : undefined}
            onClick={canOpenAuthor ? handleAuthorOpen : undefined}
            onKeyDown={canOpenAuthor ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleAuthorOpen(event);
              }
            } : undefined}
          >
            {canonicalAuthorAvatarUrl ? (
              <img
                src={canonicalAuthorAvatarUrl}
                alt=""
                aria-hidden
                onError={() => setAuthorAvatarError(true)}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", borderRadius: "inherit" }}
              />
            ) : (
              authorInitials
            )}
          </div>

          <div style={{ minWidth: 0, display: "grid", gap: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", minWidth: 0 }}>
              <div
                style={{
                  fontSize: isFeatured ? 15 : 14,
                  fontWeight: 950,
                  color: "var(--hdud-text)",
                  lineHeight: 1.15,
                  letterSpacing: "-0.035em",
                  cursor: canOpenAuthor ? "pointer" : "default",
                  textDecoration: "none",
                }}
                role={canOpenAuthor ? "link" : undefined}
                tabIndex={canOpenAuthor ? 0 : undefined}
                onClick={canOpenAuthor ? handleAuthorOpen : undefined}
                onKeyDown={canOpenAuthor ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleAuthorOpen(event);
                  }
                } : undefined}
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
                fontWeight: 780,
                color: "var(--hdud-muted)",
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span title={absoluteDate || undefined}>Publicado {relativeDate}</span>
              <span aria-hidden style={{ opacity: 0.34 }}>
                •
              </span>
              <span>{narrativePulseLabel}</span>
            </div>
          </div>

          <div className="hdud-feed-card-type-pill" style={typePillStyle}>
            <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: accent.accentDot }} />
            {contentLabel}
          </div>
        </div>

        <div
          role={onClick ? "button" : undefined}
          tabIndex={onClick ? 0 : undefined}
          onClick={handleOpen}
          onKeyDown={handleOpenWithKeyboard}
          style={{ padding: isFeatured ? "8px 22px 0" : "8px 20px 0", ...clickableBlockStyle }}
        >
          <h2 style={titleStyle}>{safeTitle}</h2>
        </div>

        <div style={narrativeAreaStyle}>
          {hasImage ? (
            stackedImageLayout ? (
              <div className="hdud-feed-adaptive-stack" style={{ display: "grid", gap: isFeatured ? 14 : 12 }}>
                <div
                  className="hdud-feed-image-stack"
                  role={onClick ? "button" : undefined}
                  tabIndex={onClick ? 0 : undefined}
                  onClick={handleOpen}
                  onKeyDown={handleOpenWithKeyboard}
                  style={{ ...imageStackFrameStyle, ...clickableBlockStyle }}
                >
                  <img
                    src={normalizedImageUrl || undefined}
                    alt={imageAlt || safeTitle || "Imagem da publicação"}
                    onError={() => setImgError(true)}
                    style={imageStyle}
                    loading="lazy"
                  />
                </div>

                <div
                  role={onClick ? "button" : undefined}
                  tabIndex={onClick ? 0 : undefined}
                  onClick={handleOpen}
                  onKeyDown={handleOpenWithKeyboard}
                  style={{ ...textColumnStyle, lineHeight: 1.68, fontSize: isFeatured ? 18 : 17, ...clickableBlockStyle }}
                >
                  {editorialText || "Publicação disponível no feed."}
                </div>
              </div>
            ) : splitLayout ? (
              <div className="hdud-feed-adaptive-grid" style={adaptiveSplitGridStyle}>
                <div
                  className="hdud-feed-image-split"
                  role={onClick ? "button" : undefined}
                  tabIndex={onClick ? 0 : undefined}
                  onClick={handleOpen}
                  onKeyDown={handleOpenWithKeyboard}
                  style={{ ...imageSplitFrameStyle, ...clickableBlockStyle }}
                >
                  <img
                    src={normalizedImageUrl || undefined}
                    alt={imageAlt || safeTitle || "Imagem da publicação"}
                    onError={() => setImgError(true)}
                    style={imageStyle}
                    loading="lazy"
                  />
                </div>

                <div
                  role={onClick ? "button" : undefined}
                  tabIndex={onClick ? 0 : undefined}
                  onClick={handleOpen}
                  onKeyDown={handleOpenWithKeyboard}
                  style={{ ...textColumnStyle, ...clickableBlockStyle }}
                >
                  {editorialText || "Publicação disponível no feed."}
                </div>
              </div>
            ) : floatLayout ? (
              <div style={{ display: "block", width: "100%" }}>
                <div
                  className="hdud-feed-image-float"
                  role={onClick ? "button" : undefined}
                  tabIndex={onClick ? 0 : undefined}
                  onClick={handleOpen}
                  onKeyDown={handleOpenWithKeyboard}
                  style={{ ...imageFloatFrameStyle, ...clickableBlockStyle }}
                >
                  <img
                    src={normalizedImageUrl || undefined}
                    alt={imageAlt || safeTitle || "Imagem da publicação"}
                    onError={() => setImgError(true)}
                    style={imageStyle}
                    loading="lazy"
                  />
                </div>

                <div
                  role={onClick ? "button" : undefined}
                  tabIndex={onClick ? 0 : undefined}
                  onClick={handleOpen}
                  onKeyDown={handleOpenWithKeyboard}
                  style={{ ...textColumnStyle, ...clickableBlockStyle }}
                >
                  {editorialText || "Publicação disponível no feed."}
                </div>

                <div aria-hidden style={{ clear: "both" }} />
              </div>
            ) : null
          ) : isChapterLike ? (
            <ChapterEditorialPublication title={safeTitle} detail={chapterDetail} isFeatured={isFeatured} />
          ) : (
            <div
              role={onClick ? "button" : undefined}
              tabIndex={onClick ? 0 : undefined}
              onClick={handleOpen}
              onKeyDown={handleOpenWithKeyboard}
              style={{ ...textPageOnlyStyle, ...clickableBlockStyle }}
            >
              {editorialText || "Publicação disponível no feed."}
            </div>
          )}
        </div>
      </div>

      {localCounts.likes + localCounts.comments + localCounts.shares > 0 ? (
        <div
          style={{
            padding: "10px 18px 8px",
            margin: "0 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
            color: "color-mix(in srgb, var(--hdud-text) 56%, transparent)",
            fontSize: 12,
            fontWeight: 800,
            background: "transparent",
          }}
        >
          {localCounts.likes > 0 ? (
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
                color: "var(--hdud-muted)",
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
              }}
              title="Ver curtidas"
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "color-mix(in srgb, var(--hdud-tone-accent) 9%, transparent)",
                  color: "var(--hdud-tone-accent-text)",
                  fontSize: 10,
                  fontWeight: 950,
                }}
              >
                ♥
              </span>
              <span>{localCounts.likes} curtidas</span>
            </button>
          ) : (
            <span />
          )}

          <div style={{ display: "inline-flex", alignItems: "center", gap: 12, flexWrap: "wrap", justifyContent: "flex-end" }}>
            {localCounts.comments > 0 ? (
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
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
                title="Ver comentários"
              >
                {localCounts.comments} comentários
              </button>
            ) : null}

            {localCounts.shares > 0 ? (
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
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
                title="Ver compartilhamentos"
              >
                {localCounts.shares} compartilhamentos
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {recentComments.length > 0 ? (
        <div
          style={{
            padding: "8px 18px 4px",
            margin: "0 14px",
            display: "grid",
            gap: 8,
            background: "transparent",
          }}
        >
          {recentComments.map((comment, index) => (
            <div
              key={`${comment.comment_id || index}-${comment.author_name}`}
              style={{
                border: "1px solid rgba(15,23,42,0.06)",
                background: "rgba(255,255,255,0.72)",
                borderRadius: 16,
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
                  lineHeight: 1.6,
                  fontWeight: 650,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  wordBreak: "break-word",
                }}
              >
                {comment.content || ""}
              </div>
            </div>
          ))}
        </div>
      ) : hiddenCommentSummary ? (
        <div
          style={{
            padding: "8px 18px 4px",
            margin: "0 14px",
            color: "var(--hdud-muted)",
            fontSize: 12,
            fontWeight: 820,
            background: "transparent",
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
            openCommentComposer();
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
        <div style={{ padding: "6px 18px 14px", margin: "0 14px", background: "color-mix(in srgb, var(--hdud-tone-page-bg) 78%, transparent)" }}>
          <form
            onSubmit={handleSubmitShare}
            style={{
              display: "grid",
              gap: 10,
              border: "1px solid color-mix(in srgb, var(--hdud-border) 70%, transparent)",
              borderRadius: 18,
              padding: 12,
              background: "color-mix(in srgb, var(--hdud-tone-page-bg) 94%, var(--hdud-surface))",
              boxShadow: "0 10px 24px rgba(15,23,42,0.06)",
            }}
          >
            <div style={{ display: "grid", gap: 3 }}>
              <strong style={{ color: "var(--hdud-text)", fontSize: 13, fontWeight: 950 }}>Compartilhar página viva</strong>
              <span style={{ color: "var(--hdud-muted)", fontSize: 12, fontWeight: 750 }}>
                Adicione uma nota ou informe uma URL externa, se desejar.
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
                border: "1px solid color-mix(in srgb, var(--hdud-border) 80%, transparent)",
                borderRadius: 13,
                padding: "10px 12px",
                background: "var(--hdud-tone-page-bg)",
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
                border: "1px solid color-mix(in srgb, var(--hdud-border) 80%, transparent)",
                borderRadius: 13,
                padding: "10px 12px",
                background: "var(--hdud-tone-page-bg)",
                color: "var(--hdud-text)",
                fontSize: 14,
                outline: "none",
                boxSizing: "border-box",
              }}
            />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 12, color: shareError ? "color-mix(in srgb, var(--hdud-danger-border) 75%, var(--hdud-text))" : "var(--hdud-muted)", fontWeight: 850 }}>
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
                    border: "1px solid color-mix(in srgb, var(--hdud-border) 80%, transparent)",
                    background: "var(--hdud-tone-page-bg)",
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
                    border: "1px solid color-mix(in srgb, var(--hdud-tone-accent) 30%, transparent)",
                    background: busyShare ? "color-mix(in srgb, var(--hdud-tone-accent) 12%, transparent)" : "var(--hdud-primary-bg)",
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
        <div style={{ padding: "6px 18px 14px", margin: "0 14px", background: "color-mix(in srgb, var(--hdud-tone-page-bg) 78%, transparent)" }}>
          <form
            onSubmit={handleSubmitComment}
            style={{
              display: "grid",
              gap: 8,
              border: "1px solid color-mix(in srgb, var(--hdud-border) 70%, transparent)",
              borderRadius: 16,
              padding: 10,
              background: "color-mix(in srgb, var(--hdud-tone-page-bg) 94%, var(--hdud-surface))",
            }}
          >
            <textarea
              ref={commentTextareaRef}
              value={commentText}
              onChange={(e) => setCommentText(e.currentTarget.value)}
              placeholder="Escreva um eco para esta página viva…"
              rows={3}
              maxLength={600}
              style={{
                width: "100%",
                resize: "vertical",
                border: "1px solid color-mix(in srgb, var(--hdud-border) 80%, transparent)",
                borderRadius: 13,
                padding: "10px 12px",
                background: "var(--hdud-tone-page-bg)",
                color: "var(--hdud-text)",
                fontSize: 14,
                lineHeight: 1.5,
                outline: "none",
                boxSizing: "border-box",
              }}
            />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 12, color: commentError ? "color-mix(in srgb, var(--hdud-danger-border) 75%, var(--hdud-text))" : "var(--hdud-muted)", fontWeight: 850 }}>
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
                    border: "1px solid color-mix(in srgb, var(--hdud-border) 80%, transparent)",
                    background: "var(--hdud-tone-page-bg)",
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
                    border: "1px solid color-mix(in srgb, var(--hdud-tone-accent) 30%, transparent)",
                    background: busyComment || !commentText.trim() ? "color-mix(in srgb, var(--hdud-tone-accent) 12%, transparent)" : "var(--hdud-primary-bg)",
                    color: busyComment || !commentText.trim() ? "var(--hdud-text)" : "var(--hdud-primary-text)",
                    borderRadius: 13,
                    padding: "9px 12px",
                    fontSize: 13,
                    fontWeight: 900,
                    cursor: busyComment || !commentText.trim() ? "default" : "pointer",
                    opacity: busyComment || !commentText.trim() ? 0.75 : 1,
                  }}
                >
                  {busyComment ? "Enviando…" : "Publicar eco"}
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
        style={{ ...footerStyle, ...clickableBlockStyle }}
      >
        <div style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{postFooterLabel}</div>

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