import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import AuthorMiniCard, { type NetworkPerson } from "./AuthorMiniCard";

type Mode = "followers" | "following";
type SortMode = "recent" | "oldest" | "mutual" | "name";

type Props = {
  open: boolean;
  mode: Mode;
  authorId: number;
  authorName: string;
  onClose: () => void;
};

function getToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("token")
  );
}

export default function AuthorNetworkDialog({ open, mode, authorId, authorName, onClose }: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("recent");
  const [items, setItems] = useState<NetworkPerson[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSort("recent");
    setPage(1);
  }, [open, mode, authorId]);

  const load = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    setError(null);
    try {
      const token = getToken();
      const params = new URLSearchParams({
        q: query.trim(),
        sort,
        limit: String(pageSize),
        offset: String((page - 1) * pageSize),
      });
      const res = await fetch(`/api/authors/${authorId}/${mode}?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total || 0));
    } catch (err: any) {
      setItems([]);
      setTotal(0);
      setError(String(err?.message || "Não foi possível carregar esta rede."));
    } finally {
      setLoading(false);
    }
  }, [open, authorId, mode, query, sort, page]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => void load(), 180);
    return () => window.clearTimeout(t);
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const title = mode === "followers" ? `Seguidores de ${authorName}` : `Pessoas que ${authorName} acompanha`;
  const subtitle = mode === "followers"
    ? "Conheça quem acompanha esta trajetória e descubra novas histórias."
    : "Explore as pessoas que fazem parte do horizonte narrativo deste autor.";

  const body = useMemo(() => {
    if (loading) return <div style={{ padding: "26px 0", color: "var(--hdud-muted)", fontWeight: 850 }}>Carregando pessoas…</div>;
    if (error) return <div style={{ padding: "26px 0", color: "var(--hdud-text)", fontWeight: 850 }}>{error}</div>;
    if (!items.length) return <div style={{ padding: "26px 0", color: "var(--hdud-muted)", fontWeight: 850 }}>Nenhuma pessoa encontrada.</div>;
    return items.map((person) => (
      <AuthorMiniCard
        key={person.author_id}
        person={person}
        onChanged={load}
        onOpenAuthor={(id) => {
          onClose();
          navigate(`/authors/${id}`);
        }}
      />
    ));
  }, [loading, error, items, load, navigate, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "color-mix(in srgb, var(--hdud-text) 26%, transparent)",
        backdropFilter: "blur(7px)",
      }}
    >
      <div
        style={{
          width: "min(100%, 760px)",
          maxHeight: "min(82vh, 760px)",
          display: "grid",
          gridTemplateRows: "auto auto minmax(0, 1fr) auto",
          overflow: "hidden",
          borderRadius: 26,
          border: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
          background: "var(--hdud-surface)",
          boxShadow: "0 34px 100px color-mix(in srgb, var(--hdud-shadow-2) 30%, transparent)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "22px 24px 12px" }}>
          <div>
            <div style={{ color: "var(--hdud-text)", fontSize: 21, fontWeight: 980, letterSpacing: "-0.035em" }}>{title}</div>
            <div style={{ color: "var(--hdud-muted)", marginTop: 5, fontSize: 12, lineHeight: 1.5 }}>{subtitle}</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" style={{ width: 34, height: 34, borderRadius: "50%", border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", color: "var(--hdud-text)", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>

        <div style={{ padding: "8px 24px 12px", display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 10 }}>
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Buscar pessoas..."
            style={{ width: "100%", boxSizing: "border-box", border: "1px solid var(--hdud-border)", borderRadius: 13, background: "var(--hdud-surface-2)", color: "var(--hdud-text)", padding: "10px 12px", outline: "none", font: "inherit" }}
          />
          <select
            value={sort}
            onChange={(e) => { setSort(e.target.value as SortMode); setPage(1); }}
            style={{ border: "1px solid var(--hdud-border)", borderRadius: 13, background: "var(--hdud-surface-2)", color: "var(--hdud-text)", padding: "10px 12px", font: "inherit", fontSize: 12, fontWeight: 850 }}
          >
            <option value="recent">Mais recentes</option>
            <option value="oldest">Mais antigos</option>
            <option value="mutual">Mais conexões</option>
            <option value="name">Nome A-Z</option>
          </select>
        </div>

        <div style={{ minHeight: 0, overflowY: "auto", padding: "0 24px" }}>{body}</div>

        <div style={{ padding: "14px 24px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, borderTop: "1px solid color-mix(in srgb, var(--hdud-border) 60%, transparent)" }}>
          <div style={{ color: "var(--hdud-muted)", fontSize: 11, fontWeight: 850 }}>{total} {mode === "followers" ? (total === 1 ? "seguidor" : "seguidores") : (total === 1 ? "pessoa" : "pessoas")}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ border: 0, background: "transparent", color: "var(--hdud-muted)", fontWeight: 950, cursor: page <= 1 ? "default" : "pointer", opacity: page <= 1 ? 0.4 : 1 }}>Anterior</button>
            <span style={{ color: "var(--hdud-text)", fontSize: 11, fontWeight: 950 }}>{page} / {pageCount}</span>
            <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} style={{ border: 0, background: "transparent", color: "var(--hdud-tone-accent-text)", fontWeight: 950, cursor: page >= pageCount ? "default" : "pointer", opacity: page >= pageCount ? 0.4 : 1 }}>Próxima</button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
