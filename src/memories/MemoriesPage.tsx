// C:\HDUD_DATA\hdud-web-app\src\memories\MemoriesPage.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

type MemoryListItem = {
  memory_id: number;
  author_id?: number;
  title: string | null;
  content: string;
  created_at: string;
  photo_url?: string | null;
  meta?: {
    can_edit?: boolean;
    current_version?: number;
  };
};

type MemoriesResponse = {
  author_id: number;
  memories: any[];
};

type TimelineResponse = {
  ok?: boolean;
  items?: any[];
};

const API_BASE = "/api";

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

function getAuthorIdFromStorage(): number | null {
  const raw =
    localStorage.getItem("HDUD_AUTHOR_ID") ||
    localStorage.getItem("author_id") ||
    localStorage.getItem("AUTHOR_ID");
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

function getApiBaseUrlAbsolute(): string {
  return (
    (import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000"
  ).replace("localhost", "127.0.0.1");
}

function toAbsoluteAssetUrl(v: string | null | undefined): string {
  const s = String(v ?? "").trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  if (lower === "null" || lower === "undefined" || lower === "false") return "";

  if (/^https?:\/\//i.test(s)) {
    return s
      .replace("http://localhost", "http://127.0.0.1")
      .replace("https://localhost", "https://127.0.0.1");
  }

  if (s.startsWith("/")) {
    return `${getApiBaseUrlAbsolute()}${s}`;
  }

  return "";
}

async function api<T>(
  method: "GET" | "POST",
  path: string,
  token: string,
  body?: any
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const json = text
    ? (() => {
        try {
          return JSON.parse(text);
        } catch {
          return { raw: text };
        }
      })()
    : null;

  if (!res.ok) {
    const detail =
      json && (json.detail || json.error)
        ? json.detail || json.error
        : `HTTP ${res.status}`;
    const err: any = new Error(detail);
    err.status = res.status;
    err.payload = json;
    throw err;
  }

  return json as T;
}

function formatDateBR(iso: string) {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return iso;
  }
}

function clip(text: string, max: number) {
  const t = (text || "").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

function coerceNumber(v: any): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeFromLegacy(raw: any): MemoryListItem | null {
  const id = coerceNumber(raw?.memory_id) ?? coerceNumber(raw?.id);
  if (!id) return null;

  return {
    memory_id: id,
    author_id: coerceNumber(raw?.author_id) ?? undefined,
    title: raw?.title === null || raw?.title === undefined ? null : String(raw?.title),
    content: String(raw?.content ?? ""),
    created_at: String(raw?.created_at ?? new Date().toISOString()),
    photo_url: raw?.photo_url ? String(raw.photo_url) : null,
    meta: raw?.meta
      ? {
          can_edit: typeof raw.meta.can_edit === "boolean" ? raw.meta.can_edit : undefined,
          current_version:
            coerceNumber(raw.meta.current_version) ??
            coerceNumber(raw?.version_number) ??
            undefined,
        }
      : {
          current_version: coerceNumber(raw?.version_number) ?? undefined,
        },
  };
}

function normalizeFromTimelineItem(item: any): MemoryListItem | null {
  const raw = item?.raw ?? null;
  if (!raw) return null;

  const id = coerceNumber(raw?.memory_id) ?? null;
  if (!id) return null;

  const created =
    raw?.created_at ||
    item?.at ||
    item?.timestamp ||
    new Date().toISOString();

  const metaRaw = raw?.meta ?? null;

  return {
    memory_id: id,
    author_id: coerceNumber(raw?.author_id) ?? undefined,
    title: raw?.title === null || raw?.title === undefined ? null : String(raw?.title),
    content: String(raw?.content ?? ""),
    created_at: String(created),
    photo_url:
      raw?.photo_url ??
      metaRaw?.photo_url ??
      item?.meta?.photo_url ??
      null,
    meta: {
      can_edit: typeof metaRaw?.can_edit === "boolean" ? metaRaw.can_edit : undefined,
      current_version: coerceNumber(metaRaw?.current_version) ?? undefined,
    },
  };
}

function sortNewestFirst(list: MemoryListItem[]) {
  list.sort((a, b) => {
    const da = new Date(a.created_at).getTime();
    const db = new Date(b.created_at).getTime();
    if (!Number.isFinite(da) || !Number.isFinite(db)) return 0;
    return db - da;
  });
}

export default function MemoriesPage(props: {
  token?: string | null;
  onLogout?: () => void;
}) {
  const navigate = useNavigate();
  const token = useMemo(() => props.token || getTokenFromStorage(), [props.token]);

  const [authorId, setAuthorId] = useState<number | null>(() => getAuthorIdFromStorage());
  const [items, setItems] = useState<MemoryListItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [creating, setCreating] = useState(false);

  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const hardLogout = useCallback(() => {
    localStorage.removeItem("HDUD_TOKEN");
    localStorage.removeItem("access_token");
    localStorage.removeItem("token");
    localStorage.removeItem("HDUD_AUTHOR_ID");
    localStorage.removeItem("author_id");
    if (props.onLogout) props.onLogout();
    navigate("/login");
  }, [navigate, props]);

  useEffect(() => {
    const aid = getAuthorIdFromStorage();
    setAuthorId(aid);
  }, []);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const load = useCallback(async () => {
    setError(null);

    if (!token) {
      setError("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    setLoading(true);

    try {
      let list: MemoryListItem[] = [];

      try {
        const data = await api<TimelineResponse>("GET", `/timeline`, token);
        const all = Array.isArray(data?.items) ? data.items : [];
        const memoriesOnly = all.filter((it: any) => it?.source === "memories");

        list = memoriesOnly
          .map((it: any) => normalizeFromTimelineItem(it))
          .filter(Boolean) as MemoryListItem[];
      } catch {
        list = [];
      }

      if (list.length === 0) {
        if (!authorId || !Number.isFinite(authorId)) {
          setError("author_id ausente. Faça login novamente.");
          hardLogout();
          return;
        }

        const legacy = await api<MemoriesResponse>("GET", `/authors/${authorId}/memories`, token);
        const rawList = Array.isArray(legacy?.memories) ? legacy.memories : [];
        list = rawList
          .map((m: any) => normalizeFromLegacy(m))
          .filter(Boolean) as MemoryListItem[];
      }

      sortNewestFirst(list);
      setItems(list);
    } catch (e: any) {
      if (e?.status === 401) {
        setError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setError(e?.message || "Falha ao carregar memórias.");
      }
    } finally {
      setLoading(false);
    }
  }, [authorId, hardLogout, token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  async function uploadMemoryPhoto(memoryId: number, file: File) {
    if (!token) throw new Error("Sessão expirada. Faça login novamente.");

    const fd = new FormData();
    fd.append("file", file);

    const res = await fetch(`${API_BASE}/memory/${memoryId}/photo`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: fd,
    });

    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }

    if (!res.ok) {
      throw new Error(json?.detail || json?.error || `HTTP ${res.status}`);
    }

    return json;
  }

  async function create() {
    setError(null);

    if (!token) {
      setError("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    if (!authorId || !Number.isFinite(authorId)) {
      setError("author_id ausente. Faça login novamente.");
      hardLogout();
      return;
    }

    if (!content.trim()) {
      setError("Conteúdo é obrigatório.");
      return;
    }

    setCreating(true);
    try {
      const created: any = await api("POST", `/memory`, token, {
        author_id: authorId,
        title: title.trim() ? title.trim() : null,
        content: content,
      });

      const memoryId =
        Number(created?.memory_id) ||
        Number(created?.memory?.memory_id) ||
        Number(created?.id);

      if (selectedPhotoFile && Number.isFinite(memoryId) && memoryId > 0) {
        setUploadingPhoto(true);
        await uploadMemoryPhoto(memoryId, selectedPhotoFile);
        setUploadingPhoto(false);
      }

      setTitle("");
      setContent("");

      if (photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
      setSelectedPhotoFile(null);
      setPhotoPreviewUrl("");

      await load();
    } catch (e: any) {
      if (e?.status === 401) {
        setError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setError(e?.message || "Falha ao criar memória.");
      }
    } finally {
      setCreating(false);
      setUploadingPhoto(false);
    }
  }

  const countLabel = useMemo(() => `${items.length} memória(s)`, [items.length]);

  const headerMessage = useMemo(() => {
    const firstName =
      (localStorage.getItem("HDUD_USER_NAME") ||
        localStorage.getItem("user_name") ||
        localStorage.getItem("name") ||
        "Alexandre")
        .trim()
        .split(" ")[0] || "Alexandre";

    return {
      greeting: `Boa tarde, ${firstName}. Última memória hoje. Aqui as memórias são cultivadas, reconhecem padrões e amadurecem até virarem capítulos.`,
      sub: "Seu jardim está em movimento. Algumas memórias estão se aproximando.",
    };
  }, []);

  const ui = useMemo(() => {
    const page: React.CSSProperties = {
      padding: "10px 0 26px",
      color: "var(--hdud-text)",
    };

    const container: React.CSSProperties = {
	  width: "100%",
	  maxWidth: "100%",
	  margin: "0 auto",
	  boxSizing: "border-box",
	  minWidth: 0,
	};

    const headerCard: React.CSSProperties = {
      position: "relative",
      background:
        "linear-gradient(90deg, color-mix(in srgb, var(--hdud-card) 96%, white 4%) 0%, var(--hdud-card) 72%, color-mix(in srgb, var(--hdud-primary-bg) 7%, var(--hdud-card) 93%) 100%)",
      borderRadius: 18,
      padding: "18px 18px 16px",
      boxShadow: "0 12px 28px rgba(15, 23, 42, 0.05)",
      marginBottom: 14,
      border: "1px solid var(--hdud-border)",
      overflow: "hidden",
    };

    const heroGlow: React.CSSProperties = {
      position: "absolute",
      top: -36,
      right: -20,
      width: 150,
      height: 150,
      borderRadius: "50%",
      background: "radial-gradient(circle, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0) 72%)",
      pointerEvents: "none",
    };

    const heroGrid: React.CSSProperties = {
      position: "relative",
      zIndex: 1,
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr) auto",
      gap: 18,
      alignItems: "center",
    };

    const heroContent: React.CSSProperties = {
      minWidth: 0,
    };

    const heroTitle: React.CSSProperties = {
      fontSize: 34,
      lineHeight: 1.02,
      fontWeight: 900,
      letterSpacing: -0.8,
      margin: "0 0 8px 0",
    };

    const heroText: React.CSSProperties = {
      opacity: 0.84,
      margin: 0,
      fontSize: 13,
      lineHeight: 1.45,
      maxWidth: 940,
      fontWeight: 600,
    };

    const heroSub: React.CSSProperties = {
      opacity: 0.82,
      margin: "12px 0 0 0",
      fontSize: 13,
      lineHeight: 1.45,
      fontWeight: 700,
    };

    const heroPills: React.CSSProperties = {
      display: "flex",
      alignItems: "center",
      gap: 10,
      flexWrap: "wrap",
      justifyContent: "flex-end",
    };

    const pill: React.CSSProperties = {
      border: "1px solid color-mix(in srgb, var(--hdud-border) 82%, var(--hdud-primary-bg) 18%)",
      padding: "8px 14px",
      borderRadius: 999,
      fontSize: 12,
      whiteSpace: "nowrap",
      background: "color-mix(in srgb, var(--hdud-surface-2) 92%, white 8%)",
      fontWeight: 900,
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.38)",
    };

    const pillWarm: React.CSSProperties = {
      ...pill,
      background:
        "linear-gradient(180deg, rgba(255,241,232,0.95) 0%, rgba(255,233,219,0.92) 100%)",
      color: "var(--hdud-text)",
    };

    const grid: React.CSSProperties = {
	  display: "grid",
	  gridTemplateColumns: "minmax(320px, 0.92fr) minmax(0, 1.08fr)",
	  gap: 12,
	  alignItems: "start",
	  width: "100%",
	  minWidth: 0,
	};

    const card: React.CSSProperties = {
      background: "var(--hdud-card)",
      borderRadius: 16,
      padding: 14,
      boxShadow: "0 10px 24px rgba(15, 23, 42, 0.045)",
      border: "1px solid var(--hdud-border)",
      transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
    };

    const cardHeaderRow: React.CSSProperties = {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: 10,
    };

    const cardTitle: React.CSSProperties = {
      fontSize: 16,
      fontWeight: 900,
      marginBottom: 4,
      letterSpacing: -0.2,
    };

    const cardDesc: React.CSSProperties = {
      opacity: 0.72,
      marginTop: 2,
      fontSize: 12,
      lineHeight: 1.4,
    };

    const miniPill: React.CSSProperties = {
      border: "1px solid var(--hdud-border)",
      padding: "6px 10px",
      borderRadius: 999,
      fontSize: 11,
      opacity: 0.9,
      whiteSpace: "nowrap",
      background: "var(--hdud-surface-2)",
      fontWeight: 900,
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)",
    };

    const label: React.CSSProperties = {
      fontSize: 12,
      fontWeight: 900,
      opacity: 0.85,
      marginBottom: 8,
      letterSpacing: 0.2,
    };

    const inputBase: React.CSSProperties = {
      width: "100%",
      borderRadius: 12,
      padding: "12px 14px",
      border: "1px solid var(--hdud-border)",
      outline: "none",
      background: "var(--hdud-surface-2)",
      color: "var(--hdud-text)",
      fontSize: 14,
      transition: "border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease",
      boxSizing: "border-box",
    };

    const input: React.CSSProperties = {
      ...inputBase,
    };

    const textarea: React.CSSProperties = {
      ...inputBase,
      resize: "vertical",
      minHeight: 132,
      lineHeight: 1.45,
      fontFamily: "inherit",
    };

    const fileInput: React.CSSProperties = {
      ...inputBase,
      padding: "10px 12px",
    };

    const photoPreview: React.CSSProperties = {
      width: "100%",
      height: 180,
      objectFit: "cover",
      borderRadius: 14,
      border: "1px solid var(--hdud-border)",
      display: "block",
      marginTop: 10,
    };

    const cardImage: React.CSSProperties = {
      width: "100%",
      height: 160,
      objectFit: "cover",
      borderRadius: 12,
      marginBottom: 10,
      border: "1px solid var(--hdud-border)",
      display: "block",
      background: "var(--hdud-surface-2)",
    };

    const btn: React.CSSProperties = {
      border: "1px solid var(--hdud-border)",
      background: "var(--hdud-surface-2)",
      color: "var(--hdud-text)",
      padding: "9px 13px",
      borderRadius: 12,
      cursor: "pointer",
      fontWeight: 900,
      fontSize: 12,
      transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
    };

    const btnPrimary: React.CSSProperties = {
      border: "1px solid color-mix(in srgb, var(--hdud-primary-bg) 70%, black 30%)",
      background: "var(--hdud-primary-bg)",
      color: "var(--hdud-primary-text)",
      padding: "9px 13px",
      borderRadius: 12,
      cursor: "pointer",
      fontWeight: 900,
      fontSize: 12,
      transition: "transform 160ms ease, box-shadow 160ms ease, filter 160ms ease",
      boxShadow: "0 8px 18px color-mix(in srgb, var(--hdud-primary-bg) 18%, transparent)",
    };

    const dangerBox: React.CSSProperties = {
      marginTop: 12,
      padding: 12,
      borderRadius: 14,
      border: "1px solid rgba(255,0,80,0.22)",
      background: "rgba(255,0,80,0.10)",
      color: "var(--hdud-text)",
      fontSize: 13,
      whiteSpace: "pre-wrap",
    };

    const listWrap: React.CSSProperties = {
      marginTop: 10,
      display: "flex",
      flexDirection: "column",
      gap: 10,
    };

    const listItem: React.CSSProperties = {
      borderRadius: 14,
      padding: 12,
      border: "1px solid var(--hdud-border)",
      background:
        "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 95%, white 5%) 0%, var(--hdud-surface-2) 100%)",
      cursor: "pointer",
      textAlign: "left",
      transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
      boxShadow: "0 4px 14px rgba(15, 23, 42, 0.03)",
    };

    const previewClamp: React.CSSProperties = {
      marginTop: 8,
      opacity: 0.9,
      fontSize: 13,
      lineHeight: 1.45,
      overflow: "hidden",
      display: "-webkit-box",
      WebkitBoxOrient: "vertical" as any,
      WebkitLineClamp: 2 as any,
      maxHeight: 13 * 1.45 * 2 + 2,
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
    };

    const footerHint: React.CSSProperties = {
      marginTop: 10,
      opacity: 0.62,
      fontSize: 12,
      paddingLeft: 2,
    };

    const splitRow: React.CSSProperties = {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 14,
      gap: 10,
      flexWrap: "wrap",
    };

    const rightActions: React.CSSProperties = {
      display: "flex",
      gap: 8,
      flexWrap: "wrap",
      justifyContent: "flex-end",
    };

    const muted: React.CSSProperties = {
      fontSize: 11,
      opacity: 0.68,
      marginTop: 12,
    };

    const codeInline: React.CSSProperties = {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: 12,
      opacity: 0.92,
      background: "var(--hdud-surface-2)",
      border: "1px solid var(--hdud-border)",
      padding: "2px 7px",
      borderRadius: 8,
    };

    return {
      page,
      container,
      headerCard,
      heroGlow,
      heroGrid,
      heroContent,
      heroTitle,
      heroText,
      heroSub,
      heroPills,
      pill,
      pillWarm,
      grid,
      card,
      cardHeaderRow,
      cardTitle,
      cardDesc,
      miniPill,
      label,
      input,
      textarea,
      fileInput,
      photoPreview,
      cardImage,
      btn,
      btnPrimary,
      dangerBox,
      listWrap,
      listItem,
      previewClamp,
      footerHint,
      splitRow,
      rightActions,
      muted,
      codeInline,
    };
  }, []);

  return (
    <div style={ui.page}>
      <style>{`
        .memories-card:hover {
          transform: translateY(-1px);
          box-shadow: 0 14px 28px rgba(15, 23, 42, 0.07);
          border-color: color-mix(in srgb, var(--hdud-border) 72%, var(--hdud-primary-bg) 28%);
        }

        .memories-item:hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 22px rgba(15, 23, 42, 0.07);
          border-color: color-mix(in srgb, var(--hdud-border) 68%, var(--hdud-primary-bg) 32%);
        }

        .memories-input:focus,
        .memories-textarea:focus,
        .memories-file:focus {
          border-color: color-mix(in srgb, var(--hdud-primary-bg) 46%, var(--hdud-border) 54%);
          box-shadow: 0 0 0 4px color-mix(in srgb, var(--hdud-primary-bg) 12%, transparent);
          transform: translateY(-1px);
        }

        .memories-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
        }

        .memories-btn-primary:hover {
          transform: translateY(-1px);
          filter: brightness(1.03);
        }

        @media (max-width: 1220px) {
          .memories-grid {
            grid-template-columns: 1fr !important;
          }
        }

        @media (max-width: 980px) {
          .memories-hero-grid {
            grid-template-columns: 1fr !important;
            align-items: start !important;
          }

          .memories-hero-pills {
            justify-content: flex-start !important;
          }
        }

        @media (max-width: 720px) {
          .memories-page {
            padding: 10px 10px 16px !important;
          }

          .memories-header {
            padding: 14px 14px 13px !important;
            border-radius: 16px !important;
          }

          .memories-hero-title {
            font-size: 28px !important;
          }

          .memories-card-shell {
            padding: 12px !important;
            border-radius: 14px !important;
          }
        }
      `}</style>

      <div style={ui.page} className="memories-page">
        <div style={ui.container}>
          <div style={ui.headerCard} className="memories-header">
            <div style={ui.heroGlow} />

            <div style={ui.heroGrid} className="memories-hero-grid">
              <div style={ui.heroContent}>
                <h1 style={ui.heroTitle} className="memories-hero-title">
                  Jardim de Memórias
                </h1>

                <p style={ui.heroText}>{headerMessage.greeting}</p>
                <p style={ui.heroSub}>{headerMessage.sub}</p>
              </div>

              <div style={ui.heroPills} className="memories-hero-pills">
                <div style={ui.pillWarm}>🔥 Epicentro vivo</div>
                <div style={ui.pill}>{countLabel}</div>
              </div>
            </div>
          </div>

          <div style={ui.grid as any} className="memories-grid">
            <div style={ui.card} className="memories-card memories-card-shell">
              <div style={ui.cardHeaderRow}>
                <div>
                  <div style={ui.cardTitle}>Criar nova memória</div>
                  <div style={ui.cardDesc}>Título opcional, conteúdo obrigatório, foto opcional.</div>
                </div>

                <div style={ui.miniPill}>{items.length} item(ns)</div>
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={ui.label}>Título</div>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Primeira memória de 2026"
                  style={ui.input}
                  className="memories-input"
                />
              </div>

              <div style={{ marginTop: 12 }}>
                <div style={ui.label}>Conteúdo</div>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Escreva aqui..."
                  rows={7}
                  style={ui.textarea}
                  className="memories-textarea"
                />
              </div>

              <div style={{ marginTop: 12 }}>
                <div style={ui.label}>Foto da memória (opcional)</div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  style={ui.fileInput}
                  className="memories-file"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setSelectedPhotoFile(f);

                    if (photoPreviewUrl.startsWith("blob:")) {
                      URL.revokeObjectURL(photoPreviewUrl);
                    }

                    if (f) {
                      setPhotoPreviewUrl(URL.createObjectURL(f));
                    } else {
                      setPhotoPreviewUrl("");
                    }
                  }}
                />

                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt="Prévia da foto da memória"
                    style={ui.photoPreview}
                  />
                ) : null}
              </div>

              {error && (
                <div style={ui.dangerBox}>
                  <b>Erro:</b> {error}
                </div>
              )}

              <div style={ui.splitRow}>
                <button
                  onClick={load}
                  disabled={loading}
                  className="memories-btn"
                  style={{
                    ...ui.btn,
                    cursor: loading ? "not-allowed" : "pointer",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? "Atualizando..." : "Atualizar"}
                </button>

                <div style={ui.rightActions}>
                  <button
                    onClick={() => {
                      setTitle("");
                      setContent("");
                      setError(null);
                      setSelectedPhotoFile(null);
                      if (photoPreviewUrl.startsWith("blob:")) {
                        URL.revokeObjectURL(photoPreviewUrl);
                      }
                      setPhotoPreviewUrl("");
                    }}
                    className="memories-btn"
                    style={ui.btn}
                  >
                    Limpar
                  </button>

                  <button
                    onClick={create}
                    disabled={creating || uploadingPhoto}
                    className="memories-btn-primary"
                    style={{
                      ...ui.btnPrimary,
                      cursor: creating || uploadingPhoto ? "not-allowed" : "pointer",
                      opacity: creating || uploadingPhoto ? 0.75 : 1,
                    }}
                  >
                    {creating || uploadingPhoto ? "Criando..." : "Criar memória"}
                  </button>
                </div>
              </div>

              <div style={ui.muted}>
                Author: {authorId ?? "—"} &nbsp;&nbsp;•&nbsp;&nbsp; HDUD • MVP v0.1 • 2026
              </div>
            </div>

            <div
			  style={{...ui.card, minHeight: 220, minWidth: 0, overflow: "hidden",}}
              className="memories-card memories-card-shell"
            >
              <div style={ui.cardHeaderRow}>
                <div>
                  <div style={ui.cardTitle}>Histórico</div>
                  <div style={ui.cardDesc}>
                    Clique em um card para abrir detalhes e versões.
                    <div style={{ marginTop: 4, opacity: 0.75 }}>
                      UI usa <span style={ui.codeInline}>meta.can_edit</span> e{" "}
                      <span style={ui.codeInline}>meta.current_version</span>.
                    </div>
                  </div>
                </div>

                <button
                  onClick={load}
                  disabled={loading}
                  className="memories-btn"
                  style={{
                    ...ui.btn,
                    cursor: loading ? "not-allowed" : "pointer",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? "Atualizando..." : "Atualizar"}
                </button>
              </div>

              <div style={ui.listWrap as any}>
                {!loading && items.length === 0 && (
                  <div style={{ padding: 12, opacity: 0.75, fontSize: 13 }}>
                    Nenhuma memória encontrada.
                  </div>
                )}

                {items.map((m) => {
                  const v = m.meta?.current_version ?? 1;
                  const canEdit = m.meta?.can_edit;
                  const header = m.title?.trim() ? m.title : `Memória #${m.memory_id}`;
                  const full = (m.content || "").trim();
                  const photoSrc = toAbsoluteAssetUrl(m.photo_url);

                  return (
                    <div
                      key={m.memory_id}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/memories/${m.memory_id}`)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          navigate(`/memories/${m.memory_id}`);
                        }
                      }}
                      style={ui.listItem}
                      className="memories-item"
                      title="Abrir detalhes"
                    >
                      {photoSrc ? (
                        <img
                          src={photoSrc}
                          alt={header}
                          style={ui.cardImage}
                        />
                      ) : null}

                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <div style={{ fontWeight: 900, fontSize: 15, lineHeight: 1.28 }}>
                          {header}
                          <span
                            style={{
                              marginLeft: 10,
                              opacity: 0.72,
                              fontWeight: 800,
                              fontSize: 12,
                            }}
                          >
                            #{m.memory_id} • v{v}
                            {typeof canEdit === "boolean" && (
                              <span style={{ marginLeft: 8, opacity: 0.85 }}>
                                • {canEdit ? "editável" : "somente leitura"}
                              </span>
                            )}
                          </span>
                        </div>

                        <div style={{ opacity: 0.72, fontSize: 12, whiteSpace: "nowrap" }}>
                          {formatDateBR(m.created_at)}
                        </div>
                      </div>

                      <div style={ui.previewClamp} title={full || ""}>
                        {clip(full, 260) || <span style={{ opacity: 0.65 }}>(sem conteúdo)</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={ui.footerHint}>
            Dica: se aparecer <b>jwt expired</b>, faça logout/login para renovar o token.
          </div>
        </div>
      </div>
    </div>
  );
}