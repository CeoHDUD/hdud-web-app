// C:\HDUD_DATA\hdud-web-app\src\pages\FeedPage.tsx

import React, { useCallback, useEffect, useMemo, useState } from "react";
import HdudFeedCard from "../components/feed/HdudFeedCard";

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

  if (clean.includes("/cdn/memories/") && !clean.includes("variant=")) {
    return `${clean}?variant=feed`;
  }

  if (/\/cdn\/memory-media\/\d+\/memory_\d+\/media_\d+\/(original|thumb)$/i.test(clean)) {
    return clean.replace(/\/(original|thumb)$/i, "/feed");
  }

  return clean;
}

/* =========================
   TYPES
========================= */

type InteractionAuthor = {
  author_id?: number | null;
  author_name?: string | null;
  author_code?: string | null;
  created_at?: string | null;
  content?: string | null;
  share_id?: number | null;
  comment_id?: number | null;
  reaction_id?: number | null;
  shared_to_author_id?: number | null;
  shared_to_author_name?: string | null;
  shared_to_author_code?: string | null;
};

type InteractionPayload = {
  ok?: boolean;
  target_type?: "MEMORY" | "CHAPTER";
  target_id?: number;
  likes?: InteractionAuthor[];
  comments?: InteractionAuthor[];
  shares?: InteractionAuthor[];
  counts?: {
    likes?: number;
    comments?: number;
    shares?: number;
  };
};

type ModalKind = "likes" | "comments" | "shares";

type InteractionModal = {
  open: boolean;
  loading: boolean;
  error: string | null;
  kind: ModalKind;
  title: string;
  sourceType: "MEMORY" | "CHAPTER";
  sourceId: number;
  data: InteractionPayload | null;
};

/* =========================
   HELPERS
========================= */

function n(value: any) {
  const x = Number(value || 0);
  return Number.isFinite(x) ? x : 0;
}

function labelPlural(value: number, one: string, many: string) {
  return value === 1 ? one : many;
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

function formatAuthorName(value?: string | null) {
  const s = String(value || "").trim();
  return s || "Autor";
}

function getModalTitle(kind: ModalKind) {
  if (kind === "likes") return "Quem curtiu";
  if (kind === "comments") return "Comentários";
  return "Quem compartilhou";
}

function getModalItems(data: InteractionPayload | null, kind: ModalKind) {
  if (!data) return [];
  if (kind === "likes") return Array.isArray(data.likes) ? data.likes : [];
  if (kind === "comments") return Array.isArray(data.comments) ? data.comments : [];
  return Array.isArray(data.shares) ? data.shares : [];
}

/* =========================
   COMPONENT
========================= */

export default function FeedPage() {
  const [feed, setFeed] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal] = useState<InteractionModal | null>(null);

  const token = getToken();

  const load = useCallback(async () => {
    if (!token) return;

    setLoading((prev) => (feed.length ? prev : true));
    setRefreshing(true);

    try {
      const res = await fetch(buildUrl("/feed?scope=author&limit=24"), {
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
    } catch (e) {
      console.error(e);
      setFeed([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, feed.length]);

  const openInteractionModal = useCallback(
    async ({
      kind,
      sourceType,
      sourceId,
      title,
    }: {
      kind: ModalKind;
      sourceType: "MEMORY" | "CHAPTER";
      sourceId: number;
      title: string;
    }) => {
      if (!token) return;

      setModal({
        open: true,
        loading: true,
        error: null,
        kind,
        title,
        sourceType,
        sourceId,
        data: null,
      });

      try {
        const params = new URLSearchParams({
          target_type: sourceType,
          target_id: String(sourceId),
        });

        const res = await fetch(buildUrl(`/feed/interactions?${params.toString()}`), {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = (await res.json()) as InteractionPayload;

        if (!res.ok || !data?.ok) {
          throw new Error("Não foi possível carregar as interações desta publicação.");
        }

        setModal({
          open: true,
          loading: false,
          error: null,
          kind,
          title,
          sourceType,
          sourceId,
          data,
        });
      } catch (e: any) {
        setModal({
          open: true,
          loading: false,
          error: e?.message || "Não foi possível carregar as interações desta publicação.",
          kind,
          title,
          sourceType,
          sourceId,
          data: null,
        });
      }
    },
    [token]
  );

  useEffect(() => {
    load();
  }, [load]);

  const cards = useMemo(() => {
    return (feed || []).map((item: any) => {
      const meta = item.meta || {};

      return {
        key: `${item.type}_${item.source_id}`,
        sourceType: item.type?.toUpperCase(),
        sourceId: Number(item.source_id),
        title: item.title,
        content: meta.preview || "",
        createdAt: meta.activity_at || item.date,
        imageUrl: buildImage(item.photoUrl || meta.photo_url || null),
        authorName: item.authorName || meta.author_name || "Autor",
        counts: meta.counts || {
          likes: 0,
          comments: 0,
          shares: 0,
        },
        likedByMe: meta.liked_by_me || false,
        commentsPreview: meta.comments_preview || [],
        isOwner: true,
        isConnection: false,
        isFromNetwork: false,
        social: meta.social || null,
      };
    });
  }, [feed]);

  const summary = useMemo(() => {
    const top = [...cards]
      .map((c) => ({
        ...c,
        score: n(c.counts?.likes) + n(c.counts?.comments) * 2 + n(c.counts?.shares) * 3,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const totals = cards.reduce(
      (acc, c) => ({
        likes: acc.likes + n(c.counts?.likes),
        comments: acc.comments + n(c.counts?.comments),
        shares: acc.shares + n(c.counts?.shares),
      }),
      { likes: 0, comments: 0, shares: 0 }
    );

    return { top, totals };
  }, [cards]);

  const modalItems = getModalItems(modal?.data || null, modal?.kind || "likes");

  return (
    <>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 610px) minmax(250px, 292px)",
          gap: 18,
          alignItems: "start",
          justifyContent: "center",
          width: "100%",
          maxWidth: 930,
          margin: "0 auto",
          boxSizing: "border-box",
          padding: "0",
        }}
      >
        <main style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0, width: "100%", maxWidth: 610 }}>
          <div
            style={{
              padding: "18px 18px 16px",
              borderRadius: 22,
              border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
              background:
                "radial-gradient(420px 160px at 8% 0%, color-mix(in srgb, var(--hdud-accent-bg) 38%, transparent), transparent 72%), linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 98%, #ffffff), color-mix(in srgb, var(--hdud-surface-2) 96%, #ffffff))",
              boxShadow: "0 18px 44px color-mix(in srgb, var(--hdud-shadow-2) 11%, transparent), inset 0 1px 0 rgba(255,255,255,0.34)",
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontWeight: 980, fontSize: 20, letterSpacing: "-0.055em", lineHeight: 1.05 }}>Feed — o presente narrativo</div>

              <div style={{ marginTop: 5, fontSize: 13, opacity: 0.72, fontWeight: 750 }}>Aqui a história humana está viva.</div>
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 8, fontSize: 11, fontWeight: 900, color: "var(--hdud-muted)" }}>
                <span>{cards.length} publicações reais</span>
                <span>•</span>
                <span>{summary.totals.likes + summary.totals.comments + summary.totals.shares} ecos sociais</span>
              </div>
            </div>

            <button className="hdud-btn" onClick={load} disabled={refreshing}>
              {refreshing ? "Atualizando…" : "Atualizar"}
            </button>
          </div>

          {cards.map((c) => (
            <HdudFeedCard
              key={c.key}
              sourceType={c.sourceType}
              sourceId={c.sourceId}
              title={c.title}
              content={c.content}
              createdAt={c.createdAt}
              imageUrl={c.imageUrl}
              authorName={c.authorName}
              counts={c.counts}
              likedByMe={c.likedByMe}
              commentsPreview={c.commentsPreview}
              isOwner={c.isOwner}
              isConnection={c.isConnection}
              isFromNetwork={c.isFromNetwork}
              social={c.social}
              onRefresh={load}
              onOpenLikes={() =>
                openInteractionModal({
                  kind: "likes",
                  sourceType: c.sourceType,
                  sourceId: c.sourceId,
                  title: c.title || "Publicação",
                })
              }
              onOpenComments={() =>
                openInteractionModal({
                  kind: "comments",
                  sourceType: c.sourceType,
                  sourceId: c.sourceId,
                  title: c.title || "Publicação",
                })
              }
              onOpenShares={() =>
                openInteractionModal({
                  kind: "shares",
                  sourceType: c.sourceType,
                  sourceId: c.sourceId,
                  title: c.title || "Publicação",
                })
              }
            />
          ))}

          {!loading && !cards.length && (
            <div
              style={{
                padding: 20,
                borderRadius: 16,
                border: "1px dashed var(--hdud-border)",
                background: "var(--hdud-surface)",
                textAlign: "center",
                fontWeight: 700,
              }}
            >
              Ainda não há publicações no seu Feed.
            </div>
          )}
        </main>

        <aside
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            position: "sticky",
            top: 16,
            width: "100%",
            minWidth: 0,
          }}
        >
          <section
            style={{
              border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 98%, #ffffff), color-mix(in srgb, var(--hdud-surface-2) 96%, #ffffff))",
              borderRadius: 22,
              padding: 15,
              boxShadow: "0 16px 38px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent), inset 0 1px 0 rgba(255,255,255,0.32)",
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: "0.08em", color: "#475569" }}>
              PULSO NARRATIVO
            </div>

            <div style={{ marginTop: 8, display: "grid", gap: 8 }}>
              {summary.top.length ? (
                summary.top.map((item, index) => (
                  <div
                    key={item.key}
                    style={{
                      border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
                      borderRadius: 16,
                      padding: 11,
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 98%, #ffffff), color-mix(in srgb, var(--hdud-surface-2) 94%, #ffffff))",
                      boxShadow: "0 8px 18px color-mix(in srgb, var(--hdud-shadow-1) 7%, transparent)",
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 950, color: "#64748b" }}>
                      #{index + 1} · {item.sourceType === "CHAPTER" ? "Capítulo" : "Memória"}
                    </div>

                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 13,
                        fontWeight: 950,
                        color: "#0f172a",
                        lineHeight: 1.25,
                      }}
                    >
                      {item.title || "Publicação sem título"}
                    </div>

                    <div style={{ marginTop: 6, fontSize: 11, fontWeight: 850, color: "#64748b", lineHeight: 1.35 }}>
                      {n(item.counts?.likes)} {labelPlural(n(item.counts?.likes), "curtida", "curtidas")} ·{" "}
                      {n(item.counts?.comments)} {labelPlural(n(item.counts?.comments), "comentário", "comentários")} ·{" "}
                      {n(item.counts?.shares)} {labelPlural(n(item.counts?.shares), "compartilhamento", "compartilhamentos")}
                    </div>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    border: "1px dashed #dbe3ee",
                    borderRadius: 14,
                    padding: 12,
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    color: "#64748b",
                    lineHeight: 1.45,
                  }}
                >
                  Publique memórias para o pulso real do seu acervo começar a aparecer.
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      {modal?.open ? (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15, 23, 42, 0.36)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
          }}
          onClick={() => setModal(null)}
        >
          <div
            style={{
              width: "min(560px, 96vw)",
              maxHeight: "82vh",
              overflow: "hidden",
              borderRadius: 20,
              border: "1px solid #dbe3ee",
              background: "#ffffff",
              boxShadow: "0 24px 70px rgba(15, 23, 42, 0.24)",
              display: "flex",
              flexDirection: "column",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: "16px 18px",
                borderBottom: "1px solid #eef2f7",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 950, color: "#0f172a" }}>{getModalTitle(modal.kind)}</div>
                <div
                  style={{
                    marginTop: 4,
                    fontSize: 13,
                    fontWeight: 750,
                    color: "#64748b",
                    lineHeight: 1.4,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {modal.title}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModal(null)}
                style={{
                  appearance: "none",
                  border: "1px solid #dbe3ee",
                  background: "#ffffff",
                  borderRadius: 12,
                  width: 38,
                  height: 38,
                  cursor: "pointer",
                  fontWeight: 950,
                  color: "#334155",
                }}
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <div style={{ padding: 14, overflow: "auto" }}>
              {modal.loading ? (
                <div style={{ padding: 20, fontWeight: 850, color: "#64748b", textAlign: "center" }}>
                  Carregando interações…
                </div>
              ) : modal.error ? (
                <div
                  style={{
                    border: "1px solid #fecaca",
                    background: "#fef2f2",
                    borderRadius: 14,
                    padding: 14,
                    color: "#991b1b",
                    fontWeight: 850,
                    lineHeight: 1.45,
                  }}
                >
                  {modal.error}
                </div>
              ) : modalItems.length ? (
                <div style={{ display: "grid", gap: 10 }}>
                  {modalItems.map((item, index) => (
                    <div
                      key={`${modal.kind}-${item.author_id || index}-${item.created_at || index}`}
                      style={{
                        border: "1px solid #e7ebf2",
                        background: "#f8fafc",
                        borderRadius: 14,
                        padding: 12,
                        display: "grid",
                        gap: 5,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 999,
                            border: "1px solid #dbe3ee",
                            background: "#ffffff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 12,
                            fontWeight: 950,
                            color: "#0f172a",
                          }}
                        >
                          {formatAuthorName(item.author_name).slice(0, 2).toUpperCase()}
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 14, fontWeight: 950, color: "#0f172a" }}>
                            {formatAuthorName(item.author_name)}
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 750, color: "#64748b" }}>
                            {formatRelativePtBR(item.created_at)}
                          </div>
                        </div>
                      </div>

                      {modal.kind === "comments" && item.content ? (
                        <div style={{ marginLeft: 46, fontSize: 13, color: "#334155", lineHeight: 1.45, fontWeight: 650 }}>
                          {item.content}
                        </div>
                      ) : null}

                      {modal.kind === "shares" ? (
                        <div style={{ marginLeft: 46, fontSize: 12, color: "#64748b", lineHeight: 1.45, fontWeight: 750 }}>
                          {item.shared_to_author_name
                            ? `Compartilhado para ${item.shared_to_author_name}`
                            : "Compartilhamento registrado. Destino não informado neste modelo."}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    border: "1px dashed #dbe3ee",
                    background: "#f8fafc",
                    borderRadius: 14,
                    padding: 18,
                    color: "#64748b",
                    textAlign: "center",
                    fontWeight: 850,
                    lineHeight: 1.45,
                  }}
                >
                  Ainda não há registros para esta interação.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
