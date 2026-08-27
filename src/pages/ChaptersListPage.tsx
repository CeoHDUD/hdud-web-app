// C:\HDUD_DATA\hdud-web-app\src\pages\ChaptersListPage.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

type ChapterStatus = "DRAFT" | "PUBLIC";
type StatusFilter = "ALL" | "DRAFT" | "PUBLIC";
type SortKey = "RECENT" | "OLD";

type ApiChapterListItem = {
  chapter_id: number;
  author_id: number;
  title: string;
  description: string | null;
  status: ChapterStatus;
  current_version_id: number | null;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
};

type ComposerMemory = {
  memory_id: number;
  title: string;
  content: string;
  created_at?: string | null;
};

function getToken(): string | null {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("hdud_access_token")
  );
}

function clearTokenEverywhere() {
  try {
    ["HDUD_TOKEN", "access_token", "token", "hdud_access_token"].forEach((k) => localStorage.removeItem(k));
  } catch {}
}

function parseJwtPayload(token: string): any | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(b64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function redirectToLogin(reason?: string) {
  try {
    sessionStorage.setItem("hdud_after_login_path", window.location.pathname + window.location.search + window.location.hash);
    if (reason) sessionStorage.setItem("hdud_login_reason", reason);
  } catch {}
  try {
    window.location.assign("/login");
  } catch {
    window.location.href = "/login";
  }
}

async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null; usedPath: string }> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as any),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const resp = await fetch(path, { ...init, headers });
  let data: any = null;
  try {
    data = await resp.json();
  } catch {
    data = null;
  }

  if (resp.status === 401) {
    clearTokenEverywhere();
    redirectToLogin("expired");
  }

  return { ok: resp.ok, status: resp.status, data, usedPath: path };
}

type TryResult<T> = {
  ok: boolean;
  status: number;
  data: T | null;
  usedIndex: number;
  usedPath: string;
  attempts: Array<{ path: string; status: number; ok: boolean }>;
};

async function tryMany<T>(
  calls: Array<() => Promise<{ ok: boolean; status: number; data: T | null; usedPath: string }>>
): Promise<TryResult<T>> {
  const attempts: Array<{ path: string; status: number; ok: boolean }> = [];
  let last: any = { ok: false, status: 0, data: null, usedIndex: -1, usedPath: "" };

  for (let i = 0; i < calls.length; i++) {
    try {
      const r = await calls[i]();
      attempts.push({ path: r.usedPath, status: r.status, ok: r.ok });
      last = { ...r, usedIndex: i };
      if (r.ok) return { ...last, attempts };
      if (r.status === 401) return { ...last, attempts };
    } catch {
      // ignore
    }
  }

  return { ...last, attempts };
}

function unwrapList(data: any): ApiChapterListItem[] | null {
  if (!data) return null;
  if (Array.isArray(data)) return data as ApiChapterListItem[];
  if (Array.isArray((data as any).chapters)) return (data as any).chapters as ApiChapterListItem[];
  if (Array.isArray((data as any).items)) return (data as any).items as ApiChapterListItem[];
  if ((data as any).data && Array.isArray((data as any).data.chapters)) return (data as any).data.chapters as ApiChapterListItem[];
  if ((data as any).data && Array.isArray((data as any).data.items)) return (data as any).data.items as ApiChapterListItem[];
  return null;
}

function toStatus(v: any): ChapterStatus {
  return v === "PUBLIC" ? "PUBLIC" : "DRAFT";
}

function safeTrimOrNull(v: any): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s.length ? s : null;
}

function compactText(v: string, max = 120) {
  const s = (v ?? "").toString().replace(/\s+/g, " ").trim();
  if (!s) return "";
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

function formatDateBR(v?: string | null) {
  if (!v) return "—";
  try {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("pt-BR");
  } catch {
    return "—";
  }
}

// Deep-link helper
function consumeOpenChapterHint(): number | null {
  try {
    const v = sessionStorage.getItem("hdud_open_chapter_id");
    if (!v) return null;
    sessionStorage.removeItem("hdud_open_chapter_id");
    const n = Number(String(v).trim());
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

type ToastKind = "ok" | "warn" | "err";
type Toast = { kind: ToastKind; msg: string };

const DEFAULT_NEW_TITLE = "Novo capítulo";
const DEFAULT_NEW_DESCRIPTION = "Uma frase curta: sobre o que é essa fase da sua vida?";
const NEW_CHAPTER_DRAFT_KEY = "hdud_new_chapter_draft";

export default function ChaptersListPage() {
  const navigate = useNavigate();
  const token = getToken();
  const canUseApi = !!token;

  const jwt = useMemo(() => (token ? parseJwtPayload(token) : null), [token]);
  const authorId = useMemo(() => {
    const a = jwt?.author_id ?? jwt?.authorId ?? jwt?.sub_author_id ?? null;
    const n = Number(a);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [jwt]);

  const [items, setItems] = useState<ApiChapterListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<any>(null);

  const [q, setQ] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("RECENT");

  const [composerOpen, setComposerOpen] = useState(false);
  const [composerTitle, setComposerTitle] = useState("");
  const [composerDescription, setComposerDescription] = useState("");
  const [composerMemories, setComposerMemories] = useState<ComposerMemory[]>([]);
  const [composerSelectedIds, setComposerSelectedIds] = useState<number[]>([]);
  const [composerLoading, setComposerLoading] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);

  const listSeqRef = useRef(0);
  const pendingOpenChapterIdRef = useRef<number | null>(consumeOpenChapterHint());

  function setToastAuto(t: Toast | null, ms = 3200) {
    setToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (t) toastTimer.current = setTimeout(() => setToast(null), ms);
  }

  function needAuthGuard(): boolean {
    const t = getToken();
    if (!t) {
      setToastAuto({ kind: "warn", msg: "Token ausente. Faça login para ver/editar capítulos." });
      return true;
    }
    const j = parseJwtPayload(t);
    const a = j?.author_id ?? j?.authorId ?? j?.sub_author_id ?? null;
    const n = Number(a);
    if (!(Number.isFinite(n) && n > 0)) {
      setToastAuto({ kind: "warn", msg: "Não consegui identificar author_id no token. Refaça login." });
      return true;
    }
    return false;
  }

  async function loadList() {
    if (needAuthGuard()) return;

    const seq = ++listSeqRef.current;
    setLoading(true);
    setToast(null);

    try {
      const result = await tryMany<any>([
        () => apiRequest<any>("/api/chapters", { method: "GET" }),
        () => apiRequest<any>("/api/chapter", { method: "GET" }),
        () => apiRequest<any>("/api/chapters/list", { method: "GET" }),
        () => apiRequest<any>("/api/chapter/list", { method: "GET" }),
        () => apiRequest<any>(`/api/authors/${authorId}/chapters`, { method: "GET" }),
        () => apiRequest<any>(`/api/author/${authorId}/chapters`, { method: "GET" }),
      ]);

      if (seq !== listSeqRef.current) return;

      const list = unwrapList(result.data);
      if (!result.ok || !list) {
        const hint =
          result.status === 401
            ? "401 (token expirado). Faça login novamente."
            : result.status === 404
            ? "404 (rota não existe no backend)."
            : `HTTP ${result.status || "erro"}`;
        setToastAuto({ kind: "err", msg: `Falha ao carregar capítulos (${hint}).` });
        return;
      }

      const normalized = list
        .map((x: any) => ({
          chapter_id: Number(x.chapter_id ?? x.id ?? x.chapterId),
          author_id: Number(x.author_id ?? x.authorId ?? authorId),
          title: String(x.title ?? ""),
          description: x.description != null ? String(x.description) : null,
          status: toStatus(x.status),
          current_version_id:
            x.current_version_id != null
              ? Number(x.current_version_id)
              : x.currentVersionId != null
              ? Number(x.currentVersionId)
              : null,
          created_at: String(x.created_at ?? x.createdAt ?? ""),
          updated_at: String(x.updated_at ?? x.updatedAt ?? ""),
          published_at: x.published_at != null ? String(x.published_at) : x.publishedAt != null ? String(x.publishedAt) : null,
        }))
        .filter((x) => Number.isFinite(x.chapter_id) && x.chapter_id > 0);

      setItems(normalized);

      // ✅ Deep-link: Timeline -> abre direto editor dedicado
      const pending = pendingOpenChapterIdRef.current;
      if (pending && normalized.some((c) => c.chapter_id === pending)) {
        pendingOpenChapterIdRef.current = null;
        navigate(`/chapters/${pending}`);
        return;
      }
      pendingOpenChapterIdRef.current = null;
    } finally {
      setLoading(false);
    }
  }

  async function openChapterComposer() {
    if (needAuthGuard()) return;

    setComposerOpen(true);
    setComposerTitle("");
    setComposerDescription("");
    setComposerSelectedIds([]);
    setComposerError(null);
    setComposerLoading(true);

    try {
      const result = await apiRequest<any>("/api/memories", { method: "GET" });

      if (!result.ok || !result.data) {
        setComposerMemories([]);
        setComposerError(
          result.status === 401
            ? "Sua sessão expirou. Faça login novamente."
            : "Não foi possível carregar suas memórias."
        );
        return;
      }

      const payload: any = result.data;
      const raw = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.memories)
          ? payload.memories
          : Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload?.data?.memories)
              ? payload.data.memories
              : Array.isArray(payload?.data?.items)
                ? payload.data.items
                : [];

      const normalized: ComposerMemory[] = raw
        .map((m: any) => ({
          memory_id: Number(m?.memory_id ?? m?.id),
          title: String(m?.title ?? "").trim() || "Memória sem título",
          content: String(m?.content ?? m?.excerpt ?? "").trim(),
          created_at: m?.created_at ?? null,
        }))
        .filter((m: ComposerMemory) => Number.isFinite(m.memory_id) && m.memory_id > 0);

      setComposerMemories(normalized);
    } catch (err: any) {
      setComposerMemories([]);
      setComposerError(err?.message || "Não foi possível carregar suas memórias.");
    } finally {
      setComposerLoading(false);
    }
  }

  function closeChapterComposer() {
    if (saving) return;
    setComposerOpen(false);
    setComposerError(null);
  }

  function toggleComposerMemory(memoryId: number) {
    setComposerSelectedIds((current) =>
      current.includes(memoryId)
        ? current.filter((id) => id !== memoryId)
        : [...current, memoryId]
    );
  }

  function continueChapterFromComposer() {
    if (needAuthGuard()) return;

    const title = composerTitle.trim();
    const description = composerDescription.trim();

    if (title.length < 2) {
      setComposerError("Informe um título para o capítulo.");
      return;
    }
    if (!composerSelectedIds.length) {
      setComposerError("Escolha ao menos uma memória para construir o capítulo.");
      return;
    }

    // Não persiste nada ainda. O capítulo só nasce quando o usuário mandar gerar
    // o primeiro manuscrito no editor. Se desistir antes, não há registro órfão.
    sessionStorage.setItem(NEW_CHAPTER_DRAFT_KEY, JSON.stringify({
      title,
      description: description || null,
      memory_ids: composerSelectedIds,
    }));

    setComposerOpen(false);
    setComposerError(null);
    navigate("/chapters/new?mode=editorial");
  }

  async function createChapter(preset?: { title: string; description?: string | null }) {
    if (needAuthGuard()) return;

    setSaving(true);
    setToast(null);

    try {
      const payload = {
        title: preset?.title ?? DEFAULT_NEW_TITLE,
        description: preset?.description ?? DEFAULT_NEW_DESCRIPTION,
        body: "",
        status: "DRAFT",
      };

      const result = await tryMany<any>([
        () => apiRequest<any>("/api/chapters", { method: "POST", body: JSON.stringify(payload) }),
        () => apiRequest<any>("/api/chapter", { method: "POST", body: JSON.stringify(payload) }),
        () => apiRequest<any>(`/api/authors/${authorId}/chapters`, { method: "POST", body: JSON.stringify(payload) }),
        () => apiRequest<any>(`/api/author/${authorId}/chapters`, { method: "POST", body: JSON.stringify(payload) }),
      ]);

      if (!result.ok) {
        const hint =
          result.status === 401
            ? "401 (token expirado). Faça login novamente."
            : result.status === 404
            ? "404 (rota de criação não existe no backend)."
            : `HTTP ${result.status || "erro"}`;
        setToastAuto({ kind: "err", msg: `Erro ao criar capítulo (${hint}).` });
        return;
      }

      const createdId =
        (result.data as any)?.chapter_id ??
        (result.data as any)?.id ??
        (result.data as any)?.chapter?.chapter_id ??
        (result.data as any)?.data?.chapter_id ??
        null;

      const cid = Number(createdId);
      await loadList();

      if (Number.isFinite(cid) && cid > 0) {
        // ✅ fluxo dedicado: criar -> abrir direto no editor dedicado
        navigate(`/chapters/${cid}`);
      } else {
        setToastAuto({ kind: "ok", msg: "Capítulo criado." });
      }
    } finally {
      setSaving(false);
    }
  }

  const filteredItems = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = items.slice();

    if (statusFilter !== "ALL") list = list.filter((c) => c.status === statusFilter);

    if (needle) {
      list = list.filter((c) => {
        const t = String(c.title ?? "").toLowerCase();
        const d = String(c.description ?? "").toLowerCase();
        return t.includes(needle) || d.includes(needle);
      });
    }

    list.sort((a, b) => {
      const da = new Date(a.updated_at || a.created_at || 0).getTime();
      const db = new Date(b.updated_at || b.created_at || 0).getTime();
      return sortKey === "RECENT" ? db - da : da - db;
    });

    return list;
  }, [items, q, statusFilter, sortKey]);

  useEffect(() => {
    if (!canUseApi) {
      setToastAuto({ kind: "warn", msg: "Token ausente. Faça login para ver/editar capítulos." });
      return;
    }
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUseApi]);

  if (composerOpen) {
    return (
      <div style={composerStyles.page}>
        <div style={composerStyles.shell}>
          <button
            type="button"
            onClick={closeChapterComposer}
            disabled={saving}
            style={composerStyles.back}
          >
            ← Capítulos
          </button>

          <section style={composerStyles.card}>
            <div style={composerStyles.kicker}>NOVO CAPÍTULO</div>
            <h1 style={composerStyles.title}>Comece pelo capítulo que você deseja construir.</h1>

            <label style={composerStyles.field}>
              <span style={composerStyles.label}>Título</span>
              <input
                autoFocus
                value={composerTitle}
                onChange={(e) => setComposerTitle(e.target.value)}
                disabled={saving}
                style={composerStyles.input}
              />
            </label>

            <label style={composerStyles.field}>
              <span style={composerStyles.label}>Sobre o que será este capítulo?</span>
              <textarea
                value={composerDescription}
                onChange={(e) => setComposerDescription(e.target.value)}
                disabled={saving}
                rows={4}
                style={{ ...composerStyles.input, ...composerStyles.textarea }}
              />
            </label>

            <div style={composerStyles.memoryHeader}>
              <div style={composerStyles.label}>Escolha as memórias</div>
              <div style={composerStyles.memoryHint}>
                Adicione ou remova memórias antes de gerar o manuscrito.
              </div>
            </div>

            <div style={composerStyles.memoryList}>
              {composerLoading ? (
                <div style={composerStyles.muted}>Carregando suas memórias...</div>
              ) : null}

              {!composerLoading && !composerMemories.length ? (
                <div style={composerStyles.muted}>Nenhuma memória disponível.</div>
              ) : null}

              {composerMemories.map((memory) => {
                const checked = composerSelectedIds.includes(memory.memory_id);
                return (
                  <label
                    key={memory.memory_id}
                    style={{
                      ...composerStyles.memoryRow,
                      ...(checked ? composerStyles.memoryRowSelected : {}),
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={saving}
                      onChange={() => toggleComposerMemory(memory.memory_id)}
                      style={{ marginTop: 5 }}
                    />
                    <span style={{ minWidth: 0 }}>
                      <strong style={composerStyles.memoryTitle}>{memory.title}</strong>
                      <span style={composerStyles.memoryMeta}>● Adicionada por você</span>
                    </span>
                  </label>
                );
              })}
            </div>

            {composerError ? (
              <div style={composerStyles.error}>{composerError}</div>
            ) : null}

            <div style={composerStyles.actions}>
              <button
                type="button"
                className="hdud-btn"
                onClick={closeChapterComposer}
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="hdud-btn hdud-btn-primary"
                onClick={continueChapterFromComposer}
                disabled={
                  saving ||
                  composerTitle.trim().length < 2 ||
                  !composerSelectedIds.length
                }
              >
                {saving ? "Criando..." : "Continuar para o manuscrito"}
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.wrap}>
        <div style={styles.headerRow}>
          <div>
            <div style={styles.h1}>Capítulos</div>
            <div style={styles.hSub}>Um espaço limpo para organizar fases da sua história. Abra um capítulo para escrever em tela cheia.</div>
          </div>

          <div style={styles.headerActions}>
            <button className="hdud-btn hdud-btn-primary" onClick={() => void openChapterComposer()} disabled={loading || saving}>
              Novo Capítulo
            </button>
          </div>
        </div>

        <div style={styles.controls}>
          <input
            className="hdud-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar capítulos..."
            style={{ flex: "1 1 360px", minWidth: 220 }}
          />

          <select className="hdud-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} style={styles.select}>
            <option value="ALL">Status: Todos</option>
            <option value="DRAFT">Status: Rascunhos</option>
            <option value="PUBLIC">Status: Públicos</option>
          </select>

          <select className="hdud-input" value={sortKey} onChange={(e) => setSortKey(e.target.value as any)} style={styles.select}>
            <option value="RECENT">Mais recentes</option>
            <option value="OLD">Mais antigos</option>
          </select>

          <button className="hdud-btn" onClick={() => loadList()} disabled={loading || saving}>
            {loading ? "Atualizando..." : "Atualizar"}
          </button>
        </div>

        {toast ? (
          <div
            style={{
              marginTop: 12,
              padding: 10,
              borderRadius: 12,
              border: "1px solid var(--hdud-border)",
              background:
                toast.kind === "ok" ? "rgba(52, 199, 89, 0.10)" : toast.kind === "warn" ? "rgba(255, 204, 0, 0.10)" : "rgba(255, 59, 48, 0.10)",
            }}
          >
            <b style={{ textTransform: "uppercase", fontSize: 11, opacity: 0.8 }}>{toast.kind}</b> — {toast.msg}
          </div>
        ) : null}

        <div style={styles.list}>
          {filteredItems.map((c) => {
            const statusLabel = c.status === "PUBLIC" ? "Público" : "Rascunho";
            return (
              <div
                key={c.chapter_id}
                style={styles.card}
                onClick={() => navigate(`/chapters/${c.chapter_id}`)}
                role="button"
                title="Abrir capítulo"
              >
                <div style={styles.cardTop}>
                  <div style={styles.cardTitle}>{c.title || `Capítulo #${c.chapter_id}`}</div>
                  <div style={styles.pill}>{statusLabel}</div>
                </div>

                {c.description ? <div style={styles.cardDesc}>{compactText(String(c.description), 150)}</div> : null}

                <div style={styles.cardMeta}>
                  <span>Atualizado: {formatDateBR(c.updated_at)}</span>
                </div>
              </div>
            );
          })}

          {!filteredItems.length ? (
            <div style={styles.empty}>
              <div style={{ fontWeight: 950 }}>Nenhum capítulo encontrado</div>
              <div style={{ opacity: 0.75, marginTop: 6 }}>Crie um novo capítulo para começar.</div>
              <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="hdud-btn" onClick={() => { void openChapterComposer().then(() => { setComposerTitle("Infância"); setComposerDescription("As primeiras cenas: casa, pessoas, rotina e o que ficou marcado."); }); }} disabled={loading || saving}>
                  + Infância
                </button>
                <button className="hdud-btn" onClick={() => { void openChapterComposer().then(() => { setComposerTitle("Adolescência"); setComposerDescription("Descobertas, amizades, conflitos e viradas."); }); }} disabled={loading || saving}>
                  + Adolescência
                </button>
                <button className="hdud-btn" onClick={() => { void openChapterComposer().then(() => { setComposerTitle("Agora"); setComposerDescription("O presente: o que está acontecendo e para onde você quer ir."); }); }} disabled={loading || saving}>
                  + Agora
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const composerStyles: Record<string, React.CSSProperties> = {
  page: {
    width: "100%",
    minHeight: "calc(100vh - 40px)",
    color: "var(--hdud-text)",
    padding: "18px 20px 40px",
    boxSizing: "border-box",
  },
  shell: {
    width: "min(100%, 980px)",
    margin: "0 auto",
  },
  back: {
    border: "1px solid var(--hdud-border)",
    background: "var(--hdud-surface)",
    color: "var(--hdud-text)",
    borderRadius: 999,
    padding: "10px 16px",
    fontWeight: 800,
    cursor: "pointer",
  },
  card: {
    width: "min(100%, 760px)",
    marginTop: 24,
    padding: "36px 42px 34px",
    borderRadius: 24,
    border: "1px solid color-mix(in srgb, var(--hdud-border) 80%, transparent)",
    background: "color-mix(in srgb, var(--hdud-surface) 96%, transparent)",
    boxShadow: "0 26px 70px rgba(56,45,31,.08)",
    boxSizing: "border-box",
  },
  kicker: {
    color: "#a66c16",
    fontSize: 12,
    letterSpacing: "0.14em",
    fontWeight: 900,
    marginBottom: 14,
  },
  title: {
    margin: "0 0 28px",
    maxWidth: 650,
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: "clamp(38px, 5vw, 58px)",
    lineHeight: 0.98,
    letterSpacing: "-0.035em",
    fontWeight: 700,
  },
  field: { display: "block", marginTop: 22 },
  label: {
    display: "block",
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: 18,
    fontWeight: 700,
    marginBottom: 10,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid var(--hdud-border)",
    borderRadius: 13,
    background: "var(--hdud-surface)",
    color: "var(--hdud-text)",
    padding: "14px 16px",
    fontSize: 16,
    outline: "none",
  },
  textarea: {
    minHeight: 104,
    resize: "vertical",
    fontFamily: 'Georgia, "Times New Roman", serif',
    lineHeight: 1.5,
  },
  memoryHeader: { marginTop: 28 },
  memoryHint: {
    color: "var(--hdud-muted)",
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: 15,
    marginTop: -4,
  },
  memoryList: {
    marginTop: 14,
    maxHeight: 310,
    overflowY: "auto",
    borderTop: "1px solid var(--hdud-border)",
    borderBottom: "1px solid var(--hdud-border)",
  },
  memoryRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: 14,
    padding: "14px 10px",
    borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
    cursor: "pointer",
  },
  memoryRowSelected: {
    background: "color-mix(in srgb, var(--hdud-accent-bg) 45%, transparent)",
  },
  memoryTitle: {
    display: "block",
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: 17,
    lineHeight: 1.25,
  },
  memoryMeta: {
    display: "block",
    marginTop: 4,
    fontSize: 12,
    color: "var(--hdud-muted)",
  },
  muted: { padding: 16, color: "var(--hdud-muted)" },
  error: {
    marginTop: 14,
    padding: "11px 13px",
    borderRadius: 10,
    border: "1px solid rgba(180,35,24,.24)",
    background: "rgba(180,35,24,.07)",
    color: "#9f251b",
    fontWeight: 750,
    fontSize: 13,
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 22,
    flexWrap: "wrap",
  },
};

const styles: Record<string, React.CSSProperties> = {
  page: { width: "100%", color: "var(--hdud-text)" },
  wrap: { width: "100%", maxWidth: 1920, margin: "0 auto", padding: "18px 18px", boxSizing: "border-box" },

  headerRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" },
  headerActions: { display: "flex", alignItems: "flex-start", justifyContent: "flex-end" },

  h1: { fontSize: 44, fontWeight: 950, letterSpacing: -0.9, margin: 0, lineHeight: 1.05 },
  hSub: { opacity: 0.78, fontSize: 13, marginTop: 8, lineHeight: 1.35, maxWidth: 860 },

  controls: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 14 },
  select: { width: 190, minWidth: 160 },

  list: { marginTop: 16, display: "flex", flexDirection: "column", gap: 12 },
  card: {
    border: "1px solid var(--hdud-border)",
    borderRadius: 14,
    padding: 14,
    background: "rgba(255,255,255,0.02)",
    cursor: "pointer",
    userSelect: "none",
  },
  cardTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 },
  cardTitle: { fontWeight: 950, fontSize: 14, letterSpacing: -0.2 },
  pill: {
    border: "1px solid var(--hdud-border)",
    background: "var(--hdud-surface-2)",
    padding: "4px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 900,
    opacity: 0.9,
    whiteSpace: "nowrap",
  },
  cardDesc: { marginTop: 8, fontSize: 12, opacity: 0.78, lineHeight: 1.45, maxWidth: 1100 },
  cardMeta: { marginTop: 10, fontSize: 11, opacity: 0.68 },

  empty: {
    border: "1px dashed var(--hdud-border)",
    borderRadius: 14,
    padding: 16,
    background: "rgba(255,255,255,0.02)",
  },
};