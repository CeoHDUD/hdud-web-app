import React, { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import FeedPage, { type ProfileFeedHeaderContext } from "./FeedPage";
import { EditorialPanel } from "../components/hes";
import FollowersDialog from "../components/network/FollowersDialog";
import FollowingDialog from "../components/network/FollowingDialog";

type PublicAuthorProfile = {
  author_id: number;
  name_public?: string | null;
  bio_short?: string | null;
  location?: string | null;
  avatar_url?: string | null;
  followers?: number | null;
  following?: number | null;
};

type ProfileFilter = "ALL" | "MEMORY" | "CHAPTER" | "BOOK";

function getToken(): string | null {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("token")
  );
}

function initials(value?: string | null) {
  const parts = String(value || "Autor")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() || "").join("") || "HD";
}

function buildAvatarUrl(value?: string | null, authorId?: number | null) {
  const raw = String(value || "").trim();
  if (raw) return raw;
  return authorId ? `/cdn/avatars/${authorId}/avatar` : null;
}

function filterLabel(value: ProfileFilter) {
  if (value === "MEMORY") return "Memórias";
  if (value === "CHAPTER") return "Capítulos";
  if (value === "BOOK") return "Livros";
  return "Tudo";
}

function metricLabel(value: ProfileFilter) {
  if (value === "MEMORY") return "Memórias";
  if (value === "CHAPTER") return "Capítulos";
  if (value === "BOOK") return "Livros";
  return "Publicações";
}

function formatMetric(value?: number | null) {
  const n = Number(value || 0);
  if (!Number.isFinite(n) || n < 0) return "0";
  return new Intl.NumberFormat("pt-BR").format(Math.trunc(n));
}

export default function AuthorProfilePage() {
  const params = useParams();
  const navigate = useNavigate();
  const authorId = Number(params.authorId || 0);
  const validAuthorId = Number.isInteger(authorId) && authorId > 0;
  const [profile, setProfile] = useState<PublicAuthorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [networkDialog, setNetworkDialog] = useState<"followers" | "following" | null>(null);

  useEffect(() => {
    if (!validAuthorId) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    let cancelled = false;
    const token = getToken();

    (async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await fetch(`/api/authors/${authorId}/profile`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setProfile(data);
      } catch (error) {
        console.error("[AuthorProfilePage] Falha ao carregar perfil público", error);
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authorId, validAuthorId]);

  useEffect(() => setAvatarFailed(false), [authorId, profile?.avatar_url]);

  const displayName = String(profile?.name_public || "Autor HDUD").trim() || "Autor HDUD";
  const avatarUrl = useMemo(
    () => buildAvatarUrl(profile?.avatar_url, validAuthorId ? authorId : null),
    [profile?.avatar_url, authorId, validAuthorId]
  );

  const avatarStyle: CSSProperties = {
    width: 78,
    height: 78,
    borderRadius: "50%",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 70%, transparent)",
    background: "var(--hdud-tone-panel-bg)",
    display: "grid",
    placeItems: "center",
    overflow: "hidden",
    flex: "0 0 auto",
    color: "var(--hdud-text)",
    fontSize: 19,
    fontWeight: 950,
    letterSpacing: "0.05em",
  };

  if (loading) {
    return (
      <EditorialPanel variant="soft" radius={28} padding={30}>
        <div style={{ color: "var(--hdud-muted)", fontWeight: 850 }}>Abrindo a trajetória deste autor…</div>
      </EditorialPanel>
    );
  }

  if (notFound || !validAuthorId || !profile) {
    return (
      <EditorialPanel variant="empty" radius={28} padding={30}>
        <div style={{ display: "grid", gap: 14, maxWidth: 620 }}>
          <div style={{ color: "var(--hdud-text)", fontSize: 24, fontWeight: 970, letterSpacing: "-0.045em" }}>
            Esta trajetória não está disponível.
          </div>
          <div style={{ color: "var(--hdud-muted)", lineHeight: 1.6, fontWeight: 760 }}>
            O autor pode não existir ou o perfil não pôde ser carregado agora.
          </div>
          <div>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              style={{ border: 0, background: "transparent", color: "var(--hdud-tone-accent-text)", fontWeight: 950, cursor: "pointer", padding: 0 }}
            >
              Voltar ao Dashboard
            </button>
          </div>
        </div>
      </EditorialPanel>
    );
  }

  const renderProfileHeader = ({
    activeFilter,
    counts,
    refreshing,
    setActiveFilter,
    refresh,
  }: ProfileFeedHeaderContext) => {
    const filters: ProfileFilter[] = ["ALL", "MEMORY", "CHAPTER", "BOOK"];

    return (
      <EditorialPanel variant="soft" radius={28} padding="20px 24px">
        <div
          data-hdud-public-profile-hero="v3"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto",
            gap: 28,
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18, minWidth: 0 }}>
            <div style={avatarStyle} aria-label={`Avatar de ${displayName}`}>
              {avatarUrl && !avatarFailed ? (
                <img
                  src={avatarUrl}
                  alt={`Avatar de ${displayName}`}
                  onError={() => setAvatarFailed(true)}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              ) : (
                initials(displayName)
              )}
            </div>

            <div style={{ minWidth: 0, display: "grid", gap: 5 }}>
              <div style={{ color: "var(--hdud-muted)", fontSize: 10, fontWeight: 950, letterSpacing: "0.13em", textTransform: "uppercase" }}>
                Trajetória pública
              </div>
              <h1 style={{ margin: 0, color: "var(--hdud-text)", fontSize: "clamp(28px, 3.1vw, 42px)", lineHeight: 1, letterSpacing: "-0.055em", fontWeight: 980 }}>
                {displayName}
              </h1>
              {profile.bio_short ? (
                <div style={{ color: "var(--hdud-text)", opacity: 0.82, fontSize: 14, lineHeight: 1.45, maxWidth: 680 }}>
                  {profile.bio_short}
                </div>
              ) : null}
              {profile.location ? (
                <div style={{ color: "var(--hdud-muted)", fontSize: 12, fontWeight: 800 }}>{profile.location}</div>
              ) : null}
            </div>
          </div>

          <div
            data-hdud-public-profile-metrics="v3"
            style={{
              width: "min(100%, 520px)",
              display: "grid",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                border: "1px solid color-mix(in srgb, var(--hdud-border) 70%, transparent)",
                borderRadius: 16,
                overflow: "hidden",
                background: "color-mix(in srgb, var(--hdud-surface) 72%, transparent)",
              }}
            >
              {[
                { value: formatMetric(profile.followers), label: "Seguidores", dialog: "followers" as const },
                { value: formatMetric(profile.following), label: "Seguindo", dialog: "following" as const },
                { value: formatMetric(counts.ALL), label: "Publicações", dialog: null },
              ].map((metric, index) => {
                const interactive = Boolean(metric.dialog);
                const content = (
                  <>
                    <div style={{ color: "var(--hdud-text)", fontSize: 19, lineHeight: 1, fontWeight: 980, letterSpacing: "-0.04em" }}>
                      {metric.value}
                    </div>
                    <div style={{ marginTop: 5, color: interactive ? "var(--hdud-tone-accent-text)" : "var(--hdud-muted)", fontSize: 10, fontWeight: 900, letterSpacing: "0.02em" }}>
                      {metric.label}
                    </div>
                  </>
                );

                return interactive ? (
                  <button
                    key={metric.label}
                    type="button"
                    onClick={() => setNetworkDialog(metric.dialog)}
                    aria-label={`Abrir ${metric.label.toLowerCase()} de ${displayName}`}
                    style={{
                      minWidth: 0,
                      textAlign: "center",
                      padding: "10px 12px",
                      border: 0,
                      borderLeft: index > 0 ? "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" : undefined,
                      background: "transparent",
                      cursor: "pointer",
                      font: "inherit",
                    }}
                  >
                    {content}
                  </button>
                ) : (
                  <div
                    key={metric.label}
                    style={{
                      minWidth: 0,
                      textAlign: "center",
                      padding: "10px 12px",
                      borderLeft: index > 0 ? "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" : undefined,
                    }}
                  >
                    {content}
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                border: "1px solid color-mix(in srgb, var(--hdud-border) 70%, transparent)",
                borderRadius: 16,
                overflow: "hidden",
                background: "color-mix(in srgb, var(--hdud-surface) 72%, transparent)",
              }}
            >
              {[
                { value: formatMetric(counts.MEMORY), label: metricLabel("MEMORY") },
                { value: formatMetric(counts.CHAPTER), label: metricLabel("CHAPTER") },
                { value: formatMetric(counts.BOOK), label: metricLabel("BOOK") },
              ].map((metric, index) => (
                <div
                  key={metric.label}
                  style={{
                    minWidth: 0,
                    textAlign: "center",
                    padding: "10px 12px",
                    borderLeft: index > 0 ? "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" : undefined,
                  }}
                >
                  <div style={{ color: "var(--hdud-text)", fontSize: 19, lineHeight: 1, fontWeight: 980, letterSpacing: "-0.04em" }}>
                    {metric.value}
                  </div>
                  <div style={{ marginTop: 5, color: "var(--hdud-muted)", fontSize: 10, fontWeight: 900, letterSpacing: "0.02em" }}>
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 16,
            paddingTop: 14,
            borderTop: "1px solid color-mix(in srgb, var(--hdud-border) 62%, transparent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
            {filters.map((item) => {
              const selected = activeFilter === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setActiveFilter(item)}
                  style={{
                    appearance: "none",
                    border: selected
                      ? "1px solid color-mix(in srgb, var(--hdud-tone-accent) 34%, var(--hdud-border))"
                      : "1px solid transparent",
                    background: selected
                      ? "linear-gradient(180deg, var(--hdud-tone-accent-soft), var(--hdud-tone-accent-soft-2))"
                      : "transparent",
                    color: selected ? "var(--hdud-tone-accent-text)" : "var(--hdud-muted)",
                    borderRadius: 999,
                    padding: "8px 11px",
                    fontSize: 11,
                    fontWeight: 950,
                    cursor: "pointer",
                  }}
                >
                  {filterLabel(item)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            aria-label="Atualizar trajetória pública"
            title="Atualizar trajetória"
            style={{
              appearance: "none",
              border: 0,
              background: "transparent",
              color: "var(--hdud-muted)",
              padding: "8px 4px",
              fontSize: 11,
              fontWeight: 900,
              cursor: refreshing ? "default" : "pointer",
              opacity: refreshing ? 0.58 : 1,
            }}
          >
            {refreshing ? "Atualizando…" : "↻ Atualizar"}
          </button>
        </div>

        <style>{`
          @media (max-width: 980px) {
            [data-hdud-public-profile-hero="v3"] {
              grid-template-columns: 1fr !important;
              gap: 16px !important;
            }
            [data-hdud-public-profile-metrics="v3"] {
              width: 100% !important;
            }
          }
          @media (max-width: 620px) {
            [data-hdud-public-profile-hero="v3"] {
              align-items: start !important;
            }
            [data-hdud-public-profile-hero="v3"] > div:first-child {
              align-items: flex-start !important;
            }
            [data-hdud-public-profile-hero="v3"] > div:last-child {
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            }
          }
        `}</style>
      </EditorialPanel>
    );
  };

  return (
    <>
      <div style={{ width: "100%", display: "grid", gap: 20 }} data-hdud-author-profile="narrative-public-v4">
        <FeedPage mode="profile" targetAuthorId={authorId} renderProfileHeader={renderProfileHeader} />
      </div>

      <FollowersDialog
        open={networkDialog === "followers"}
        authorId={authorId}
        authorName={displayName}
        onClose={() => setNetworkDialog(null)}
      />
      <FollowingDialog
        open={networkDialog === "following"}
        authorId={authorId}
        authorName={displayName}
        onClose={() => setNetworkDialog(null)}
      />
    </>
  );
}
