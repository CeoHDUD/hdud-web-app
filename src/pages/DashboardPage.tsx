// C:\HDUD_DATA\hdud-web-app\src\pages\DashboardPage.tsx

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import HdudFeedCard from "../components/feed/HdudFeedCard";
import { useAuth } from "../context/AuthContext";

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

function resolveAssetUrl(input: string | null): string | null {
  const s = String(input || "").trim();
  if (!s) return null;

  if (/^https?:\/\/.+/i.test(s)) return s;

  const base = apiBase();
  if (s.startsWith("/")) return `${base}${s}`;
  return `${base}/${s}`;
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

function buildCanonicalFeedImageUrl(input: string | null): string | null {
  const resolved = resolveAssetUrl(input);
  const clean = String(resolved || "").trim();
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

function clampText(s: string, max = 160): string {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (t.length <= max) return t;
  return t.slice(0, max - 1).trimEnd() + "…";
}

function firstHumanFragment(content: string): string {
  const t = String(content ?? "").trim();
  if (!t) return "";
  const line =
    t
      .split(/\n+/)
      .map((x) => x.trim())
      .filter(Boolean)[0] || "";
  const sentence = line.split(/(?<=[\.\!\?…])\s+/)[0] || line;
  return clampText(sentence, 180);
}

function safeDateMs(value: any): number | null {
  if (!value) return null;
  const d1 = new Date(value);
  if (!Number.isNaN(d1.getTime())) return d1.getTime();
  const d2 = new Date(String(value).replace(" ", "T"));
  if (!Number.isNaN(d2.getTime())) return d2.getTime();
  return null;
}

function useIsWide(minWidth = 1100) {
  const [wide, setWide] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia(`(min-width: ${minWidth}px)`).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${minWidth}px)`);
    const onChange = () => setWide(mq.matches);
    onChange();
    if ((mq as any).addEventListener) (mq as any).addEventListener("change", onChange);
    else (mq as any).addListener(onChange);
    return () => {
      if ((mq as any).removeEventListener) (mq as any).removeEventListener("change", onChange);
      else (mq as any).removeListener(onChange);
    };
  }, [minWidth]);

  return wide;
}

type MeProfile = {
  author_id: number;
  email: string | null;
  name_public: string | null;
  bio_short: string | null;
  location: string | null;
  avatar_url: string | null;
};

type FeedComment = {
  comment_id?: number;
  author_id?: number;
  author_name?: string | null;
  author_code?: string | null;
  content?: string | null;
  created_at?: string | null;
};

type FeedItem = {
  type: "memory" | "chapter";
  title: string;
  date: string;
  source_id: string;
  photoUrl?: string | null;
  authorId?: number | string | null;
  authorName?: string | null;
  authorCode?: string | null;
  relationshipType?: string | null;
  originScope?: string | null;
  relevanceScore?: number | null;
  meta?: {
    nav?: string;
    preview?: string;
    chapter_id?: number | null;
    memory_id?: number | null;
    status?: string | null;
    publication_status?: string | null;
    description?: string;
    activity_at?: string;
    author_name?: string;
    author?: string;
    author_id?: number | string | null;
    author_code?: string | null;
    relationship_type?: string | null;
    origin_scope?: string | null;
    relevance_score?: number | null;
    photo_url?: string | null;
    published_at?: string | null;
    social?: {
      event_type?: "LIKE" | "COMMENT" | "SHARE" | null;
      actor_author_id?: number | null;
      actor_name?: string | null;
    } | null;
    counts?: {
      likes?: number;
      comments?: number;
      shares?: number;
    };
    liked_by_me?: boolean;
    comments_preview?: FeedComment[];
  };
};

type FeedResponse = {
  version?: string;
  profile?: any;
  items?: FeedItem[];
  legacy?: {
    profile?: any;
    items?: FeedItem[];
  };
  meta?: any;
};

type OrganicItem = {
  id: string;
  kind: "memory" | "chapter";
  title: string;
  fragment: string;
  atIso: string | null;
  actor: string;
  href: string;
  emphasis: "featured" | "normal";
};

function normalizeDashboardFeedItems(payload: FeedResponse | null | undefined): FeedItem[] {
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.legacy?.items)) return payload.legacy.items;
  return [];
}

function feedItemKey(item: FeedItem): string {
  return `${item.type}-${item.source_id}`;
}

function uniqueFeedItems(items: FeedItem[]): FeedItem[] {
  const seen = new Set<string>();
  const out: FeedItem[] = [];

  for (const item of items) {
    const key = feedItemKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }

  return out;
}

function mergeExistingFeedWithFresh(current: FeedItem[], fresh: FeedItem[]): FeedItem[] {
  const freshByKey = new Map(fresh.map((item) => [feedItemKey(item), item]));
  return current.map((item) => freshByKey.get(feedItemKey(item)) || item);
}

function getFeedActivityMs(item: FeedItem): number {
  return (
    safeDateMs(item?.meta?.activity_at) ??
    safeDateMs(item?.meta?.published_at) ??
    safeDateMs(item?.date) ??
    0
  );
}

function sortFeedItemsByActivity(items: FeedItem[]): FeedItem[] {
  return [...items].sort((a, b) => {
    const bm = getFeedActivityMs(b);
    const am = getFeedActivityMs(a);
    if (bm !== am) return bm - am;
    return feedItemKey(b).localeCompare(feedItemKey(a));
  });
}

function isStrictlyPublished(item: FeedItem): boolean {
  if (!item) return false;
  if (item.type !== "memory" && item.type !== "chapter") return false;

  const rawStatus = item?.meta?.publication_status ?? item?.meta?.status ?? "";
  const status = String(rawStatus).trim().toUpperCase();

  return status === "PUBLISHED" || status === "PUBLIC" || status === "SHARED";
}

function normalizeRelationshipValue(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

function isSelfFeedItem(item: FeedItem, meAuthorId?: number | null): boolean {
  const relationship = normalizeRelationshipValue(item.relationshipType ?? item.meta?.relationship_type);
  if (relationship === "self" || relationship === "owner") return true;

  const feedAuthorId = Number(item.authorId ?? item.meta?.author_id ?? NaN);
  if (Number.isFinite(feedAuthorId) && Number.isFinite(Number(meAuthorId)) && feedAuthorId === Number(meAuthorId)) {
    return true;
  }

  return false;
}

function isConnectionFeedItem(item: FeedItem): boolean {
  const relationship = normalizeRelationshipValue(item.relationshipType ?? item.meta?.relationship_type);
  const originScope = normalizeRelationshipValue(item.originScope ?? item.meta?.origin_scope);

  return (
    relationship === "mutual" ||
    relationship === "connection" ||
    originScope === "mutual" ||
    originScope === "connection"
  );
}

function isNetworkFeedItem(item: FeedItem, meAuthorId?: number | null): boolean {
  if (isSelfFeedItem(item, meAuthorId)) return false;

  const relationship = normalizeRelationshipValue(item.relationshipType ?? item.meta?.relationship_type);
  const originScope = normalizeRelationshipValue(item.originScope ?? item.meta?.origin_scope);

  return (
    relationship === "following" ||
    relationship === "network" ||
    relationship === "mutual" ||
    relationship === "connection" ||
    originScope === "following" ||
    originScope === "network" ||
    originScope === "mutual" ||
    originScope === "connection" ||
    originScope === "network_activity"
  );
}

function buildFeedBadges(item: FeedItem, meAuthorId?: number | null): string[] {
  const badges: string[] = [];

  if (isSelfFeedItem(item, meAuthorId)) badges.push("Você");
  else if (isConnectionFeedItem(item)) badges.push("Conexão");
  else if (isNetworkFeedItem(item, meAuthorId)) badges.push("Sua rede");

  if (item.type === "chapter") badges.push("Capítulo publicado");
  else badges.push("Memória publicada");

  return badges;
}

export default function DashboardPage() {
  const { token } = useAuth();

  const navigate = useNavigate();
  const isWide = useIsWide(1100);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [me, setMe] = useState<MeProfile | null>(null);
  const [allPublishedFeed, setAllPublishedFeed] = useState<FeedItem[]>([]);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [feedMode, setFeedMode] = useState<"top" | "recent">("top");

  const [pendingFeed, setPendingFeed] = useState<FeedItem[]>([]);
  const [liveFeedChecking, setLiveFeedChecking] = useState(false);

  const seqRef = useRef(0);
  const liveSeqRef = useRef(0);
  const livePollingRef = useRef<ReturnType<typeof window.setInterval> | null>(null);
  const feedRef = useRef<FeedItem[]>([]);
  const pendingFeedRef = useRef<FeedItem[]>([]);
  const meAuthorIdRef = useRef<number | null>(null);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    feedRef.current = feed;
  }, [feed]);

  useEffect(() => {
    pendingFeedRef.current = pendingFeed;
  }, [pendingFeed]);

  useEffect(() => {
    meAuthorIdRef.current = me?.author_id ?? null;
  }, [me?.author_id]);

  useEffect(() => {
    tokenRef.current = token ?? null;
  }, [token]);

  function openChapter(rawId: any) {
    const id = Number(rawId);
    if (!Number.isFinite(id) || id <= 0) {
      navigate("/chapters");
      return;
    }

    try {
      sessionStorage.setItem("hdud_open_chapter_id", String(id));
    } catch {}

    navigate(`/chapters/${id}`);
  }

  function openMemory(rawId: any) {
    const id = Number(rawId);
    if (!Number.isFinite(id) || id <= 0) {
      navigate("/memories");
      return;
    }

    navigate(`/memories/${id}`);
  }

  function goMemories(intent: "text" | "photo" = "text") {
    try {
      sessionStorage.setItem("hdud_memories_intent", intent);
    } catch {}

    navigate("/memories");
  }

  async function load(mode: "initial" | "refresh" = "initial") {
    const seq = ++seqRef.current;

    if (!token) {
      setMe(null);
      setAllPublishedFeed([]);
      setFeed([]);
      setPendingFeed([]);
      setLoading(false);
      setRefreshing(false);
      setError("Não autenticado. Faça login novamente.");
      return;
    }

    setError(null);
    if (mode === "initial") setLoading(true);
    else setRefreshing(true);

    const ctrl = new AbortController();
    const timeoutMs = 12_000;
    const to = setTimeout(() => ctrl.abort(), timeoutMs);

    try {
      const headers = { Authorization: `Bearer ${token}` };

      const pMe = fetch(buildApiUrl("/me/profile"), { headers, signal: ctrl.signal }).then(async (r) => {
        if (!r.ok) throw new Error(`Falha ao carregar perfil (HTTP ${r.status}).`);
        return (await r.json()) as MeProfile;
      });

      const pFeed = fetch(buildApiUrl("/feed?limit=24"), { headers, signal: ctrl.signal }).then(async (r) => {
        if (!r.ok) throw new Error(`Falha ao carregar feed (HTTP ${r.status}).`);
        return (await r.json()) as FeedResponse;
      });

      const [meSet, feedSet] = await Promise.allSettled([pMe, pFeed]);
      if (seq !== seqRef.current) return;

      const nextMe = meSet.status === "fulfilled" ? meSet.value : null;
      setMe(nextMe);

      if (nextMe) {
        try {
          const name = String(nextMe?.name_public ?? "").trim() || "Autor";
          const bio = String(nextMe?.bio_short ?? "").trim() || "HDUD";
          const headline = String(nextMe?.location ?? "").trim() || "";
          localStorage.setItem(
            "HDUD_PROFILE",
            JSON.stringify({
              name,
              bio,
              headline,
              avatar_url: nextMe?.avatar_url ?? null,
              author_id: nextMe?.author_id ?? null,
            })
          );
        } catch {}
      }

      if (feedSet.status === "fulfilled") {
        const feedRes = feedSet.value;
        const normalizedItems = normalizeDashboardFeedItems(feedRes);
        const publishedOnly = uniqueFeedItems(normalizedItems.filter(isStrictlyPublished));
        const socialOnly = publishedOnly.filter((item) => !isSelfFeedItem(item, nextMe?.author_id ?? null));

        setAllPublishedFeed(publishedOnly);
        setFeed(sortFeedItemsByActivity(socialOnly));

        const socialKeys = new Set(socialOnly.map(feedItemKey));
        setPendingFeed((prev) => prev.filter((item) => !socialKeys.has(feedItemKey(item))));
      } else {
        setAllPublishedFeed([]);
        setFeed([]);
        setPendingFeed([]);

        if (nextMe) {
          setError(feedSet.reason?.message || "Falha ao carregar o feed.");
        } else {
          setError(
            meSet.status === "rejected"
              ? meSet.reason?.message || "Falha ao carregar seu universo."
              : "Falha ao carregar seu universo."
          );
        }
      }
    } catch (e: any) {
      if (seq !== seqRef.current) return;

      const msg =
        e?.name === "AbortError"
          ? "Timeout ao carregar seu universo. Tente novamente."
          : e?.message || "Falha ao carregar seu universo.";

      setError(msg);
      setMe(null);
      setAllPublishedFeed([]);
      setFeed([]);
      setPendingFeed([]);
    } finally {
      clearTimeout(to);

      if (seq === seqRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }

  async function checkLiveFeedSilently() {
    const currentToken = tokenRef.current;
    if (!currentToken) return;
    if (document.visibilityState === "hidden") return;
    if (liveFeedChecking) return;

    const seq = ++liveSeqRef.current;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 9_000);

    setLiveFeedChecking(true);

    try {
      const headers = { Authorization: `Bearer ${currentToken}` };

      const res = await fetch(buildApiUrl("/feed?limit=24"), {
        headers,
        signal: ctrl.signal,
        cache: "no-store",
      });

      if (!res.ok) return;

      const payload = (await res.json()) as FeedResponse;
      if (seq !== liveSeqRef.current) return;

      const normalizedItems = normalizeDashboardFeedItems(payload);
      const publishedOnly = uniqueFeedItems(normalizedItems.filter(isStrictlyPublished));
      const socialOnly = publishedOnly.filter((item) => !isSelfFeedItem(item, meAuthorIdRef.current));

      const currentFeed = feedRef.current;
      const currentPending = pendingFeedRef.current;

      const currentKeys = new Set(currentFeed.map(feedItemKey));
      const pendingKeys = new Set(currentPending.map(feedItemKey));

      const freshNewItems = socialOnly.filter((item) => {
        const key = feedItemKey(item);
        return !currentKeys.has(key) && !pendingKeys.has(key);
      });

      setAllPublishedFeed(publishedOnly);
      setFeed((prev) => sortFeedItemsByActivity(mergeExistingFeedWithFresh(prev, socialOnly)));

      if (freshNewItems.length) {
        setPendingFeed((prev) => sortFeedItemsByActivity(uniqueFeedItems([...freshNewItems, ...prev])));
      }
    } catch {
      // Polling silencioso por desenho: não quebra UI e não exibe erro ao usuário.
    } finally {
      clearTimeout(to);

      if (seq === liveSeqRef.current) {
        setLiveFeedChecking(false);
      }
    }
  }

  function injectPendingFeed() {
    const incoming = pendingFeedRef.current;
    if (!incoming.length) return;

    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;

    setFeed((prev) => {
      const prevKeys = new Set(prev.map(feedItemKey));
      const cleanIncoming = incoming.filter((item) => !prevKeys.has(feedItemKey(item)));
      return sortFeedItemsByActivity(uniqueFeedItems([...cleanIncoming, ...prev]));
    });

    setPendingFeed([]);

    requestAnimationFrame(() => {
      try {
        window.scrollTo({ top: scrollY });
      } catch {}
    });
  }

  useEffect(() => {
    void load("initial");
  }, [token]);

  useEffect(() => {
    const onFeedRefresh = () => {
      setPendingFeed([]);
      void load("refresh");
    };

    window.addEventListener("hdud:feed-refresh", onFeedRefresh);
    window.addEventListener("storage", onFeedRefresh);

    return () => {
      window.removeEventListener("hdud:feed-refresh", onFeedRefresh);
      window.removeEventListener("storage", onFeedRefresh);
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;

    if (livePollingRef.current) {
      window.clearInterval(livePollingRef.current);
      livePollingRef.current = null;
    }

    livePollingRef.current = window.setInterval(() => {
      void checkLiveFeedSilently();
    }, 12_000);

    return () => {
      if (livePollingRef.current) {
        window.clearInterval(livePollingRef.current);
        livePollingRef.current = null;
      }
    };
  }, [token]);

  const displayName = useMemo(() => {
    const n = (me?.name_public ?? "").trim();
    return n || "Autor";
  }, [me?.name_public]);

  const organicItemsRaw: OrganicItem[] = useMemo(() => {
    const real: OrganicItem[] = feed.slice(0, 24).map((it) => {
      const title = (it.title || "").trim() || "Sem título";

      const frag =
        firstHumanFragment(it?.meta?.preview || it?.meta?.description || "") ||
        (it.type === "chapter"
          ? "Capítulo publicado no ecossistema."
          : "Memória publicada no ecossistema.");

      const chapterHrefId = Number(it?.meta?.chapter_id ?? it.source_id);
      const memoryHrefId = Number(it?.meta?.memory_id ?? it.source_id);

      const href =
        it?.meta?.nav ||
        (it.type === "chapter"
          ? Number.isFinite(chapterHrefId) && chapterHrefId > 0
            ? `/chapters/${chapterHrefId}`
            : "/chapters"
          : Number.isFinite(memoryHrefId) && memoryHrefId > 0
            ? `/memories/${memoryHrefId}`
            : `/memories/${Number(it.source_id) || it.source_id}`);

      const atIso = it?.meta?.activity_at || it?.meta?.published_at || it?.date || null;

      const actor =
        String(it?.meta?.author_name || it?.authorName || it?.meta?.author || "").trim() ||
        displayName ||
        "Autor";

      return {
        id: `${it.type}-${it.source_id}`,
        kind: it.type,
        title,
        fragment: frag,
        atIso,
        actor,
        href,
        emphasis: "normal",
      };
    });

    const featuredId = real[0]?.id || null;

    return real
      .map((x) => {
        if (featuredId && x.id === featuredId) return { ...x, emphasis: "featured" as const };
        return x;
      })
      .slice(0, 18);
  }, [feed, displayName]);

  const organicItems: OrganicItem[] = useMemo(() => {
    const arr = [...organicItemsRaw];

    arr.sort((a, b) => {
      const am = safeDateMs(a.atIso) ?? 0;
      const bm = safeDateMs(b.atIso) ?? 0;

      if (feedMode === "recent") {
        if (bm !== am) return bm - am;
        return String(b.id).localeCompare(String(a.id));
      }

      const aFeat = a.emphasis === "featured" ? 1 : 0;
      const bFeat = b.emphasis === "featured" ? 1 : 0;
      if (bFeat !== aFeat) return bFeat - aFeat;
      if (bm !== am) return bm - am;

      return String(b.id).localeCompare(String(a.id));
    });

    return arr;
  }, [organicItemsRaw, feedMode]);

  const feedCards = useMemo(() => {
    return organicItems.map((it) => {
      const raw = feed.find((candidate) => `${candidate.type}-${candidate.source_id}` === it.id) || null;
      const isOwner = raw ? isSelfFeedItem(raw, me?.author_id ?? null) : false;
      const isConnection = raw ? isConnectionFeedItem(raw) : false;
      const isFromNetwork = raw ? isNetworkFeedItem(raw, me?.author_id ?? null) : false;
      const badges = raw ? buildFeedBadges(raw, me?.author_id ?? null) : [];
      const imageUrl = raw ? buildCanonicalFeedImageUrl(raw.photoUrl ?? raw.meta?.photo_url ?? null) : null;

      const authorName = raw
        ? String(raw?.meta?.author_name || raw?.authorName || raw?.meta?.author || "").trim() || "Autor"
        : it.actor;

      const sourceId = raw
        ? Number(raw.type === "memory" ? raw?.meta?.memory_id ?? raw.source_id : raw?.meta?.chapter_id ?? raw.source_id)
        : 0;

      return {
        id: it.id,
        kind: it.kind,
        href: it.href,
        title: it.title,
        fragment: it.fragment,
        atIso: it.atIso,
        emphasis: it.emphasis,
        isOwner,
        isConnection,
        isFromNetwork,
        badges,
        imageUrl,
        footerLabel: authorName,
        authorName,
        sourceType: raw?.type === "chapter" ? ("CHAPTER" as const) : ("MEMORY" as const),
        sourceId: Number.isFinite(sourceId) ? sourceId : 0,
        social: raw?.meta?.social || null,
        counts: raw?.meta?.counts || { likes: 0, comments: 0, shares: 0 },
        likedByMe: !!raw?.meta?.liked_by_me,
        commentsPreview: Array.isArray(raw?.meta?.comments_preview)
          ? raw.meta.comments_preview.filter((comment) => String(comment?.content || "").trim())
          : [],
      };
    });
  }, [organicItems, feed, me?.author_id]);

  const styles = useMemo(() => {
    return `
      .hdud-subtle-divider { height: 1px; background: var(--hdud-dash-divider); }

      .hdud-feed-card { transform: translateY(0); box-shadow: var(--hdud-shadow-1); }
      .hdud-feed-card:hover {
        transform: translateY(-1px);
        box-shadow: var(--hdud-dash-hover-shadow);
        border-color: var(--hdud-dash-hover-border);
      }
      .hdud-feed-card:active {
        transform: translateY(0px);
        box-shadow: var(--hdud-dash-active-shadow);
      }

      .hdud-seg {
        display: inline-flex;
        border: 1px solid var(--hdud-border);
        background: var(--hdud-surface-2);
        border-radius: 999px;
        padding: 3px;
      }

      .hdud-seg button {
        border: 0;
        background: transparent;
        border-radius: 999px;
        padding: 6px 9px;
        font-weight: 900;
        font-size: 11px;
        opacity: 0.82;
        cursor: pointer;
      }

      .hdud-seg button[data-active="true"] {
        background: var(--hdud-card);
        opacity: 1;
        border: 1px solid var(--hdud-border);
      }

      .hdud-live-new-posts {
        position: sticky;
        top: 8px;
        z-index: 30;
        display: flex;
        justify-content: center;
        margin: 12px 0 2px;
        pointer-events: none;
      }

      .hdud-live-new-posts button {
        pointer-events: auto;
        border-radius: 999px;
        padding: 8px 14px;
        font-weight: 950;
        box-shadow: var(--hdud-shadow-0);
        border: 1px solid var(--hdud-accent-border);
        animation: hdud-live-pulse 1.8s ease-in-out infinite;
      }

      @keyframes hdud-live-pulse {
        0% { transform: translateY(0); }
        50% { transform: translateY(-1px); }
        100% { transform: translateY(0); }
      }

      .hdud-feed-card .hdud-feed-image-wrapper {
        width: 100% !important;
        max-width: 100% !important;
        margin-left: auto !important;
        margin-right: auto !important;
        aspect-ratio: 4 / 5 !important;
        max-height: 520px !important;
        padding: 14px !important;
        background: linear-gradient(180deg, #f8f9fb 0%, #f3f5f7 100%) !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }

      .hdud-feed-card .hdud-feed-image-wrapper img[src*="/cdn/memories/"],
      .hdud-feed-card .hdud-feed-image-wrapper img[src*="/cdn/memory-media/"] {
        width: 100% !important;
        height: 100% !important;
        object-fit: contain !important;
        object-position: center center !important;
        background: linear-gradient(180deg, #f8f9fb 0%, #f3f5f7 100%) !important;
        display: block !important;
      }
    `;
  }, []);

  const LoadingView = (
    <div className="hdud-page hdud-page-dashboard" style={{ height: "auto" }}>
      <div className="hdud-container hdud-container-dashboard" style={{ maxWidth: 748, margin: "0 auto", padding: 24 }}>
        <div className="hdud-card" style={{ padding: 18 }}>
          <div className="hdud-pagehead">
            <div style={{ minWidth: 0, maxWidth: 640, width: "100%" }}>
              <h1 className="hdud-pagehead-title">Carregando seu universo…</h1>
              <p className="hdud-pagehead-subtitle" style={{ marginTop: 8 }}>
                Só um instante.
              </p>
            </div>
          </div>
        </div>

        <div className="hdud-card" style={{ marginTop: 14, padding: 18, opacity: 0.82 }}>
          Preparando ecossistema vivo, memórias e capítulos…
        </div>
      </div>
    </div>
  );

  const pageStyle: React.CSSProperties = {
    height: "auto",
    minHeight: 0,
    background: "transparent",
  };

  const containerStyle: React.CSSProperties = {
    width: "100%",
    maxWidth: 748,
    margin: "0 auto",
    padding: isWide ? "8px 0 24px" : "10px 12px 18px",
    boxSizing: "border-box",
  };

  const stageGridStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: 12,
    alignItems: "start",
    justifyContent: "center",
    width: "100%",
  };

  const pill: React.CSSProperties = {
    borderRadius: 999,
    padding: "6px 9px",
    fontSize: 11,
    fontWeight: 850,
    opacity: 0.92,
    userSelect: "none",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    border: "1px solid var(--hdud-border)",
    background: "color-mix(in srgb, var(--hdud-surface-2) 94%, transparent)",
  };

  const feedGridStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: 10,
    margin: "10px auto 0",
    width: "100%",
    maxWidth: 680,
  };

  const errorCard: React.CSSProperties = {
    border: "1px solid var(--hdud-warn-border)",
    background: "color-mix(in srgb, var(--hdud-card) 90%, var(--hdud-warn-bg))",
    borderRadius: 16,
    boxShadow: "var(--hdud-shadow-0)",
    marginTop: 10,
    padding: 14,
  };

  const feedSectionInnerStyle: React.CSSProperties = {
    width: "100%",
    maxWidth: 680,
    margin: "0 auto",
    boxSizing: "border-box",
  };

  return loading ? (
    LoadingView
  ) : (
    <div className="hdud-page hdud-page-dashboard hdud-dashboard-vivo" data-hdud-dashboard="true" style={pageStyle}>
      <style>{styles}</style>

      <div className="hdud-container hdud-container-dashboard" style={containerStyle}>
        <div style={stageGridStyle}>
          <main style={{ minWidth: 0 }}>
            {error ? (
              <div className="hdud-card" style={errorCard}>
                <div style={{ fontWeight: 980, marginBottom: 6 }}>Falha ao carregar</div>
                <div style={{ opacity: 0.85 }}>{error}</div>
                <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button className="hdud-btn hdud-btn-primary" onClick={() => void load("refresh")}>
                    Tentar novamente
                  </button>
                </div>
              </div>
            ) : null}

            <section
              className="hdud-card"
              style={{
                ...feedSectionInnerStyle,
                border: "1px solid var(--hdud-border)",
                background: "var(--hdud-card)",
                borderRadius: 18,
                boxShadow: "var(--hdud-shadow-0)",
                marginTop: error ? 10 : 0,
                padding: isWide ? 14 : 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 950, fontSize: 13, letterSpacing: 1.05, textTransform: "uppercase", opacity: 0.92 }}>
                    O mundo já está acontecendo aqui
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, opacity: 0.76, fontWeight: 750 }}>
                    Apenas memórias e capítulos publicados entram no ecossistema social do Dashboard.
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <div className="hdud-seg" aria-label="Ordenação do feed">
                    <button data-active={feedMode === "top"} onClick={() => setFeedMode("top")} title="Principais">
                      Principais
                    </button>
                    <button data-active={feedMode === "recent"} onClick={() => setFeedMode("recent")} title="Recentes">
                      Recentes
                    </button>
                  </div>

                  <div style={pill} title="Itens publicados no feed">
                    {feedCards.length} publicados
                  </div>
                </div>
              </div>

              {pendingFeed.length > 0 ? (
                <div className="hdud-live-new-posts">
                  <button className="hdud-btn hdud-btn-primary" type="button" onClick={injectPendingFeed}>
                    {pendingFeed.length === 1 ? "1 nova publicação" : `${pendingFeed.length} novas publicações`}
                  </button>
                </div>
              ) : null}

              {feedCards.length ? (
                <>
                  <div style={feedGridStyle}>
                    {feedCards.map((it) => {
                      const isFeatured = it.emphasis === "featured";

                      const onOpen = () => {
                        if (it.kind === "chapter") {
                          openChapter(it.sourceId);
                          return;
                        }

                        if (it.kind === "memory") {
                          openMemory(it.sourceId);
                          return;
                        }

                        navigate(it.href);
                      };

                      return (
                        <div key={`org-${it.id}`} className="hdud-feed-card" style={{ width: "100%", maxWidth: 680, minWidth: 0 }}>
                          <HdudFeedCard
                            sourceType={it.sourceType}
                            sourceId={it.sourceId}
                            title={it.title}
                            content={it.fragment}
                            createdAt={it.atIso || undefined}
                            imageUrl={it.imageUrl}
                            imageAlt={it.title}
                            badges={it.badges}
                            footerLabel={it.footerLabel}
                            authorName={it.authorName}
                            variant={isFeatured ? "featured" : "compact"}
                            onClick={onOpen}
                            isOwner={it.isOwner}
                            isConnection={it.isConnection}
                            isFromNetwork={it.isFromNetwork}
                            social={it.social}
                            counts={it.counts}
                            likedByMe={it.likedByMe}
                            commentsPreview={it.commentsPreview}
                            onRefresh={() => load("refresh")}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ marginTop: 12 }} className="hdud-subtle-divider" />

                  <div style={{ marginTop: 10, fontSize: 12, opacity: 0.76, fontWeight: 750, lineHeight: 1.32 }}>
                    Isto não é conteúdo simulado. É registro publicado e distribuído pela rede.
                  </div>
                </>
              ) : (
                <div
                  style={{
                    marginTop: 12,
                    padding: isWide ? 14 : 16,
                    borderRadius: 15,
                    border: "1px dashed var(--hdud-border)",
                    background: "var(--hdud-surface)",
                  }}
                >
                  <div style={{ fontWeight: 950, fontSize: 14 }}>Ainda não há publicações visíveis no Dashboard social.</div>
                  <div style={{ marginTop: 6, fontSize: 12, opacity: 0.76, fontWeight: 750 }}>
                    Quando sua rede publicar, curtir, comentar ou compartilhar, o ecossistema começa a pulsar aqui.
                  </div>
                  <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      className="hdud-btn hdud-btn-primary"
                      onClick={() => goMemories("text")}
                      style={{ padding: "8px 12px", borderRadius: 12, boxShadow: "var(--hdud-shadow-0)" }}
                    >
                      Criar memória
                    </button>
                    <button
                      className="hdud-btn"
                      onClick={() => void load("refresh")}
                      style={{
                        background: "var(--hdud-surface-2)",
                        border: "1px solid var(--hdud-border)",
                        padding: "8px 12px",
                        borderRadius: 12,
                      }}
                    >
                      {refreshing ? "Atualizando…" : "Atualizar"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
