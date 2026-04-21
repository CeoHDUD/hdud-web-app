// C:\HDUD_DATA\hdud-web-app\src\pages\DashboardPage.tsx

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import LivingEcosystem, { type LivingStory } from "../components/LivingEcosystem";
import HdudFeedCard from "../components/feed/HdudFeedCard";

function getAnyToken(): string | null {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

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
  return clampText(sentence, 160);
}

function safeDateMs(value: any): number | null {
  if (!value) return null;
  const d1 = new Date(value);
  if (!isNaN(d1.getTime())) return d1.getTime();
  const d2 = new Date(String(value).replace(" ", "T"));
  if (!isNaN(d2.getTime())) return d2.getTime();
  return null;
}

function formatRelative(iso?: string | null): string {
  const ms = safeDateMs(iso);
  if (!ms) return "—";
  const diff = Date.now() - ms;
  const sec = Math.max(1, Math.floor(diff / 1000));
  if (sec < 60) return `há ${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `há ${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `há ${d}d`;
  const mo = Math.floor(d / 30);
  return `há ${mo}m`;
}

function useViewportHeight() {
  const [vh, setVh] = useState<number>(() => {
    if (typeof window === "undefined") return 900;
    return window.innerHeight || 900;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onResize = () => setVh(window.innerHeight || 900);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return vh;
}

const HDUD_DASHBOARD_CHAPTER_DRAFT_KEY = "hdud_dashboard_chapter_draft";

type DashboardDraftMemory = {
  memory_id: number;
  title: string;
  preview: string;
  atIso: string | null;
  chapter_id: number | null;
};

type DashboardChapterDraft = {
  source: "dashboard";
  created_at: string;
  title: string;
  description: string;
  body: string;
  memoryIds: number[];
  memories: DashboardDraftMemory[];
};

function persistDashboardDraft(draft: DashboardChapterDraft) {
  try {
    sessionStorage.setItem(HDUD_DASHBOARD_CHAPTER_DRAFT_KEY, JSON.stringify(draft));
  } catch {}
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

function normalizeDashboardFeedItems(payload: FeedResponse | null | undefined): FeedItem[] {
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.legacy?.items)) return payload.legacy.items;
  return [];
}

type SuggestionMemoryCandidate = {
  memory_id: number;
  title: string;
  preview: string;
  atIso: string | null;
  chapter_id: number | null;
};

type ChapterSuggestionPreview = {
  title: string;
  description: string;
  body: string;
  memoryIds: number[];
  memoryCount: number;
};

function normalizeTitleForSuggestion(title: string): string {
  const t = String(title || "").trim();
  return t || "Memória sem título";
}

function buildChapterSuggestionFromMemories(
  memories: SuggestionMemoryCandidate[]
): ChapterSuggestionPreview | null {
  if (!memories.length) return null;

  const ordered = [...memories].sort((a, b) => {
    const am = safeDateMs(a.atIso) ?? 0;
    const bm = safeDateMs(b.atIso) ?? 0;
    return am - bm;
  });

  const first = ordered[0];
  const last = ordered[ordered.length - 1];

  const title =
    ordered.length === 1
      ? `Capítulo: ${normalizeTitleForSuggestion(first.title)}`
      : ordered.length === 2
        ? `Capítulo: ${normalizeTitleForSuggestion(first.title)} e ${normalizeTitleForSuggestion(last.title)}`
        : `Capítulo: ${normalizeTitleForSuggestion(first.title)} e outros marcos`;

  const description =
    ordered.length === 1
      ? "Capítulo sugerido a partir de 1 memória selecionada."
      : `Capítulo sugerido a partir de ${ordered.length} memórias selecionadas.`;

  const intro =
    ordered.length === 1
      ? "Este capítulo nasce de uma memória central que merece ganhar contexto, profundidade e permanência narrativa."
      : "Este capítulo nasce da reunião de memórias que, juntas, formam um mesmo arco narrativo e revelam uma passagem importante da trajetória do autor.";

  const moments = ordered
    .slice(0, 6)
    .map((m, idx) => {
      const fragment = clampText(m.preview || "Registro sem prévia disponível.", 180);
      return `${idx + 1}. ${normalizeTitleForSuggestion(m.title)}\n${fragment}`;
    })
    .join("\n\n");

  const closing =
    ordered.length >= 3
      ? "Ao serem lidas em sequência, essas memórias deixam de ser registros isolados e passam a compor um capítulo com unidade, direção e sentido."
      : "Mesmo em número reduzido, essas memórias já sustentam um capítulo com começo emocional e potencial claro de expansão.";

  const body = [intro, moments, closing].filter(Boolean).join("\n\n");

  return {
    title,
    description,
    body,
    memoryIds: ordered.map((m) => m.memory_id),
    memoryCount: ordered.length,
  };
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
  const navigate = useNavigate();
  const isWide = useIsWide(1100);
  const viewportHeight = useViewportHeight();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [me, setMe] = useState<MeProfile | null>(null);
  const [allPublishedFeed, setAllPublishedFeed] = useState<FeedItem[]>([]);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [feedMode, setFeedMode] = useState<"top" | "recent">("top");

  const [suggestionSelectedIds, setSuggestionSelectedIds] = useState<number[]>([]);
  const [suggestionNotice, setSuggestionNotice] = useState<string | null>(null);
  const [creatingSuggestedChapter, setCreatingSuggestedChapter] = useState(false);

  const seqRef = useRef(0);

  function openChapter(rawId: any) {
    const id = Number(rawId);
    if (!Number.isFinite(id) || id <= 0) {
      navigate("/chapters");
      return;
    }
    try {
      sessionStorage.setItem("hdud_open_chapter_id", String(id));
    } catch {}
    navigate("/chapters");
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

  function goChapters() {
    try {
      sessionStorage.setItem("hdud_chapters_intent", "article");
    } catch {}
    navigate("/chapters");
  }

  async function load(mode: "initial" | "refresh" = "initial") {
    const seq = ++seqRef.current;

    const token = getAnyToken();
    if (!token) {
      setMe(null);
      setAllPublishedFeed([]);
      setFeed([]);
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
        const publishedOnly = normalizedItems.filter(isStrictlyPublished);
        const socialOnly = publishedOnly.filter((item) => !isSelfFeedItem(item, nextMe?.author_id ?? null));

        setAllPublishedFeed(publishedOnly);
        setFeed(socialOnly);
      } else {
        setAllPublishedFeed([]);
        setFeed([]);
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
    } finally {
      clearTimeout(to);
      if (seq === seqRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }

  useEffect(() => {
    void load("initial");
  }, []);

  const displayName = useMemo(() => {
    const n = (me?.name_public ?? "").trim();
    return n || "Autor";
  }, [me?.name_public]);

  const ownPublishedMemories = useMemo(() => {
    return allPublishedFeed.filter((x) => x.type === "memory" && isSelfFeedItem(x, me?.author_id ?? null));
  }, [allPublishedFeed, me?.author_id]);

  const ownPublishedChapters = useMemo(() => {
    return allPublishedFeed.filter((x) => x.type === "chapter" && isSelfFeedItem(x, me?.author_id ?? null));
  }, [allPublishedFeed, me?.author_id]);

  const memoriesTop5 = useMemo(() => ownPublishedMemories.slice(0, 5), [ownPublishedMemories]);
  const chaptersTop5 = useMemo(() => ownPublishedChapters.slice(0, 5), [ownPublishedChapters]);

  const suggestionCandidates = useMemo<SuggestionMemoryCandidate[]>(() => {
    const memories = ownPublishedMemories
      .map((x) => {
        const memoryId = Number(x?.meta?.memory_id ?? x.source_id);
        if (!Number.isFinite(memoryId) || memoryId <= 0) return null;

        return {
          memory_id: memoryId,
          title: String(x.title || "").trim() || "Memória sem título",
          preview: firstHumanFragment(x?.meta?.preview || "") || "Registro sem prévia disponível.",
          atIso: x?.meta?.activity_at || x.date || null,
          chapter_id:
            x?.meta?.chapter_id != null && Number.isFinite(Number(x.meta.chapter_id))
              ? Number(x.meta.chapter_id)
              : null,
        } as SuggestionMemoryCandidate;
      })
      .filter(Boolean) as SuggestionMemoryCandidate[];

    const sortDesc = (a: SuggestionMemoryCandidate, b: SuggestionMemoryCandidate) => {
      const am = safeDateMs(a.atIso) ?? 0;
      const bm = safeDateMs(b.atIso) ?? 0;
      return bm - am;
    };

    const unlinked = memories.filter((m) => !m.chapter_id).sort(sortDesc);
    const linked = memories.filter((m) => !!m.chapter_id).sort(sortDesc);

    return [...unlinked, ...linked];
  }, [ownPublishedMemories]);

  useEffect(() => {
    const availableIds = new Set(suggestionCandidates.map((x) => x.memory_id));

    setSuggestionSelectedIds((prev) => {
      const kept = prev.filter((id) => availableIds.has(id));
      if (kept.length >= 2) return kept;

      const preferred = suggestionCandidates.filter((x) => !x.chapter_id).slice(0, 3);
      const fallback = suggestionCandidates.slice(0, 3);
      const initial = (preferred.length >= 2 ? preferred : fallback).map((x) => x.memory_id);

      return initial;
    });
  }, [suggestionCandidates]);

  const selectedSuggestionMemories = useMemo(() => {
    const selected = new Set(suggestionSelectedIds);
    return suggestionCandidates.filter((x) => selected.has(x.memory_id));
  }, [suggestionCandidates, suggestionSelectedIds]);

  const selectedSuggestionLinkedCount = useMemo(() => {
    return selectedSuggestionMemories.filter((x) => !!x.chapter_id).length;
  }, [selectedSuggestionMemories]);

  const selectedSuggestionFreeCount = useMemo(() => {
    return selectedSuggestionMemories.filter((x) => !x.chapter_id).length;
  }, [selectedSuggestionMemories]);

  const chapterSuggestion = useMemo(() => {
    return buildChapterSuggestionFromMemories(selectedSuggestionMemories);
  }, [selectedSuggestionMemories]);

  const suggestionCanCreate = useMemo(() => {
    if (!chapterSuggestion) return false;
    if (chapterSuggestion.memoryCount < 2) return false;
    return true;
  }, [chapterSuggestion]);

  function toggleSuggestionMemory(memoryId: number) {
    setSuggestionNotice(null);
    setSuggestionSelectedIds((prev) => {
      if (prev.includes(memoryId)) return prev.filter((id) => id !== memoryId);
      return [...prev, memoryId];
    });
  }

  async function createSuggestedChapter() {
    const token = getAnyToken();
    if (!token) {
      setSuggestionNotice("Sessão inválida. Faça login novamente.");
      return;
    }

    if (!chapterSuggestion) {
      setSuggestionNotice("Selecione memórias para gerar a sugestão.");
      return;
    }

    if (chapterSuggestion.memoryCount < 2) {
      setSuggestionNotice("Selecione pelo menos 2 memórias para formar um capítulo sugerido.");
      return;
    }

    const selectedMemories = selectedSuggestionMemories;
    if (!selectedMemories.length) {
      setSuggestionNotice("Nenhuma memória selecionada.");
      return;
    }

    setCreatingSuggestedChapter(true);
    setSuggestionNotice(null);

    try {
      const draft: DashboardChapterDraft = {
        source: "dashboard",
        created_at: new Date().toISOString(),
        title: chapterSuggestion.title,
        description: chapterSuggestion.description,
        body: chapterSuggestion.body,
        memoryIds: selectedMemories.map((x) => x.memory_id),
        memories: selectedMemories.map((x) => ({
          memory_id: x.memory_id,
          title: x.title,
          preview: x.preview,
          atIso: x.atIso,
          chapter_id: x.chapter_id,
        })),
      };

      persistDashboardDraft(draft);

      try {
        sessionStorage.setItem(
          "hdud_chapters_notice",
          "Prévia editorial enviada para o editor. Revise e salve apenas se gostar."
        );
      } catch {}

      navigate("/chapters");
    } catch (e: any) {
      setSuggestionNotice(e?.message || "Falha ao preparar a prévia do capítulo.");
    } finally {
      setCreatingSuggestedChapter(false);
    }
  }

  const organicItemsRaw: OrganicItem[] = useMemo(() => {
    const real: OrganicItem[] = feed.slice(0, 24).map((it) => {
      const title = (it.title || "").trim() || "Sem título";
      const frag =
        firstHumanFragment(it?.meta?.preview || it?.meta?.description || "") ||
        (it.type === "chapter"
          ? "Capítulo publicado no ecossistema."
          : "Memória publicada no ecossistema.");

      const href =
        it?.meta?.nav ||
        (it.type === "chapter" ? "/chapters" : `/memories/${Number(it.source_id) || it.source_id}`);

      const atIso = it?.meta?.activity_at || it?.meta?.published_at || it?.date || null;

      const actor =
        String(it?.meta?.author_name || it?.authorName || it?.meta?.author || "").trim() ||
        displayName ||
        "Autor";

      const action = it.type === "chapter" ? "publicou capítulo" : "publicou memória";

      return {
        id: `${it.type}-${it.source_id}`,
        kind: it.type,
        title,
        fragment: frag,
        atIso,
        actor,
        action,
        href,
        emphasis: "normal",
      };
    });

    const featuredId = real[0]?.id || null;

    const out = real.map((x) => {
      if (featuredId && x.id === featuredId) return { ...x, emphasis: "featured" as const };
      return x;
    });

    return out.slice(0, 18);
  }, [feed, displayName]);

  const organicItems: OrganicItem[] = useMemo(() => {
    const arr = [...organicItemsRaw];

    arr.sort((a, b) => {
      if (feedMode === "recent") {
        const am = safeDateMs(a.atIso) ?? 0;
        const bm = safeDateMs(b.atIso) ?? 0;
        return bm - am;
      }

      const aFeat = a.emphasis === "featured" ? 1 : 0;
      const bFeat = b.emphasis === "featured" ? 1 : 0;
      if (bFeat !== aFeat) return bFeat - aFeat;

      const am = safeDateMs(a.atIso) ?? 0;
      const bm = safeDateMs(b.atIso) ?? 0;
      return bm - am;
    });

    return arr;
  }, [organicItemsRaw, feedMode]);

  const ecosystemStories = useMemo<LivingStory[]>(() => {
    return feed
      .slice(0, 10)
      .map((it) => ({
        id: `${it.type}-${it.source_id}`,
        authorName: String(it?.meta?.author_name || it?.authorName || it?.meta?.author || displayName || "Autor"),
        title: String(it.title || "").trim() || "Sem título",
        fragment:
          firstHumanFragment(it?.meta?.preview || it?.meta?.description || "") ||
          (it.type === "chapter"
            ? "Capítulo publicado no ecossistema."
            : "Memória publicada no ecossistema."),
      }))
      .filter((x) => !!x.title);
  }, [feed, displayName]);

  const feedCards = useMemo(() => {
    return organicItems.map((it) => {
      const raw = feed.find((candidate) => `${candidate.type}-${candidate.source_id}` === it.id) || null;
      const isOwner = raw ? isSelfFeedItem(raw, me?.author_id ?? null) : false;
      const isConnection = raw ? isConnectionFeedItem(raw) : false;
      const isFromNetwork = raw ? isNetworkFeedItem(raw, me?.author_id ?? null) : false;
      const rawBadges = raw ? buildFeedBadges(raw, me?.author_id ?? null) : [];
      const badges = rawBadges;
      const imageUrl = raw ? buildCanonicalFeedImageUrl(raw.photoUrl ?? raw.meta?.photo_url ?? null) : null;

      const authorName = raw
        ? String(raw?.meta?.author_name || raw?.authorName || raw?.meta?.author || "").trim() || "Autor"
        : it.actor;

      const footerLabel = authorName;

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
        footerLabel,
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
      .hdud-subtle-divider { height:1px; background: var(--hdud-dash-divider); }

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

      .hdud-mini-card { box-shadow: var(--hdud-shadow-0); }
      .hdud-mini-card:hover {
        transform: translateY(-1px);
        box-shadow: var(--hdud-dash-mini-hover-shadow);
        border-color: var(--hdud-dash-hover-border);
      }

      .hdud-seg { display:inline-flex; border: 1px solid var(--hdud-border); background: var(--hdud-surface-2); border-radius: 999px; padding: 3px; }
      .hdud-seg button { border: 0; background: transparent; border-radius: 999px; padding: 7px 10px; font-weight: 900; font-size: 12px; opacity: 0.82; cursor: pointer; }
      .hdud-seg button[data-active="true"] { background: var(--hdud-card); opacity: 1; border: 1px solid var(--hdud-border); }

      .hdud-suggestion-memory {
        width: 100%;
        border: 1px solid var(--hdud-border);
        background: var(--hdud-surface);
        border-radius: 14px;
        padding: 10px;
        text-align: left;
        transition: border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease;
      }
      .hdud-suggestion-memory:hover {
        border-color: var(--hdud-dash-hover-border);
        box-shadow: var(--hdud-shadow-1);
        transform: translateY(-1px);
      }
      .hdud-suggestion-memory[data-active="true"] {
        border-color: var(--hdud-accent-border);
        background: color-mix(in srgb, var(--hdud-surface) 86%, var(--hdud-accent-bg));
      }

      .hdud-right-rail-scroll {
        overflow-y: auto;
        overflow-x: hidden;
        padding-right: 4px;
      }

      .hdud-right-rail-scroll::-webkit-scrollbar,
      .hdud-suggestion-list-scroll::-webkit-scrollbar {
        width: 10px;
      }

      .hdud-right-rail-scroll::-webkit-scrollbar-thumb,
      .hdud-suggestion-list-scroll::-webkit-scrollbar-thumb {
        background: color-mix(in srgb, var(--hdud-border) 84%, transparent);
        border-radius: 999px;
      }

      .hdud-right-rail-scroll::-webkit-scrollbar-track,
      .hdud-suggestion-list-scroll::-webkit-scrollbar-track {
        background: transparent;
      }
    `;
  }, []);

  const LoadingView = (
    <div className="hdud-page hdud-page-dashboard" style={{ height: "auto" }}>
      <div className="hdud-container hdud-container-dashboard" style={{ maxWidth: 1200, margin: "0 auto", padding: 24 }}>
        <div className="hdud-card" style={{ padding: 18 }}>
          <div className="hdud-pagehead">
            <div style={{ minWidth: 0 }}>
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
    maxWidth: 1460,
    margin: "0 auto",
    padding: isWide ? "12px 12px 28px" : "10px 12px 18px",
  };

  const stageGridStyle: React.CSSProperties = isWide
    ? {
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) 332px",
        gap: 14,
        alignItems: "start",
      }
    : {
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: 12,
        alignItems: "start",
      };

  const rightRailTopOffset = 12;
  const rightRailBottomGap = 12;
  const rightRailHeight = Math.max(360, viewportHeight - rightRailTopOffset - rightRailBottomGap);

  const rightStageStyle: React.CSSProperties = isWide
    ? {
        position: "sticky",
        top: rightRailTopOffset,
        alignSelf: "start",
      }
    : { position: "static" };

  const rightRailInnerStyle: React.CSSProperties = isWide
    ? {
        display: "grid",
        gap: 12,
        height: rightRailHeight,
        overflowY: "auto",
        overflowX: "hidden",
        paddingRight: 4,
      }
    : {
        display: "grid",
        gap: 12,
      };

  const suggestionListMaxHeight = isWide ? Math.max(220, rightRailHeight - 410) : 320;

  const pill: React.CSSProperties = {
    borderRadius: 999,
    padding: "7px 10px",
    fontSize: 12,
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
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: isWide ? 14 : 12,
    marginTop: isWide ? 14 : 12,
    width: "100%",
  };

  const feedWideSpanStyle: React.CSSProperties = { width: "100%", minWidth: 0 };
  const feedMediumSpanStyle: React.CSSProperties = { width: "100%", minWidth: 0 };

  const miniCard: React.CSSProperties = {
    border: "1px solid var(--hdud-border)",
    background: "var(--hdud-card)",
    borderRadius: 16,
    padding: 12,
    transition: "transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease",
    boxShadow: "var(--hdud-shadow-0)",
  };

  const errorCard: React.CSSProperties = {
    border: "1px solid var(--hdud-warn-border)",
    background: "color-mix(in srgb, var(--hdud-card) 90%, var(--hdud-warn-bg))",
    borderRadius: 18,
    boxShadow: "var(--hdud-shadow-1)",
    marginTop: 12,
    padding: 16,
  };

  const feedSectionInnerStyle: React.CSSProperties = {
    width: "100%",
    maxWidth: "none",
    margin: 0,
  };

  return loading ? (
    LoadingView
  ) : (
    <div className="hdud-page hdud-page-dashboard" style={pageStyle}>
      <style>{styles}</style>

      <div className="hdud-container hdud-container-dashboard" style={containerStyle}>
        <div style={stageGridStyle}>
          <div style={{ minWidth: 0 }}>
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

            <div
              className="hdud-card"
              style={{
                ...feedSectionInnerStyle,
                border: "1px solid var(--hdud-border)",
                background: "var(--hdud-card)",
                borderRadius: 16,
                boxShadow: "var(--hdud-shadow-1)",
                marginTop: error ? 12 : 0,
                padding: isWide ? 16 : 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 950, fontSize: 14, letterSpacing: 1.2, textTransform: "uppercase", opacity: 0.92 }}>
                    O mundo já está acontecendo aqui
                  </div>
                  <div style={{ marginTop: 6, fontSize: 12, opacity: 0.78, fontWeight: 750 }}>
                    Apenas memórias e capítulos publicados entram no ecossistema social do Dashboard.
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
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

              {feedCards.length ? (
                <>
                  <div style={feedGridStyle}>
                    {feedCards.map((it) => {
                      const isFeatured = it.emphasis === "featured";
                      const spanStyle = isFeatured ? feedWideSpanStyle : feedMediumSpanStyle;

                      const onOpen = () => {
                        if (it.kind === "chapter" && it.href === "/chapters") {
                          navigate("/chapters");
                          return;
                        }
                        if (it.kind === "memory" && it.href.startsWith("/memories/")) {
                          navigate(it.href);
                          return;
                        }
                        navigate(it.href);
                      };

                      return (
                        <div key={`org-${it.id}`} style={{ ...spanStyle }}>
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

                  <div style={{ marginTop: 14 }} className="hdud-subtle-divider" />

                  <div style={{ marginTop: 12, fontSize: 12, opacity: 0.78, fontWeight: 750, lineHeight: 1.35 }}>
                    Isto não é conteúdo simulado. É registro publicado e distribuído pela rede.
                  </div>

                  {ecosystemStories.length ? (
                    <div style={{ marginTop: 12, opacity: 0.92 }}>
                      <LivingEcosystem stories={ecosystemStories} />
                    </div>
                  ) : null}
                </>
              ) : (
                <div
                  style={{
                    marginTop: 14,
                    padding: 18,
                    borderRadius: 16,
                    border: "1px dashed var(--hdud-border)",
                    background: "var(--hdud-surface)",
                  }}
                >
                  <div style={{ fontWeight: 950, fontSize: 14 }}>Ainda não há publicações visíveis no Dashboard social.</div>
                  <div style={{ marginTop: 8, fontSize: 12, opacity: 0.78, fontWeight: 750 }}>
                    Quando sua rede publicar, curtir, comentar ou compartilhar, o ecossistema começa a pulsar aqui.
                  </div>
                  <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button className="hdud-btn hdud-btn-primary" onClick={() => goMemories("text")}>
                      Criar memória
                    </button>
                    <button
                      className="hdud-btn"
                      onClick={() => void load("refresh")}
                      style={{
                        background: "var(--hdud-surface-2)",
                        border: "1px solid var(--hdud-border)",
                      }}
                    >
                      Atualizar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside style={rightStageStyle}>
            <div style={rightRailInnerStyle} className={isWide ? "hdud-right-rail-scroll" : undefined}>
              <div style={miniCard} className="hdud-mini-card">
                <div style={{ fontWeight: 950, fontSize: 12, letterSpacing: 0.9, textTransform: "uppercase", opacity: 0.92 }}>
                  Capítulo sugerido por IA
                </div>
                <div style={{ marginTop: 8, fontSize: 12, opacity: 0.78, fontWeight: 750 }}>
                  Selecione memórias publicadas suas, visualize a sugestão e envie para o editor antes de salvar.
                </div>

                <div style={{ marginTop: 12 }} className="hdud-subtle-divider" />

                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <div style={pill}>{selectedSuggestionMemories.length} memórias selecionadas</div>
                  <div style={pill}>{selectedSuggestionLinkedCount} já vinculadas</div>
                  <div style={pill}>{selectedSuggestionFreeCount} livres</div>
                </div>

                <div
                  className="hdud-suggestion-list-scroll"
                  style={{
                    marginTop: 12,
                    display: "grid",
                    gap: 8,
                    maxHeight: suggestionListMaxHeight,
                    overflowY: "auto",
                    overflowX: "hidden",
                    paddingRight: 4,
                  }}
                >
                  {suggestionCandidates.length ? (
                    suggestionCandidates.map((m) => {
                      const active = suggestionSelectedIds.includes(m.memory_id);
                      const linked = !!m.chapter_id;

                      return (
                        <button
                          key={`suggestion-memory-${m.memory_id}`}
                          type="button"
                          className="hdud-suggestion-memory"
                          data-active={active ? "true" : "false"}
                          onClick={() => toggleSuggestionMemory(m.memory_id)}
                          title={linked ? "Memória já vinculada a outro capítulo, mas pode participar deste também" : "Selecionar memória"}
                        >
                          <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                            <div
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: 6,
                                border: "1px solid var(--hdud-border)",
                                background: active ? "var(--hdud-accent-bg)" : "var(--hdud-card)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 11,
                                fontWeight: 900,
                                flex: "0 0 auto",
                                marginTop: 1,
                              }}
                            >
                              {active ? "✓" : ""}
                            </div>

                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 900, fontSize: 12, lineHeight: 1.25 }}>
                                {clampText(m.title, 70)}
                              </div>
                              <div style={{ marginTop: 6, fontSize: 12, opacity: 0.78, fontWeight: 750, lineHeight: 1.35 }}>
                                {clampText(m.preview, 110)}
                              </div>
                              <div style={{ marginTop: 6, display: "flex", gap: 8, flexWrap: "wrap" }}>
                                <span style={{ fontSize: 11, opacity: 0.68, fontWeight: 800 }}>
                                  {formatRelative(m.atIso)}
                                </span>
                                {linked ? (
                                  <span style={{ fontSize: 11, opacity: 0.78, fontWeight: 900 }}>
                                    já participa do capítulo #{m.chapter_id}
                                  </span>
                                ) : (
                                  <span style={{ fontSize: 11, opacity: 0.78, fontWeight: 900 }}>
                                    ainda sem capítulo
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div style={{ padding: 12, borderRadius: 14, border: "1px dashed var(--hdud-border)", opacity: 0.9 }}>
                      <div style={{ fontWeight: 980, marginBottom: 8 }}>Ainda não há memórias publicadas suas para agrupar.</div>
                      <button className="hdud-btn hdud-btn-primary" onClick={() => navigate("/memories")}>
                        Registrar memórias
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ marginTop: 14 }} className="hdud-subtle-divider" />

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 900, fontSize: 12, opacity: 0.92 }}>Prévia da sugestão</div>

                  {chapterSuggestion ? (
                    <div
                      style={{
                        marginTop: 10,
                        border: "1px solid var(--hdud-border)",
                        borderRadius: 14,
                        background: "var(--hdud-surface)",
                        padding: 12,
                      }}
                    >
                      <div style={{ fontWeight: 950, fontSize: 13, lineHeight: 1.25 }}>
                        {chapterSuggestion.title}
                      </div>

                      <div style={{ marginTop: 8, fontSize: 12, opacity: 0.82, fontWeight: 750, lineHeight: 1.4 }}>
                        {chapterSuggestion.description}
                      </div>

                      <div style={{ marginTop: 10, fontSize: 12, opacity: 0.8, fontWeight: 750, lineHeight: 1.45, whiteSpace: "pre-line" }}>
                        {clampText(chapterSuggestion.body, 420)}
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        marginTop: 10,
                        padding: 12,
                        borderRadius: 14,
                        border: "1px dashed var(--hdud-border)",
                        opacity: 0.88,
                      }}
                    >
                      Selecione memórias para montar a sugestão.
                    </div>
                  )}
                </div>

                {suggestionNotice ? (
                  <div
                    style={{
                      marginTop: 12,
                      borderRadius: 12,
                      padding: "10px 12px",
                      border: "1px solid var(--hdud-warn-border)",
                      background: "color-mix(in srgb, var(--hdud-card) 90%, var(--hdud-warn-bg))",
                      fontSize: 12,
                      fontWeight: 800,
                      lineHeight: 1.35,
                    }}
                  >
                    {suggestionNotice}
                  </div>
                ) : null}

                <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                  <button
                    className="hdud-btn hdud-btn-primary"
                    onClick={() => void createSuggestedChapter()}
                    disabled={!suggestionCanCreate || creatingSuggestedChapter}
                    style={{
                      width: "100%",
                      borderRadius: 14,
                      padding: "10px 12px",
                      fontWeight: 900,
                      opacity: !suggestionCanCreate || creatingSuggestedChapter ? 0.7 : 1,
                    }}
                    title="Enviar prévia para o editor"
                  >
                    {creatingSuggestedChapter ? "Abrindo editor…" : "Levar para editor"}
                  </button>

                  <button
                    className="hdud-btn"
                    onClick={goChapters}
                    style={{
                      width: "100%",
                      borderRadius: 14,
                      padding: "10px 12px",
                      fontWeight: 900,
                      background: "var(--hdud-surface-2)",
                      border: "1px solid var(--hdud-border)",
                    }}
                    title="Abrir área de capítulos"
                  >
                    Ir para capítulos
                  </button>
                </div>

                <div style={{ marginTop: 10, fontSize: 11, opacity: 0.72, fontWeight: 750, lineHeight: 1.4 }}>
                  O Dashboard prepara a prévia editorial e envia para o editor. O capítulo só será salvo no banco quando o usuário decidir.
                </div>
              </div>

              <div style={miniCard} className="hdud-mini-card">
                <div style={{ fontWeight: 950, fontSize: 12, letterSpacing: 0.9, textTransform: "uppercase", opacity: 0.92 }}>
                  Biblioteca rápida
                </div>
                <div style={{ marginTop: 8, fontSize: 12, opacity: 0.78, fontWeight: 750 }}>
                  Um clique. Sem cerimônia.
                </div>

                <div style={{ marginTop: 12 }} className="hdud-subtle-divider" />

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 850, fontSize: 12, opacity: 0.92 }}>Minhas memórias publicadas</div>
                  <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                    {memoriesTop5.length ? (
                      memoriesTop5.map((m) => (
                        <button
                          key={`m-top-${m.source_id}`}
                          onClick={() => {
                            const nav = m?.meta?.nav;
                            if (nav) navigate(nav);
                            else openMemory(Number(m.source_id));
                          }}
                          className="hdud-btn hdud-mini-card hdud-rail-item"
                          style={{
                            border: "1px solid var(--hdud-border)",
                            background: "var(--hdud-surface)",
                            borderRadius: 14,
                            padding: 10,
                            textAlign: "left",
                            width: "100%",
                            boxShadow: "none",
                            transition: "transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease",
                          }}
                          title="Abrir memória"
                        >
                          <div style={{ fontWeight: 850, fontSize: 12, lineHeight: 1.2 }}>
                            {clampText(m.title, 70) || "(Memória sem título)"}
                          </div>
                          <div style={{ marginTop: 6, fontSize: 12, opacity: 0.78, fontWeight: 750 }}>
                            {formatRelative(m.date)}
                          </div>
                        </button>
                      ))
                    ) : (
                      <div style={{ padding: 12, borderRadius: 14, border: "1px dashed var(--hdud-border)", opacity: 0.9 }}>
                        <div style={{ fontWeight: 980, marginBottom: 8 }}>Nenhuma memória publicada ainda.</div>
                        <button className="hdud-btn hdud-btn-primary" onClick={() => navigate("/memories")}>
                          Registrar primeira memória
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ marginTop: 14 }} className="hdud-subtle-divider" />

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 850, fontSize: 12, opacity: 0.92 }}>Meus capítulos publicados</div>
                  <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                    {chaptersTop5.length ? (
                      chaptersTop5.map((c) => (
                        <button
                          key={`c-top-${c.source_id}`}
                          onClick={() => {
                            const id = (c?.meta as any)?.chapter_id ?? c.source_id;
                            openChapter(id);
                          }}
                          className="hdud-btn hdud-mini-card hdud-rail-item"
                          style={{
                            border: "1px solid var(--hdud-border)",
                            background: "var(--hdud-surface)",
                            borderRadius: 14,
                            padding: 10,
                            textAlign: "left",
                            width: "100%",
                            boxShadow: "none",
                            transition: "transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease",
                          }}
                          title="Abrir capítulo"
                        >
                          <div style={{ fontWeight: 850, fontSize: 12, lineHeight: 1.2 }}>
                            {clampText(c.title, 70) || "(Capítulo sem título)"}
                          </div>
                          <div style={{ marginTop: 6, fontSize: 12, opacity: 0.78, fontWeight: 750 }}>
                            {formatRelative(c.date)}
                          </div>
                        </button>
                      ))
                    ) : (
                      <div style={{ padding: 12, borderRadius: 14, border: "1px dashed var(--hdud-border)", opacity: 0.9 }}>
                        <div style={{ fontWeight: 980, marginBottom: 8 }}>Seu mapa publicado ainda está vazio.</div>
                        <button className="hdud-btn hdud-btn-primary" onClick={() => navigate("/chapters")}>
                          Criar primeiro capítulo
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div style={miniCard} className="hdud-mini-card">
                <div style={{ fontSize: 13, fontWeight: 980, lineHeight: 1.2, letterSpacing: -0.3 }}>
                  Identidade é ativo.
                  <br />
                  Registro é poder.
                </div>
                <div style={{ marginTop: 8, fontSize: 12, opacity: 0.78, fontWeight: 750 }}>
                  O HDUD trata memória como infraestrutura.
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}