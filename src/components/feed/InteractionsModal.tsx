// C:\HDUD_DATA\hdud-web-app\src\components\feed\InteractionsModal.tsx

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

type TabType = "likes" | "comments" | "shares";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  targetType: "MEMORY" | "CHAPTER" | "BOOK";
  targetId: number;
  initialTab?: TabType;
};

type InteractionItem = {
  reaction_id?: number;
  comment_id?: number;
  share_id?: number;
  author_id?: number;
  author_name?: string | null;
  author_code?: string | null;
  content?: string | null;
  comment?: string | null;
  share_comment?: string | null;
  share_type?: string | null;
  external_url?: string | null;
  created_at?: string | null;
};

function getToken() {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

function normalizeTab(value?: string | null): TabType {
  if (value === "comments") return "comments";
  if (value === "shares") return "shares";
  return "likes";
}

function formatRelativePtBR(value?: string | null) {
  if (!value) return "agora";

  const d1 = new Date(value);
  const d2 = new Date(String(value).replace(" ", "T"));
  const ms = !Number.isNaN(d1.getTime()) ? d1.getTime() : !Number.isNaN(d2.getTime()) ? d2.getTime() : null;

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

  return `há ${Math.floor(month / 12)}a`;
}

function getModalTitle(tab: TabType) {
  if (tab === "comments") return "Comentários";
  if (tab === "shares") return "Compartilhamentos";
  return "Quem curtiu";
}

function getTabLabel(tab: TabType) {
  if (tab === "comments") return "Comentários";
  if (tab === "shares") return "Compartilhamentos";
  return "Curtidas";
}

function getTabEmpty(tab: TabType) {
  if (tab === "comments") return "Ainda não há comentários nesta publicação.";
  if (tab === "shares") return "Ainda não há compartilhamentos nesta publicação.";
  return "Ainda não há curtidas nesta publicação.";
}

function initials(value?: string | null) {
  const raw = String(value || "").trim();
  if (!raw) return "AU";

  const parts = raw.split(/\s+/g).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase();
}

function normalizeShareType(value?: string | null) {
  const s = String(value || "").trim().toUpperCase();
  if (s === "EXTERNAL") return "Externo";
  if (s === "INTERNAL") return "Interno";
  return s || "Compartilhamento";
}

function normalizeItems(input: unknown): InteractionItem[] {
  if (!Array.isArray(input)) return [];
  return input.filter(Boolean) as InteractionItem[];
}

function getInteractionKey(item: InteractionItem, tab: TabType, index: number) {
  if (tab === "likes" && item.reaction_id) return `like-${item.reaction_id}`;
  if (tab === "comments" && item.comment_id) return `comment-${item.comment_id}`;
  if (tab === "shares" && item.share_id) return `share-${item.share_id}`;
  return `${tab}-${item.author_id || "author"}-${item.created_at || "date"}-${index}`;
}

export default function InteractionsModal({
  isOpen,
  onClose,
  targetType,
  targetId,
  initialTab = "likes",
}: Props) {
  const [tab, setTab] = useState<TabType>(normalizeTab(initialTab));
  const [data, setData] = useState<InteractionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  const totalLabel = useMemo(() => {
    if (loading) return "Carregando…";
    if (data.length === 1) return "1 pessoa";
    if (tab === "comments") return `${data.length} comentários`;
    if (tab === "shares") return `${data.length} compartilhamentos`;
    return `${data.length} pessoas`;
  }, [data.length, loading, tab]);

  async function load(type: TabType) {
    if (!isOpen) return;

    const requestSeq = requestSeqRef.current + 1;
    requestSeqRef.current = requestSeq;

    setLoading(true);
    setError(null);

    try {
      const token = getToken();
      const headers: HeadersInit = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(
        `/api/feed/interactions?target_type=${encodeURIComponent(targetType)}&target_id=${encodeURIComponent(
          String(targetId)
        )}&type=${encodeURIComponent(type)}`,
        { headers }
      );

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.ok) {
        throw new Error(
          String(json?.error || "").trim() ||
            String(json?.detail || "").trim() ||
            String(json?.message || "").trim() ||
            `Falha ao carregar interações (HTTP ${res.status}).`
        );
      }

      if (!mountedRef.current || requestSeqRef.current !== requestSeq) return;
      setData(normalizeItems(json.items));
    } catch (err: any) {
      if (!mountedRef.current || requestSeqRef.current !== requestSeq) return;

      console.error("[InteractionsModal.load]", err);
      setData([]);
      setError(err?.message || "Não foi possível carregar as interações.");
    } finally {
      if (!mountedRef.current || requestSeqRef.current !== requestSeq) return;
      setLoading(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setTab(normalizeTab(initialTab));
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    setData([]);
    void load(tab);
  }, [isOpen, tab, targetType, targetId]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div style={styles.overlay} onMouseDown={onClose}>
      <div style={styles.modal} onMouseDown={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div style={styles.headerText}>
            <strong style={styles.title}>{getModalTitle(tab)}</strong>
            <span style={styles.subtitle}>{totalLabel}</span>
          </div>

          <button type="button" onClick={onClose} style={styles.closeButton} aria-label="Fechar modal">
            ×
          </button>
        </div>

        <div style={styles.tabs}>
          <Tab label="Curtidas" active={tab === "likes"} onClick={() => setTab("likes")} />
          <Tab label="Comentários" active={tab === "comments"} onClick={() => setTab("comments")} />
          <Tab label="Compartilhamentos" active={tab === "shares"} onClick={() => setTab("shares")} />
        </div>

        <div style={styles.content}>
          {loading ? (
            <StateBlock title="Carregando" description="Buscando dados reais do feed social." tone="loading" />
          ) : error ? (
            <StateBlock title="Não foi possível carregar" description={error} tone="error" />
          ) : data.length === 0 ? (
            <StateBlock title={getTabEmpty(tab)} description="Quando houver atividade real, ela aparecerá aqui." tone="empty" />
          ) : (
            data.map((item, i) => (
              <InteractionRow key={getInteractionKey(item, tab, i)} item={item} tab={tab} />
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function StateBlock({
  title,
  description,
  tone,
}: {
  title: string;
  description: string;
  tone: "loading" | "error" | "empty";
}) {
  const icon = tone === "error" ? "!" : tone === "loading" ? "…" : "HD";

  return (
    <div style={styles.stateBlock}>
      <div
        style={{
          ...styles.stateIcon,
          background: tone === "error" ? "var(--hdud-danger-bg)" : "var(--hdud-surface-2)",
          color: tone === "error" ? "color-mix(in srgb, var(--hdud-danger-border) 75%, var(--hdud-text))" : "color-mix(in srgb, var(--hdud-text) 72%, transparent)",
          borderColor: tone === "error" ? "var(--hdud-danger-border)" : "var(--hdud-border)",
        }}
      >
        {icon}
      </div>

      <strong style={styles.stateTitle}>{title}</strong>
      <span style={styles.stateDescription}>{description}</span>
    </div>
  );
}

function InteractionRow({ item, tab }: { item: InteractionItem; tab: TabType }) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [hover, setHover] = useState(false);

  const name = useMemo(() => {
    const raw = String(item.author_name || "").trim();
    return raw || "Autor";
  }, [item.author_name]);

  const authorCode = useMemo(() => {
    return String(item.author_code || "").trim();
  }, [item.author_code]);

  const timeLabel = useMemo(() => {
    return formatRelativePtBR(item.created_at);
  }, [item.created_at]);

  const shareText = useMemo(() => {
    return String(item.comment || item.share_comment || "").trim();
  }, [item.comment, item.share_comment]);

  const isExternalShare = useMemo(() => {
    return String(item.share_type || "").trim().toUpperCase() === "EXTERNAL";
  }, [item.share_type]);

  const avatarUrl = useMemo(() => {
    if (!item.author_id) return null;
    return `/cdn/avatars/${item.author_id}/avatar`;
  }, [item.author_id]);

  const showAuthorCode = authorCode && authorCode.toLowerCase() !== name.toLowerCase();

  return (
    <div
      style={{
        ...styles.item,
        background: hover ? "var(--hdud-tone-soft-hover)" : "var(--hdud-tone-page-bg)",
        transform: hover ? "translateY(-1px)" : "translateY(0)",
        boxShadow: hover ? "0 8px 18px rgba(15, 23, 42, 0.04)" : "none",
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div style={styles.avatarWrap}>
        {avatarUrl && !avatarFailed ? (
          <img
            src={avatarUrl}
            style={styles.avatarImg}
            onError={() => setAvatarFailed(true)}
            alt={name}
          />
        ) : (
          <div style={styles.avatarFallback}>{initials(name)}</div>
        )}

        {tab === "likes" ? <div style={styles.reaction}>♥</div> : null}
      </div>

      <div style={styles.body}>
        <div style={styles.line}>
          <strong style={styles.authorName}>{name}</strong>
        </div>

        <div style={styles.identityLine}>
          {showAuthorCode ? <span>@{authorCode}</span> : null}
          {showAuthorCode ? <span aria-hidden>•</span> : null}
          <span>{timeLabel}</span>
        </div>

        {tab === "comments" ? (
          <div style={styles.message}>
            {item.content ? String(item.content).trim() : "Comentário sem conteúdo."}
          </div>
        ) : null}

        {tab === "shares" ? (
          <div style={styles.shareBox}>
            <div style={styles.shareMeta}>
              {normalizeShareType(item.share_type)}
              {isExternalShare ? " • Link externo" : " • HDUD"}
            </div>

            {shareText ? (
              <div style={styles.message}>{shareText}</div>
            ) : (
              <div style={styles.messageMuted}>Compartilhou esta publicação.</div>
            )}

            {item.external_url ? (
              <a href={item.external_url} target="_blank" rel="noreferrer" style={styles.externalLink}>
                Abrir link compartilhado
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Tab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        ...styles.tab,
        color: active ? "var(--hdud-text)" : "var(--hdud-muted)",
        borderBottomColor: active ? "var(--hdud-tone-accent)" : "transparent",
        fontWeight: active ? 950 : 850,
      }}
    >
      {label}
    </button>
  );
}

const styles: Record<string, CSSProperties> = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(2,6,23,0.58)",
    backdropFilter: "blur(8px)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
    padding: 18,
  },
  modal: {
    width: "min(640px, 100%)",
    maxHeight: "86vh",
    background: "var(--hdud-tone-page-bg)",
    borderRadius: 16,
    overflow: "hidden",
    border: "1px solid rgba(226,232,240,0.95)",
    boxShadow: "0 28px 80px rgba(15, 23, 42, 0.28)",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    padding: "18px 22px 14px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 14,
    borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 60%, transparent)",
    background: "var(--hdud-tone-page-bg)",
  },
  headerText: {
    display: "grid",
    gap: 4,
  },
  title: {
    color: "var(--hdud-text)",
    fontSize: 20,
    fontWeight: 950,
    letterSpacing: "-0.02em",
  },
  subtitle: {
    color: "var(--hdud-muted)",
    fontSize: 13,
    fontWeight: 800,
  },
  closeButton: {
    border: "1px solid var(--hdud-border)",
    background: "var(--hdud-tone-page-bg)",
    color: "color-mix(in srgb, var(--hdud-text) 82%, transparent)",
    fontSize: 24,
    lineHeight: 1,
    cursor: "pointer",
    width: 38,
    height: 38,
    borderRadius: 999,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },
  tabs: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 0,
    padding: "0 18px",
    background: "var(--hdud-tone-page-bg)",
    borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 60%, transparent)",
  },
  tab: {
    padding: "13px 8px 12px",
    cursor: "pointer",
    border: "none",
    borderBottom: "3px solid transparent",
    background: "transparent",
    fontSize: 13,
    transition: "color 160ms ease, border-color 160ms ease",
  },
  content: {
    maxHeight: "calc(86vh - 128px)",
    overflow: "auto",
    background: "var(--hdud-tone-page-bg)",
  },
  item: {
    display: "grid",
    gridTemplateColumns: "56px 1fr",
    gap: 12,
    padding: "14px 22px",
    borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 60%, transparent)",
    alignItems: "start",
  },
  avatarWrap: {
    position: "relative",
    width: 48,
    height: 48,
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    objectFit: "cover",
    border: "1px solid var(--hdud-border)",
    display: "block",
    background: "var(--hdud-surface-2)",
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    background: "var(--hdud-surface-2)",
    border: "1px solid var(--hdud-border)",
    color: "var(--hdud-text)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 950,
    letterSpacing: "0.06em",
  },
  reaction: {
    position: "absolute",
    bottom: -1,
    right: -1,
    background: "var(--hdud-tone-accent)",
    color: "var(--hdud-primary-text)",
    borderRadius: "50%",
    fontSize: 10,
    width: 18,
    height: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "2px solid var(--hdud-surface)",
  },
  body: {
    minWidth: 0,
    display: "grid",
    gap: 5,
    paddingTop: 2,
  },
  line: {
    display: "flex",
    gap: 6,
    alignItems: "center",
    flexWrap: "wrap",
  },
  authorName: {
    color: "var(--hdud-text)",
    fontSize: 15,
    fontWeight: 950,
    lineHeight: 1.2,
  },
  time: {
    color: "var(--hdud-muted)",
    fontSize: 12,
    fontWeight: 750,
  },
  message: {
    color: "color-mix(in srgb, var(--hdud-text) 82%, transparent)",
    fontSize: 14,
    lineHeight: 1.5,
    fontWeight: 600,
    whiteSpace: "pre-wrap",
  },
  messageMuted: {
    color: "var(--hdud-muted)",
    fontSize: 13,
    lineHeight: 1.45,
    fontWeight: 750,
  },
  shareBox: {
    display: "grid",
    gap: 6,
    marginTop: 2,
  },
  shareMeta: {
    color: "var(--hdud-muted)",
    fontSize: 11,
    fontWeight: 900,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  externalLink: {
    color: "var(--hdud-tone-accent-text)",
    fontSize: 13,
    fontWeight: 900,
    textDecoration: "none",
  },
  stateBlock: {
    minHeight: 260,
    padding: 24,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
    gap: 10,
    textAlign: "center",
  },
  stateIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    border: "1px solid var(--hdud-border)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 950,
    fontSize: 16,
  },
  stateTitle: {
    color: "var(--hdud-text)",
    fontSize: 15,
    fontWeight: 950,
  },
  stateDescription: {
    color: "var(--hdud-muted)",
    fontSize: 13,
    fontWeight: 750,
    maxWidth: 360,
    lineHeight: 1.45,
  },
  identityLine: {
	  display: "flex",
	  alignItems: "center",
	  gap: 6,
	  color: "var(--hdud-muted)",
	  fontSize: 12,
	  fontWeight: 750,
	  lineHeight: 1.25,
	},
};