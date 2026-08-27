// C:\HDUD_DATA\hdud-web-app\src\memories\MemoriesPage.tsx

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  EditorialButton,
  EditorialCanvas,
  EditorialEmptyState,
  EditorialHero,
  EditorialPanel,
  EditorialSection,
  EditorialToolbar,
  EditorialWorkspace,
} from "../components/hes";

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

type TaxonomyItem = {
  code: string;
  label: string;
  description?: string | null;
  sort_order?: number | null;
};

type MemoryTaxonomy = {
  life_periods: TaxonomyItem[];
  editorial_contexts: TaxonomyItem[];
  narrative_roles: TaxonomyItem[];
};


function normalizeTaxonomyPayload(payload: any): MemoryTaxonomy {
  const empty: MemoryTaxonomy = {
    life_periods: [],
    editorial_contexts: [],
    narrative_roles: [],
  };

  if (!payload || typeof payload !== "object") return empty;

  const domains = payload?.domains && typeof payload.domains === "object"
    ? payload.domains
    : {};

  const domainEntries = Object.entries(domains as Record<string, unknown>);
  const domainItems = (aliases: string[]) => {
    for (const [key, value] of domainEntries) {
      const normalizedKey = String(key || "").trim().toUpperCase();
      if (aliases.includes(normalizedKey) && Array.isArray(value)) return value as TaxonomyItem[];
    }
    return [] as TaxonomyItem[];
  };

  const rows = Array.isArray(payload?.items)
    ? payload.items
    : Array.isArray(payload?.taxonomy)
      ? payload.taxonomy
      : [];

  const rowItems = (aliases: string[]) => rows.filter((row: any) => {
    const domain = String(
      row?.domain ?? row?.domain_code ?? row?.taxonomy_domain ?? row?.type ?? ""
    ).trim().toUpperCase();
    return aliases.includes(domain);
  });

  const normalizeItems = (items: any[]) => items
    .filter((item) => item && String(item?.code ?? item?.value ?? "").trim())
    .map((item) => ({
      code: String(item?.code ?? item?.value ?? "").trim(),
      label: String(item?.label ?? item?.name ?? item?.translation ?? item?.code ?? item?.value ?? "").trim(),
      description: item?.description == null ? null : String(item.description),
      sort_order: Number(item?.sort_order ?? item?.order ?? 0),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }) || a.code.localeCompare(b.code, "pt-BR", { sensitivity: "base" }));

  const lifePeriods = Array.isArray(payload?.life_periods)
    ? payload.life_periods
    : domainItems(["LIFE_PERIOD", "LIFE_PERIODS", "PERIODO_VIDA"]);
  const contexts = Array.isArray(payload?.editorial_contexts)
    ? payload.editorial_contexts
    : domainItems(["EDITORIAL_CONTEXT", "EDITORIAL_CONTEXTS", "CONTEXT"]);
  const roles = Array.isArray(payload?.narrative_roles)
    ? payload.narrative_roles
    : domainItems(["NARRATIVE_ROLE", "NARRATIVE_ROLES", "ROLE"]);

  return {
    life_periods: normalizeItems(lifePeriods.length ? lifePeriods : rowItems(["LIFE_PERIOD", "LIFE_PERIODS", "PERIODO_VIDA"])),
    editorial_contexts: normalizeItems(contexts.length ? contexts : rowItems(["EDITORIAL_CONTEXT", "EDITORIAL_CONTEXTS", "CONTEXT"])),
    narrative_roles: normalizeItems(roles.length ? roles : rowItems(["NARRATIVE_ROLE", "NARRATIVE_ROLES", "ROLE"])),
  };
}

const API_BASE = "/api";

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("hdud_access_token") ||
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
  const t = (text || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).trim()}…`;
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
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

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
    setAuthorId(getAuthorIdFromStorage());
  }, []);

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
        const inventory = await api<MemoriesResponse>("GET", `/memories`, token);
        const rawList = Array.isArray(inventory?.memories) ? inventory.memories : [];
        list = rawList.map((m: any) => normalizeFromLegacy(m)).filter(Boolean) as MemoryListItem[];
      } catch { list = []; }

      if (list.length === 0 && authorId && Number.isFinite(authorId)) {
        try {
          const legacy = await api<MemoriesResponse>("GET", `/authors/${authorId}/memories`, token);
          const rawList = Array.isArray(legacy?.memories) ? legacy.memories : [];
          list = rawList.map((m: any) => normalizeFromLegacy(m)).filter(Boolean) as MemoryListItem[];
        } catch { list = []; }
      }

      if (list.length === 0) {
        try {
          const data = await api<TimelineResponse>("GET", `/timeline`, token);
          const all = Array.isArray(data?.items) ? data.items : [];
          list = all
            .filter((it: any) => it?.type === "memory" || it?.source === "memory" || it?.source === "memories" || it?.memory_id != null)
            .map((it: any) => normalizeFromTimelineItem(it))
            .filter(Boolean) as MemoryListItem[];
        } catch { list = []; }
      }
      sortNewestFirst(list);
      setItems(list);
    } catch (e: any) {
      if (e?.status === 401) {
        setError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else setError(e?.message || "Falha ao carregar memórias.");
    } finally { setLoading(false); }
  }, [authorId, hardLogout, token]);

  useEffect(() => { if (token) void load(); }, [token, load]);

  const totalWords = useMemo(() => items.reduce((acc, item) => {
    return acc + String(item.content || "").trim().split(/\s+/).filter(Boolean).length;
  }, 0), [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("pt-BR");
    if (!q) return items;
    return items.filter((item) =>
      `${item.title || ""} ${item.content || ""}`.toLocaleLowerCase("pt-BR").includes(q)
    );
  }, [items, query]);

  return (
    <EditorialWorkspace maxWidth={1180}>
      <EditorialHero
        eyebrow="Memórias"
        title="Seu acervo narrativo"
        subtitle="Tudo o que você viveu e decidiu preservar começa aqui."
        metrics={[
          { label: "Memórias", value: `${items.length} registros` },
          { label: "Palavras", value: `${totalWords} palavras` },
          { label: "Autor", value: authorId ? `#${authorId}` : "—" },
        ]}
        actions={
          <EditorialToolbar align="right" style={{ width: "auto" }}>
            <EditorialButton onClick={() => void load()} disabled={loading}>
              {loading ? "Carregando..." : "Atualizar"}
            </EditorialButton>
            <EditorialButton variant="primary" onClick={() => navigate("/memories/new")}>
              + Nova memória
            </EditorialButton>
          </EditorialToolbar>
        }
      />

      {error ? (
        <EditorialPanel variant="soft" style={{ borderColor: "var(--hdud-warn-border)" }}>
          <div style={{ color: "var(--hdud-text)", fontWeight: 850, whiteSpace: "pre-wrap" }}>{error}</div>
        </EditorialPanel>
      ) : null}

      <EditorialSection title="Acervo" subtitle="Leia, encontre e continue as memórias que já fazem parte da sua história.">
        <EditorialPanel variant="soft">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar memória..."
            aria-label="Pesquisar memória"
            style={{
              width: "100%", boxSizing: "border-box", border: "1px solid var(--hdud-border)",
              borderRadius: 14, background: "var(--hdud-surface)", color: "var(--hdud-text)",
              padding: "13px 15px", font: "inherit", outline: "none"
            }}
          />
        </EditorialPanel>

        {filteredItems.length ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
            {filteredItems.map((item) => {
              const image = toAbsoluteAssetUrl(item.photo_url);
              const version = item.meta?.current_version;
              return (
                <EditorialPanel key={item.memory_id} onClick={() => navigate(`/memories/${item.memory_id}`)} style={{ overflow: "hidden", cursor: "pointer" }}>
                  {image ? <img src={image} alt={item.title || "Memória"} style={{ width: "100%", maxHeight: 260, objectFit: "contain", borderRadius: 18, border: "1px solid var(--hdud-border)", background: "var(--hdud-tone-page-bg)", marginBottom: 14 }} /> : null}
                  <div style={{ color: "var(--hdud-muted)", fontSize: 11, fontWeight: 950, textTransform: "uppercase", letterSpacing: ".12em" }}>
                    {formatDateBR(item.created_at)}{version ? ` · v${version}` : ""}
                  </div>
                  <div style={{ marginTop: 8, color: "var(--hdud-text)", fontSize: 18, lineHeight: 1.14, letterSpacing: "-0.035em", fontWeight: 980 }}>
                    {item.title || "Memória sem título"}
                  </div>
                  <div style={{ marginTop: 10, color: "var(--hdud-muted)", fontSize: 13, lineHeight: 1.55, fontWeight: 720 }}>
                    {clip(item.content || "Memória em construção.", 220)}
                  </div>
                </EditorialPanel>
              );
            })}
          </div>
        ) : (
          <EditorialEmptyState
            title={query.trim() ? "Nenhuma memória encontrada." : "Ainda não há memórias neste acervo."}
            description={query.trim() ? "Tente outro termo de pesquisa." : "Crie a primeira memória para iniciar a construção autobiográfica."}
            actionLabel={query.trim() ? undefined : "Criar memória"}
            onAction={query.trim() ? undefined : () => navigate("/memories/new")}
          />
        )}
      </EditorialSection>
    </EditorialWorkspace>
  );
}
