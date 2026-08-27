// C:\HDUD_DATA\hdud-web-app\src\pages\FeedPage.tsx

import React, { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import HdudFeedCard from "../components/feed/HdudFeedCard";
import {
  EditorialPanel,
  EditorialSection,
} from "../components/hes";

/* =========================
   TOKEN
========================= */

function getToken(): string | null {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("token")
  );
}

/* =========================
   API
========================= */

function apiBase() {
  return "/api";
}

function buildUrl(path: string) {
  return `${apiBase()}${path}`;
}

/* =========================
   IMAGE
========================= */

function buildImage(url?: string | null) {
  if (!url) return null;

  const clean = String(url).trim();
  if (!clean) return null;

  if (clean.includes("/cdn/memories/")) {
    return clean.replace(/[?&]variant=[^&#]*/i, "").replace(/[?&]$/, "").replace("?&", "?");
  }

  if (/\/cdn\/memory-media\/\d+\/memory_\d+\/media_\d+\/(feed|thumb)$/i.test(clean)) {
    return clean.replace(/\/(feed|thumb)$/i, "/original");
  }

  return clean;
}

/* =========================
   TYPES
========================= */

type SourceType = "MEMORY" | "CHAPTER" | "BOOK";
type FeedFilter = "ALL" | SourceType;

type Counts = {
  likes?: number;
  comments?: number;
  shares?: number;
};

type FeedCardModel = {
  key: string;
  sourceType: SourceType;
  sourceId: number;
  title: string;
  content: string;
  createdAt: string | null;
  imageUrl: string | null;
  authorId: number | null;
  authorName: string;
  counts: Counts;
  likedByMe: boolean;
  commentsPreview: any[];
  isOwner: boolean;
  isConnection: boolean;
  isFromNetwork: boolean;
  social: any;
  chapterDetail: { body: string; memories: any[] } | null;
};

/* =========================
   HELPERS
========================= */

function n(value: any) {
  const x = Number(value || 0);
  return Number.isFinite(x) ? x : 0;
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

function labelByType(type: SourceType) {
  if (type === "CHAPTER") return "Capítulo";
  if (type === "BOOK") return "Livro";
  return "Memória";
}

function pluralLabelByFilter(type: FeedFilter) {
  if (type === "CHAPTER") return "Capítulos";
  if (type === "BOOK") return "Livros";
  if (type === "MEMORY") return "Memórias";
  return "Tudo";
}

function emptyLabelByFilter(type: FeedFilter) {
  if (type === "CHAPTER") return "capítulo publicado";
  if (type === "BOOK") return "livro publicado";
  if (type === "MEMORY") return "memória publicada";
  return "publicação";
}

function iconByType(type: SourceType) {
  if (type === "CHAPTER") return "▤";
  if (type === "BOOK") return "▥";
  return "▧";
}

function scoreCard(card: FeedCardModel) {
  return n(card.counts?.likes) + n(card.counts?.comments) * 2 + n(card.counts?.shares) * 3;
}

function interactionLine(counts: Counts) {
  const likes = n(counts.likes);
  const comments = n(counts.comments);
  const shares = n(counts.shares);
  const total = likes + comments + shares;

  if (total <= 0) return "Ainda sem ecos sociais.";

  return `${likes} curtidas · ${comments} comentários · ${shares} compartilhamentos`;
}

function normalizeSourceType(value: any, item?: any): SourceType {
  const s = String(value || "").trim().toUpperCase();
  const meta = item?.meta || {};

  // O contrato pode variar entre type/item_type/meta.type.
  // Os identificadores são a última fonte de verdade para impedir
  // que um capítulo seja normalizado silenciosamente como memória.
  if (
    s === "CHAPTER" ||
    s === "CAPÍTULO" ||
    s === "CAPITULO" ||
    Number(item?.chapter_id || meta?.chapter_id || 0) > 0
  ) return "CHAPTER";

  if (
    s === "BOOK" ||
    s === "LIVRO" ||
    Number(item?.book_id || meta?.book_id || 0) > 0
  ) return "BOOK";

  return "MEMORY";
}

function getActivityAt(item: any) {
  const meta = item?.meta || {};
  return (
    meta.published_at ||
    meta.activity_at ||
    item?.published_at ||
    item?.publishedAt ||
    item?.activity_at ||
    item?.date ||
    item?.created_at ||
    null
  );
}

function normalizeFeedItem(item: any): FeedCardModel {
  const meta = item?.meta || {};
  const sourceType = normalizeSourceType(item?.type || item?.item_type || meta?.type, item);
  const sourceId = Number(item?.source_id || item?.sourceId || item?.memory_id || item?.chapter_id || item?.book_id || item?.id || 0);
  const createdAt = getActivityAt(item);

  return {
    key: `${sourceType}_${sourceId}_${createdAt || "no-date"}`,
    sourceType,
    sourceId,
    title: String(item?.title || meta?.title || "Publicação sem título"),
    content: String(item?.content || meta?.content || item?.body || meta?.body || item?.summary || meta?.summary || item?.preview || meta?.preview || ""),
    createdAt,
    imageUrl: buildImage(item?.photoUrl || item?.photo_url || meta?.photo_url || meta?.image_url || meta?.media?.feed_url || null),
    authorId: Number(item?.authorId || item?.author_id || meta?.author_id || 0) || null,
    authorName: item?.authorName || item?.author_name || meta?.author_name || "Autor",
    counts: meta?.counts || item?.counts || {
      likes: 0,
      comments: 0,
      shares: 0,
    },
    likedByMe: Boolean(meta?.liked_by_me || item?.liked_by_me),
    commentsPreview: Array.isArray(meta?.comments_preview) ? meta.comments_preview : Array.isArray(item?.comments_preview) ? item.comments_preview : [],
    isOwner: Boolean(item?.isOwner ?? item?.is_owner ?? true),
    isConnection: Boolean(item?.isConnection ?? item?.is_connection ?? false),
    isFromNetwork: Boolean(item?.isFromNetwork ?? item?.is_from_network ?? false),
    social: meta?.social || item?.social || null,
    chapterDetail:
      sourceType === "CHAPTER"
        ? {
            body: String(meta?.chapter_body || item?.chapter_body || item?.body || meta?.body || ""),
            memories: Array.isArray(meta?.chapter_memories)
              ? meta.chapter_memories
              : Array.isArray(item?.chapter_memories)
                ? item.chapter_memories
                : [],
          }
        : null,
  };
}

/* =========================
   FEED SUPPORT UI
========================= */

function FeedToolbar({
  active,
  counts,
  refreshing = false,
  onChange,
  onRefresh,
  mode = "author",
}: {
  active: FeedFilter;
  counts: Record<FeedFilter, number>;
  refreshing?: boolean;
  onChange: (value: FeedFilter) => void;
  onRefresh?: () => Promise<void> | void;
  mode?: FeedPageMode;
}) {
  const items: FeedFilter[] = ["ALL", "MEMORY", "CHAPTER", "BOOK"];

  return (
    <EditorialPanel variant="soft" radius={24} padding="12px">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ color: "var(--hdud-text)", fontSize: 14, fontWeight: 980, letterSpacing: "-0.03em" }}>
            {mode === "network" ? "Mesa editorial do Dashboard" : mode === "profile" ? "Publicações deste autor" : "Mesa editorial do Feed"}
          </div>
          <div style={{ marginTop: 3, color: "var(--hdud-muted)", fontSize: 12, fontWeight: 800 }}>
            {mode === "network"
              ? "Publicações e ecos reais das suas conexões, no mesmo padrão editorial do Feed."
              : mode === "profile"
                ? "Memórias, capítulos e livros que este autor tornou públicos."
                : "Suas memórias e capítulos publicados, com reações e comentários reais."}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
          {items.map((item) => {
            const selected = active === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onChange(item)}
                style={{
                  appearance: "none",
                  border: selected
                    ? "1px solid color-mix(in srgb, var(--hdud-tone-accent) 34%, var(--hdud-border))"
                    : "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
                  background: selected
                    ? "linear-gradient(180deg, var(--hdud-tone-accent-soft), var(--hdud-tone-accent-soft-2))"
                    : "var(--hdud-tone-page-bg)",
                  color: selected ? "var(--hdud-tone-accent-text)" : "var(--hdud-text)",
                  borderRadius: 999,
                  padding: "10px 13px",
                  fontSize: 12,
                  fontWeight: 950,
                  cursor: "pointer",
                  boxShadow: selected ? "inset 0 1px 0 rgba(255,255,255,0.68)" : "none",
                }}
              >
                {pluralLabelByFilter(item)} · {counts[item]}
              </button>
            );
          })}

          {onRefresh ? (
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={refreshing}
              style={{
                appearance: "none",
                border: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
                background: "var(--hdud-tone-page-bg)",
                color: "var(--hdud-text)",
                borderRadius: 999,
                padding: "10px 14px",
                fontSize: 12,
                fontWeight: 950,
                cursor: refreshing ? "default" : "pointer",
                opacity: refreshing ? 0.72 : 1,
              }}
            >
              {refreshing ? "Atualizando…" : "↻ Atualizar"}
            </button>
          ) : null}
        </div>
      </div>
    </EditorialPanel>
  );
}

function PresenceIcon({ type }: { type: SourceType }) {
  return (
    <div
      aria-hidden
      style={{
        width: 54,
        height: 54,
        minWidth: 54,
        borderRadius: 999,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(circle at 35% 24%, color-mix(in srgb, var(--hdud-accent-bg) 86%, var(--hdud-surface)), transparent 70%), linear-gradient(180deg, color-mix(in srgb, var(--hdud-success-bg) 80%, var(--hdud-surface)), color-mix(in srgb, var(--hdud-surface) 96%, var(--hdud-surface)))",
        border: "1px solid color-mix(in srgb, var(--hdud-success-border) 72%, var(--hdud-border))",
        color: "var(--hdud-tone-accent-text)",
        fontSize: 24,
        fontWeight: 950,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.82), 0 12px 22px color-mix(in srgb, var(--hdud-shadow-1) 9%, transparent)",
      }}
    >
      {iconByType(type)}
    </div>
  );
}

function PresenceRow({
  label,
  item,
  fallback,
}: {
  label: string;
  item?: FeedCardModel | null;
  fallback: string;
}) {
  if (!item) {
    return (
      <EditorialPanel variant="empty" radius={18} padding={16}>
        <div style={{ color: "var(--hdud-muted)", fontSize: 13, fontWeight: 850, lineHeight: 1.45 }}>
          {fallback}
        </div>
      </EditorialPanel>
    );
  }

  return (
    <EditorialPanel variant="soft" radius={20} padding="14px 14px">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "auto minmax(0, 1fr) auto",
          gap: 14,
          alignItems: "center",
        }}
      >
        <PresenceIcon type={item.sourceType} />

        <div style={{ minWidth: 0 }}>
          <div style={{ color: "var(--hdud-muted)", fontSize: 12, fontWeight: 850 }}>{label}</div>

          <div
            style={{
              marginTop: 4,
              color: "var(--hdud-text)",
              fontSize: 14,
              fontWeight: 980,
              lineHeight: 1.22,
              letterSpacing: "-0.02em",
              whiteSpace: "normal",
            }}
            title={item.title}
          >
            {item.title || `${labelByType(item.sourceType)} publicada`}
          </div>

          <div style={{ marginTop: 6, color: "var(--hdud-muted)", fontSize: 12, fontWeight: 800 }}>
            Publicado {formatRelativePtBR(item.createdAt)}
          </div>
        </div>

        <div aria-hidden style={{ color: "color-mix(in srgb, var(--hdud-text) 72%, transparent)", fontSize: 26, lineHeight: 1, fontWeight: 650 }}>
          ›
        </div>
      </div>
    </EditorialPanel>
  );
}

function PulseRow({ item, index }: { item: FeedCardModel; index: number }) {
  return (
    <EditorialPanel variant="soft" radius={18} padding="13px 14px">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) auto",
          gap: 10,
          alignItems: "center",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ color: "var(--hdud-muted)", fontSize: 11, fontWeight: 950 }}>
            #{index + 1} · {labelByType(item.sourceType)}
          </div>

          <div
            style={{
              marginTop: 6,
              color: "var(--hdud-text)",
              fontSize: 14,
              fontWeight: 980,
              lineHeight: 1.22,
              whiteSpace: "normal",
            }}
            title={item.title}
          >
            {item.title || "Publicação sem título"}
          </div>

          <div style={{ marginTop: 7, color: "var(--hdud-muted)", fontSize: 11, fontWeight: 850, lineHeight: 1.35 }}>
            {interactionLine(item.counts)}
          </div>
        </div>

        <div aria-hidden style={{ color: "color-mix(in srgb, var(--hdud-text) 72%, transparent)", fontSize: 24, fontWeight: 650 }}>
          ›
        </div>
      </div>
    </EditorialPanel>
  );
}

function EditorialNote({ title, body }: { title: string; body: string }) {
  return (
    <EditorialPanel variant="soft" radius={22} padding="16px 16px">
      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ color: "var(--hdud-text)", fontSize: 13, fontWeight: 980, letterSpacing: "-0.02em" }}>{title}</div>
        <div style={{ color: "var(--hdud-muted)", fontSize: 13, fontWeight: 800, lineHeight: 1.48 }}>{body}</div>
      </div>
    </EditorialPanel>
  );
}

function FeedSkeleton() {
  return (
    <EditorialPanel variant="empty" radius={24} padding={24}>
      <div style={{ display: "grid", gap: 14 }}>
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            style={{
              height: item === 0 ? 24 : 16,
              maxWidth: item === 0 ? 360 : item === 1 ? 520 : 440,
              borderRadius: 999,
              background: "linear-gradient(90deg, color-mix(in srgb, var(--hdud-border) 52%, transparent), color-mix(in srgb, var(--hdud-surface) 88%, transparent), color-mix(in srgb, var(--hdud-border) 44%, transparent))",
            }}
          />
        ))}
        <div style={{ color: "var(--hdud-muted)", fontSize: 13, fontWeight: 850, marginTop: 4 }}>
          Carregando publicações reais…
        </div>
      </div>
    </EditorialPanel>
  );
}

/* =========================
   COMPONENT
========================= */

export type FeedPageMode = "author" | "network" | "profile";

export type ProfileFeedHeaderContext = {
  activeFilter: FeedFilter;
  counts: Record<FeedFilter, number>;
  refreshing: boolean;
  setActiveFilter: (value: FeedFilter) => void;
  refresh: () => Promise<void> | void;
};

type FeedPageProps = {
  mode?: FeedPageMode;
  targetAuthorId?: number | null;
  renderProfileHeader?: (context: ProfileFeedHeaderContext) => ReactNode;
};

function getCurrentAuthorId(): number | null {
  const raw = localStorage.getItem("author_id") || localStorage.getItem("HDUD_AUTHOR_ID");
  const value = Number(raw || 0);
  return Number.isInteger(value) && value > 0 ? value : null;
}

export default function FeedPage({ mode = "author", targetAuthorId = null, renderProfileHeader }: FeedPageProps) {
  const [feed, setFeed] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>("ALL");
  const [networkLimit, setNetworkLimit] = useState(20);
  const [networkHasMore, setNetworkHasMore] = useState(false);
  const token = getToken();
  const navigate = useNavigate();
  const currentAuthorId = getCurrentAuthorId();
  const [dashboardRailTarget, setDashboardRailTarget] = useState<HTMLElement | null>(null);

  const load = useCallback(async () => {
    if (!token) return;

    setLoading((prev) => (feed.length ? prev : true));
    setRefreshing(true);

    try {
      const scope = mode === "network" ? "dashboard" : mode === "profile" ? "author_profile" : "author";
      const requestLimit = mode === "network" ? networkLimit : 36;
      const targetQuery = mode === "profile" && targetAuthorId ? `&author_id=${encodeURIComponent(String(targetAuthorId))}` : "";
      const res = await fetch(buildUrl(`/feed?scope=${scope}&limit=${requestLimit}${targetQuery}`), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (Array.isArray(data?.items)) {
        setFeed(data.items);
      } else if (Array.isArray(data?.legacy?.items)) {
        setFeed(data.legacy.items);
      } else {
        setFeed([]);
      }

      if (mode === "network") {
        setNetworkHasMore(Boolean(data?.meta?.has_more));
      }
    } catch (e) {
      console.error(e);
      setFeed([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, mode, networkLimit, targetAuthorId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (mode !== "network") return;
    setNetworkLimit(20);
    setNetworkHasMore(false);
  }, [mode]);

  useEffect(() => {
    if (mode !== "network") {
      setDashboardRailTarget(null);
      return;
    }

    const resolveTarget = () => {
      setDashboardRailTarget(document.getElementById("hdud-dashboard-editorial-rail-slot"));
    };

    resolveTarget();
    const frame = window.requestAnimationFrame(resolveTarget);
    return () => window.cancelAnimationFrame(frame);
  }, [mode]);


  const cards = useMemo(() => {
    return (feed || [])
      .map(normalizeFeedItem)
      .filter((item) => item.sourceId > 0)
      .sort((a, b) => {
        const bm = safeDateMs(b.createdAt) || 0;
        const am = safeDateMs(a.createdAt) || 0;
        return bm - am;
      });
  }, [feed]);

  const filteredCards = useMemo(() => {
    if (activeFilter === "ALL") return cards;
    return cards.filter((card) => card.sourceType === activeFilter);
  }, [cards, activeFilter]);

  const filterCounts = useMemo<Record<FeedFilter, number>>(
    () => ({
      ALL: cards.length,
      MEMORY: cards.filter((c) => c.sourceType === "MEMORY").length,
      CHAPTER: cards.filter((c) => c.sourceType === "CHAPTER").length,
      BOOK: cards.filter((c) => c.sourceType === "BOOK").length,
    }),
    [cards]
  );

  const summary = useMemo(() => {
    const totals = cards.reduce(
      (acc, c) => ({
        likes: acc.likes + n(c.counts?.likes),
        comments: acc.comments + n(c.counts?.comments),
        shares: acc.shares + n(c.counts?.shares),
      }),
      { likes: 0, comments: 0, shares: 0 }
    );

    const top = [...cards]
      .map((c) => ({
        ...c,
        score: scoreCard(c),
      }))
      .sort((a, b) => b.score - a.score || (safeDateMs(b.createdAt) || 0) - (safeDateMs(a.createdAt) || 0))
      .slice(0, 3);

    const lastMemory = cards.find((c) => c.sourceType === "MEMORY") || null;
    const lastChapter = cards.find((c) => c.sourceType === "CHAPTER") || null;
    const lastBook = cards.find((c) => c.sourceType === "BOOK") || null;
    const lastPublication = cards[0] || null;

    return { totals, top, lastMemory, lastChapter, lastBook, lastPublication };
  }, [cards]);

  const activeLabel = pluralLabelByFilter(activeFilter);

  const aside = mode === "network" ? (
    <div
      data-hdud-feed-aside-flow="network-compact"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 0,
        minWidth: 0,
      }}
    >
      <EditorialSection title="Mais ecoadas">
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {summary.top.length ? (
            summary.top.map((item, index) => <PulseRow key={`${item.key}-${index}`} item={item} index={index} />)
          ) : (
            <EditorialPanel variant="empty" radius={18} padding={16}>
              <div style={{ color: "var(--hdud-muted)", fontSize: 13, fontWeight: 850, lineHeight: 1.45 }}>
                As publicações mais ecoadas aparecerão aqui quando houver interação real.
              </div>
            </EditorialPanel>
          )}
        </div>
      </EditorialSection>
    </div>
  ) : (
    <div
      data-hdud-feed-aside-flow="normal"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 0,
        minWidth: 0,
      }}
    >
      <EditorialSection title="IA Editorial">
        <EditorialNote
          title="Leitura do momento narrativo"
          body={
            cards.length
              ? `O Feed possui ${cards.length} publicações reais do autor. A curadoria visual está filtrada em ${activeLabel.toLowerCase()}.`
              : "O Feed ainda está em silêncio. Quando o autor publicar memórias ou capítulos, este painel passa a refletir atividade real."
          }
        />
      </EditorialSection>

      <EditorialSection title="Presença viva">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <PresenceRow
            label="Última publicação"
            item={summary.lastPublication}
            fallback="A última publicação real aparecerá aqui como página viva."
          />
          <PresenceRow
            label="Última memória"
            item={summary.lastMemory}
            fallback="Quando uma memória for publicada, ela aparecerá aqui como presença viva."
          />
          <PresenceRow
            label="Último capítulo"
            item={summary.lastChapter}
            fallback="Quando um capítulo for publicado, ele aparecerá aqui como continuidade narrativa."
          />
          <PresenceRow
            label="Último livro"
            item={summary.lastBook}
            fallback="Quando um livro entrar no ecossistema, ele aparecerá aqui como legado em movimento."
          />
        </div>
      </EditorialSection>

      <EditorialSection title="Ritmo editorial">
        <EditorialPanel>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
            <MetricBox value={summary.totals.likes} label="Curtidas" />
            <MetricBox value={summary.totals.comments} label="Comentários" />
            <MetricBox value={summary.totals.shares} label="Compart." />
          </div>
        </EditorialPanel>
      </EditorialSection>

      <EditorialSection title="Mais ecoadas">
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {summary.top.length ? (
            summary.top.map((item, index) => <PulseRow key={`${item.key}-${index}`} item={item} index={index} />)
          ) : (
            <EditorialPanel variant="empty" radius={18} padding={16}>
              <div style={{ color: "var(--hdud-muted)", fontSize: 13, fontWeight: 850, lineHeight: 1.45 }}>
                As publicações mais ecoadas aparecerão aqui quando houver interação real.
              </div>
            </EditorialPanel>
          )}
        </div>
      </EditorialSection>
    </div>
  );

  return (
    <div
      data-hdud-feed-hes-completion="004.6.5"
      data-hdud-feed-scroll="single-page-flow"
      style={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: mode === "network" || mode === "profile" ? "minmax(0, 1fr)" : "minmax(0, 1fr) minmax(320px, 0.58fr)",
        gap: 28,
        alignItems: "start",
      }}
    >
      <style>{`
        @media (max-width: 1180px) {
          [data-hdud-feed-hes-completion="004.6.5"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      <main style={{ minWidth: 0, display: "grid", gap: 20 }}>
        {mode === "profile" && renderProfileHeader ? (
          renderProfileHeader({
            activeFilter,
            counts: filterCounts,
            refreshing,
            setActiveFilter,
            refresh: load,
          })
        ) : mode !== "network" ? (
          <EditorialSection>
            <FeedToolbar active={activeFilter} counts={filterCounts} refreshing={refreshing} onChange={setActiveFilter} onRefresh={load} mode={mode} />
          </EditorialSection>
        ) : null}

        <EditorialSection title={mode === "network" || mode === "profile" ? undefined : "Publicações editoriais"}>
        <div style={{ display: "grid", gap: 22 }}>
          {filteredCards.map((c) => (
            <HdudFeedCard
              key={c.key}
              sourceType={c.sourceType}
              sourceId={c.sourceId}
              title={c.title}
              content={c.content}
              createdAt={c.createdAt || undefined}
              imageUrl={c.imageUrl}
              authorId={c.authorId || undefined}
              authorName={c.authorName}
              onAuthorClick={c.authorId ? () => navigate(`/authors/${c.authorId}`) : undefined}
              counts={c.counts}
              likedByMe={c.likedByMe}
              commentsPreview={c.commentsPreview}
              isOwner={mode === "profile" ? Boolean(currentAuthorId && c.authorId === currentAuthorId) : c.isOwner}
              isConnection={mode === "profile" ? false : c.isConnection}
              isFromNetwork={mode === "profile" ? false : c.isFromNetwork}
              social={c.social}
              initialChapterDetail={c.chapterDetail}
              onRefresh={load}
            />
          ))}

          {loading ? <FeedSkeleton /> : null}

          {mode === "network" && networkHasMore ? (
            <div style={{ display: "grid", placeItems: "center", padding: "4px 0 8px" }}>
              <button
                type="button"
                onClick={() => setNetworkLimit((current) => current + 20)}
                disabled={refreshing || loading}
                style={{
                  appearance: "none",
                  border: "1px solid color-mix(in srgb, var(--hdud-border) 76%, transparent)",
                  background: "var(--hdud-tone-page-bg)",
                  color: "var(--hdud-text)",
                  borderRadius: 999,
                  padding: "11px 18px",
                  fontSize: 12,
                  fontWeight: 950,
                  cursor: refreshing || loading ? "default" : "pointer",
                  opacity: refreshing || loading ? 0.7 : 1,
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6)",
                }}
              >
                {refreshing || loading ? "Carregando mais publicações…" : "Carregar mais 20 publicações"}
              </button>
            </div>
          ) : null}

          {!loading && !filteredCards.length ? (
            <EditorialPanel variant="empty" radius={24} padding={28}>
              <div
                style={{
                  maxWidth: 620,
                  margin: "0 auto",
                  textAlign: "center",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ color: "var(--hdud-text)", fontSize: 22, fontWeight: 980, letterSpacing: "-0.05em" }}>
                  {mode === "network" ? "Sua rede ainda está em silêncio." : mode === "profile" ? "Esta trajetória pública ainda está em silêncio." : "O Feed ainda está em silêncio."}
                </div>
                <div
                  style={{
                    fontWeight: 820,
                    color: "var(--hdud-muted)",
                    lineHeight: 1.55,
                    fontSize: 14,
                  }}
                >
                  {mode === "network"
                    ? `Ainda não há ${emptyLabelByFilter(activeFilter)} das suas conexões neste recorte.`
                    : mode === "profile"
                      ? `Este autor ainda não possui ${emptyLabelByFilter(activeFilter)} disponível publicamente neste recorte.`
                      : `Ainda não há ${emptyLabelByFilter(activeFilter)} neste recorte. Publique uma memória ou capítulo para o presente narrativo começar a existir.`}
                </div>
              </div>
            </EditorialPanel>
          ) : null}
        </div>
        </EditorialSection>
      </main>

      {mode === "author" ? (
        <aside style={{ minWidth: 0 }}>
          {aside}
        </aside>
      ) : null}

      {mode === "network" && dashboardRailTarget
        ? createPortal(aside, dashboardRailTarget)
        : null}
    </div>
  );
}

function MetricBox({ value, label }: { value: number; label: string }) {
  const boxStyle: CSSProperties = {
    border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
    borderRadius: 18,
    padding: "13px 10px",
    background: "var(--hdud-tone-page-bg)",
    textAlign: "center",
  };

  return (
    <div style={boxStyle}>
      <div style={{ fontSize: 20, fontWeight: 980, lineHeight: 1, color: "var(--hdud-text)" }}>{value}</div>
      <div style={{ marginTop: 6, fontSize: 11, fontWeight: 850, color: "var(--hdud-muted)" }}>{label}</div>
    </div>
  );
}
