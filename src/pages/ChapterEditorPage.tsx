import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import EnforcementLimitModal, { type EnforcementLimitKind } from "../components/quota/EnforcementLimitModal";

type ChapterStatus = "DRAFT" | "PUBLIC";
type Memory = {
  memory_id: number;
  author_id?: number;
  title?: string | null;
  content?: string | null;
  excerpt?: string | null;
  memory_date?: string | null;
  sort_order?: number | null;
  media_id?: number | null;
  image_url?: string | null;
  cover_url?: string | null;
  media_url?: string | null;
};

type Chapter = {
  chapter_id: number;
  title: string;
  description?: string | null;
  body: string;
  status: ChapterStatus;
  current_version_id?: number | null;
  published_at?: string | null;
};

type Toast = { kind: "ok" | "warn" | "err"; message: string };
type RegenerationProposal = { generation_id: number; source_version_id: number; title: string; description?: string | null; body: string };
type ChapterProvenance = {
  ok?: boolean;
  chapter_id?: number;
  current_version_id?: number | null;
  provenance?: "AI_LINEAGE" | "AUTHOR_ONLY" | string;
  has_ai_provenance?: boolean;
  author_edited_after_ai?: boolean;
  provenance_granularity?: "PERSISTED_SEGMENTS_V1" | string | null;
  segments?: Array<{
    segment_id?: number | null;
    order?: number | null;
    start?: number | null;
    end?: number | null;
    origin?: "AUTHOR_SOURCE" | "AI_GENERATED" | "AUTHOR_EDIT" | string;
    source_memory_id?: number | null;
    generation_id?: number | null;
    evidence_code?: string | null;
    text?: string | null;
  }>;
  ai?: {
    generation_id?: number | null;
    source_version_id?: number | null;
    target_version_id?: number | null;
    source_content?: string | null;
    author_sources?: Array<{
      order?: number | null;
      memory_id?: number | null;
      title?: string | null;
      content?: string | null;
      memory_version_number?: number | null;
      memory_version_created_at?: string | null;
    }>;
    generated_title?: string | null;
    provider?: string | null;
    model?: string | null;
    prompt_version?: string | null;
    generated_at?: string | null;
  } | null;
};

type ProvenanceSegment = {
  text: string;
  origin: "AI" | "AUTHOR_AFTER_AI" | "AUTHOR";
};

function getToken(): string | null {
  return localStorage.getItem("hdud_access_token") || localStorage.getItem("HDUD_TOKEN") || localStorage.getItem("access_token") || localStorage.getItem("token");
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...((init?.headers as Record<string, string>) || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401) window.location.assign("/login");
  if (!response.ok) {
    const error = new Error(data?.error || data?.detail || `Falha na operação (HTTP ${response.status}).`) as Error & { status?: number; payload?: any };
    error.status = response.status;
    error.payload = data;
    throw error;
  }
  return data as T;
}

function clean(value: unknown): string { return String(value ?? "").replace(/\s+/g, " ").trim(); }
function positiveInt(value: unknown): number | null { const n = Number(value); return Number.isInteger(n) && n > 0 ? n : null; }
function statusOf(value: unknown): ChapterStatus { return ["PUBLIC", "PUBLISHED", "SHARED"].includes(clean(value).toUpperCase()) ? "PUBLIC" : "DRAFT"; }
function bodyOf(payload: any): string {
  const root = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  const version = root?.current_version || root?.currentVersion || root?.version || {};
  return String(root?.body ?? root?.content ?? version?.body ?? version?.content ?? root?.chapter?.body ?? "");
}
function chapterOf(payload: any): Chapter | null {
  const root = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  const chapter = root?.chapter && typeof root.chapter === "object" ? root.chapter : root;
  const id = positiveInt(chapter?.chapter_id ?? root?.chapter_id);
  if (!id) return null;
  return {
    chapter_id: id,
    title: String(chapter?.title ?? root?.title ?? ""),
    description: chapter?.description ?? root?.description ?? null,
    body: bodyOf(payload),
    status: statusOf(chapter?.publication_status ?? chapter?.status ?? root?.publication_status ?? root?.status),
    current_version_id: positiveInt(chapter?.current_version_id ?? root?.current_version_id),
    published_at: chapter?.published_at ?? root?.published_at ?? null,
  };
}
function memoryImage(memory: Memory): string | null {
  const a = positiveInt(memory.author_id), m = positiveInt(memory.memory_id), media = positiveInt(memory.media_id);
  if (a && m && media) return `/cdn/memory-media/${a}/${m}/${media}/original`;
  return clean(memory.image_url || memory.cover_url || memory.media_url) || null;
}

function normalizeComparable(value: unknown): string {
  return clean(value)
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function chapterParagraphs(value: string, chapterTitle: string): string[] {
  const raw = String(value ?? "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!raw) return [];

  const paragraphs = raw
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (
    paragraphs.length &&
    normalizeComparable(paragraphs[0]) === normalizeComparable(chapterTitle)
  ) {
    paragraphs.shift();
  }

  return paragraphs;
}

type EditorialPlacement = {
  memory: Memory;
  paragraphIndex: number;
  imageIndex: number;
};

function editorialImagePlacements(paragraphCount: number, memories: Memory[]): EditorialPlacement[] {
  const illustrated = memories.filter((memory) => Boolean(memoryImage(memory)));
  if (!illustrated.length) return [];

  const count = illustrated.length;
  return illustrated.map((memory, imageIndex) => {
    if (imageIndex === 0) {
      return { memory, paragraphIndex: 0, imageIndex };
    }

    // Distribuição editorial: mantém a primeira imagem na abertura e
    // espalha as demais pelo manuscrito, sem obedecer aos limites das memórias.
    const ratio = imageIndex / count;
    const paragraphIndex = Math.min(
      Math.max(1, paragraphCount - 1),
      Math.max(1, Math.round(ratio * Math.max(1, paragraphCount - 1))),
    );

    return { memory, paragraphIndex, imageIndex };
  });
}

function classifyEditorialImage(event: React.SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  const figure = image.closest("figure");
  if (!figure) return;

  const ratio = image.naturalWidth / Math.max(1, image.naturalHeight);
  figure.classList.toggle("reader-image-wide", ratio >= 1.72);
  figure.classList.toggle("reader-image-tall", ratio <= 0.82);
}
function memoriesOf(payload: any): Memory[] {
  const root = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  const list = Array.isArray(root) ? root : Array.isArray(root?.items) ? root.items : Array.isArray(root?.memories) ? root.memories : [];
  return list.map((item: any) => ({
    ...item,
    memory_id: Number(item?.memory_id ?? item?.id),
    author_id: positiveInt(item?.author_id) || undefined,
    title: item?.title ?? null,
    content: item?.content ?? item?.excerpt ?? null,
    sort_order: Number.isFinite(Number(item?.sort_order)) ? Number(item.sort_order) : null,
    media_id: positiveInt(item?.media_id),
    image_url: item?.image_url ?? item?.feed_url ?? null,
  })).filter((m: Memory) => positiveInt(m.memory_id)).sort((a: Memory, b: Memory) => Number(a.sort_order ?? 999999) - Number(b.sort_order ?? 999999));
}

function autoGrowTextarea(element: HTMLTextAreaElement | null, minimum = 420) {
  if (!element) return;
  element.style.height = "auto";
  element.style.height = `${Math.max(minimum, element.scrollHeight)}px`;
}


function provenanceTokens(value: string) {
  const text = String(value ?? "");
  const regex = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu;
  const out: Array<{ value: string; normalized: string; start: number; end: number }> = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text))) {
    const raw = match[0];
    out.push({
      value: raw,
      normalized: raw.toLocaleLowerCase("pt-BR").normalize("NFC"),
      start: match.index,
      end: match.index + raw.length,
    });
  }

  return out;
}

function mergeProvenanceSegments(segments: ProvenanceSegment[]): ProvenanceSegment[] {
  const merged: ProvenanceSegment[] = [];
  for (const segment of segments) {
    if (!segment.text) continue;
    const last = merged[merged.length - 1];
    if (last?.origin === segment.origin) last.text += segment.text;
    else merged.push({ ...segment });
  }
  return merged;
}

function markMatchingTokens(
  currentTokens: Array<{ value: string; normalized: string; start: number; end: number }>,
  sourceTokens: Array<{ value: string; normalized: string; start: number; end: number }>,
  preferredWindowSize = 4,
) {
  const matched = new Array(currentTokens.length).fill(false);
  const windowSize = Math.min(preferredWindowSize, sourceTokens.length, currentTokens.length);
  if (windowSize < 2) return matched;

  const sourceWindows = new Set<string>();
  for (let i = 0; i <= sourceTokens.length - windowSize; i += 1) {
    sourceWindows.add(sourceTokens.slice(i, i + windowSize).map((token) => token.normalized).join("\u001f"));
  }

  for (let i = 0; i <= currentTokens.length - windowSize; i += 1) {
    const key = currentTokens.slice(i, i + windowSize).map((token) => token.normalized).join("\u001f");
    if (!sourceWindows.has(key)) continue;
    for (let j = i; j < i + windowSize; j += 1) matched[j] = true;
  }

  return matched;
}

function buildProvenanceSegments(
  currentText: string,
  aiSourceText?: string | null,
  authorSources?: Array<{ content?: string | null }> | null,
): ProvenanceSegment[] {
  const current = String(currentText ?? "");
  const aiSource = String(aiSourceText ?? "");

  if (!current) return [];
  if (!aiSource.trim()) return [{ text: current, origin: "AUTHOR" }];

  const currentTokens = provenanceTokens(current);
  const aiTokens = provenanceTokens(aiSource);
  if (!currentTokens.length || !aiTokens.length) {
    return [{ text: current, origin: "AUTHOR_AFTER_AI" }];
  }

  // 1) Primeiro comprovamos quais palavras da versão atual continuam presentes
  //    na geração da IA.
  const inheritedFromAi = markMatchingTokens(currentTokens, aiTokens, 4);

  // 2) Em seguida retiramos da autoria da IA tudo que já existia nas memórias
  //    que alimentaram aquela geração. Assim, a IA não "se apropria" de texto
  //    original do Autor apenas por tê-lo carregado para o manuscrito.
  const authorCorpus = (authorSources || [])
    .map((source) => String(source?.content ?? "").trim())
    .filter(Boolean)
    .join("\n\n");
  const authorTokens = provenanceTokens(authorCorpus);
  const inheritedFromAuthor = authorTokens.length
    ? markMatchingTokens(currentTokens, authorTokens, 4)
    : new Array(currentTokens.length).fill(false);

  const originByToken: ProvenanceSegment["origin"][] = currentTokens.map((_, index) => {
    if (inheritedFromAuthor[index]) return "AUTHOR";
    if (inheritedFromAi[index]) return "AI";
    return "AUTHOR_AFTER_AI";
  });

  // Segmentamos preservando integralmente espaços, pontuação e quebras de linha
  // do manuscrito. A cor é somente uma visualização editorial; o texto não muda.
  const segments: ProvenanceSegment[] = [];
  let cursor = 0;

  for (let i = 0; i < currentTokens.length; i += 1) {
    const token = currentTokens[i];
    const origin = originByToken[i];
    const previousOrigin = i > 0 ? originByToken[i - 1] : origin;

    if (token.start > cursor) {
      segments.push({
        text: current.slice(cursor, token.start),
        origin: previousOrigin,
      });
    }

    segments.push({ text: current.slice(token.start, token.end), origin });
    cursor = token.end;
  }

  if (cursor < current.length) {
    segments.push({
      text: current.slice(cursor),
      origin: originByToken[originByToken.length - 1] || "AUTHOR_AFTER_AI",
    });
  }

  return mergeProvenanceSegments(segments);
}


export default function ChapterEditorPage() {
  const nav = useNavigate();
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const chapterId = positiveInt(params.id);
  const isNewChapter = params.id === "new";
  const NEW_CHAPTER_DRAFT_KEY = "hdud_new_chapter_draft";
  const editorialMode = searchParams.get("mode") === "editorial";
  const bookId = positiveInt(searchParams.get("bookId"));
  const backToCollection = bookId ? `/books` : `/chapters`;
  const backLabel = bookId ? "← Livro" : "← Capítulos";
  const manuscriptRef = useRef<HTMLTextAreaElement | null>(null);

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [memories, setMemories] = useState<Memory[]>([]);
  const [inventory, setInventory] = useState<Memory[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [selectionDirty, setSelectionDirty] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [enforcementBlock, setEnforcementBlock] = useState<{ kind: EnforcementLimitKind; detail?: string } | null>(null);
  const [provenance, setProvenance] = useState<ChapterProvenance | null>(null);
  const [regenerationProposal, setRegenerationProposal] = useState<RegenerationProposal | null>(null);

  const provenanceSegments = useMemo(() => {
    const persisted = Array.isArray(provenance?.segments) ? provenance!.segments! : [];
    const persistedText = persisted.map((segment) => String(segment?.text ?? "")).join("");

    // GAP #16 — depois de salva, a tela usa exclusivamente a proveniência persistida
    // pelo backend. Enquanto o autor ainda está digitando (ou avaliando uma proposta),
    // o fallback local serve apenas como pré-visualização e nunca vira evidência de auditoria.
    if (!regenerationProposal && persisted.length && persistedText === body) {
      return persisted.map((segment) => ({
        text: String(segment?.text ?? ""),
        origin: segment?.origin === "AI_GENERATED"
          ? "AI"
          : segment?.origin === "AUTHOR_SOURCE"
            ? "AUTHOR"
            : "AUTHOR_AFTER_AI",
      } as ProvenanceSegment));
    }

    const previewAiSource = regenerationProposal?.body ?? provenance?.ai?.source_content ?? null;
    return buildProvenanceSegments(
      body,
      previewAiSource,
      provenance?.ai?.author_sources ?? [],
    );
  }, [body, regenerationProposal, provenance?.segments, provenance?.ai?.source_content, provenance?.ai?.author_sources]);
  const hasAiProvenance = Boolean(
    regenerationProposal ||
    (provenance?.has_ai_provenance && (provenance?.segments?.length || provenance?.ai?.source_content)),
  );

  const selectedIds = useMemo(() => memories.map((m) => m.memory_id), [memories]);
  const available = useMemo(() => inventory.filter((m) => !selectedIds.includes(m.memory_id) && (!search.trim() || `${m.title || ""} ${m.content || ""}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")))), [inventory, selectedIds, search]);

  function quotaKindFromError(err: any): EnforcementLimitKind | null {
    const payload: any = err?.payload || {};
    const raw = `${payload?.reason_code || ""} ${payload?.code || ""} ${payload?.error_code || ""} ${payload?.type || ""} ${err?.message || ""} ${payload?.error || ""} ${payload?.detail || ""}`.toUpperCase();
    if (raw.includes("REGENERATION") || raw.includes("REGENERA")) return "REGENERATION";
    if (raw.includes("PLAN_MONTHLY_QUOTA_EXCEEDED") || raw.includes("GERAÇÕES NARRATIVAS") || raw.includes("GERACOES NARRATIVAS") || raw.includes("FRANQUIA MENSAL")) return "NARRATIVE";
    return null;
  }


  function notify(kind: Toast["kind"], message: string) {
    setToast({ kind, message });
    window.setTimeout(() => setToast(null), 3500);
  }

  async function load() {
    if (isNewChapter) {
      setLoading(true);
      try {
        const raw = sessionStorage.getItem(NEW_CHAPTER_DRAFT_KEY);
        const draft = raw ? JSON.parse(raw) : null;
        if (!draft?.title || !Array.isArray(draft?.memory_ids) || !draft.memory_ids.length) {
          nav("/chapters", { replace: true });
          return;
        }
        const payload = await apiJson<any>("/api/memories");
        const all = memoriesOf(payload);
        const wanted = new Set(draft.memory_ids.map(Number));
        setChapter({ chapter_id: 0, title: String(draft.title), description: draft.description ?? null, body: "", status: "DRAFT" });
        setTitle(String(draft.title));
        setBody("");
        setProvenance(null);
        setMemories(all.filter((m) => wanted.has(m.memory_id)));
        setSelectionDirty(false);
      } catch (err: any) {
        notify("err", err?.message || "Não conseguimos preparar o novo capítulo.");
      } finally { setLoading(false); }
      return;
    }
    if (!chapterId) return;
    setLoading(true);
    try {
      const [detail, linked, provenancePayload] = await Promise.all([
        apiJson<any>(`/api/chapters/${chapterId}`),
        apiJson<any>(`/api/chapters/${chapterId}/memories`),
        apiJson<ChapterProvenance>(`/api/chapters/${chapterId}/provenance`).catch(() => null),
      ]);
      const normalized = chapterOf(detail);
      if (!normalized) throw new Error("Capítulo inválido.");
      setChapter(normalized);
      setTitle(normalized.title);
      setBody(normalized.body);
      setProvenance(provenancePayload);
      setMemories(memoriesOf(linked));
      setSelectionDirty(false);
    } catch (err: any) {
      notify("err", err?.message || "Não conseguimos abrir o capítulo.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [chapterId, isNewChapter]);

  useEffect(() => {
    autoGrowTextarea(manuscriptRef.current, 420);
  }, [body, editorialMode]);

  async function saveChapter(silent = false) {
    if (!chapterId || !chapter) return false;
    if (title.trim().length < 2 || body.trim().length < 20) {
      notify("warn", "Preencha o título e mantenha um manuscrito válido.");
      return false;
    }
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}`, {
        method: "PUT",
        body: JSON.stringify({ title: title.trim(), description: chapter.description ?? null, body, status: chapter.status }),
      });
      setChapter((current) => current ? { ...current, title: title.trim(), body } : current);
      if (!silent) {
        notify("ok", "Capítulo salvo com sucesso.");
        const query = bookId ? `?bookId=${bookId}` : "";
        nav(`/chapters/${chapterId}${query}`, { replace: true });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return true;
    } catch (err: any) {
      notify("err", err?.message || "Não conseguimos salvar o capítulo.");
      return false;
    } finally { setBusy(false); }
  }

  async function openPicker() {
    setPickerOpen(true);
    setSearch("");
    try {
      const payload = await apiJson<any>("/api/memories");
      setInventory(memoriesOf(payload));
    } catch (err: any) { notify("err", err?.message || "Não conseguimos carregar suas memórias."); }
  }

  async function addMemory(memory: Memory) {
    if (!chapterId) return;
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}/memories/${memory.memory_id}`, { method: "POST", body: JSON.stringify({ is_primary: 0 }) });
      setPickerOpen(false);
      await load();
      setSelectionDirty(true);
      notify("ok", "Memória inserida. Gere um novo manuscrito.");
    } catch (err: any) { notify("err", err?.message || "Não conseguimos inserir a memória."); }
    finally { setBusy(false); }
  }

  async function removeMemory(memory: Memory) {
    if (!chapterId || memories.length <= 1) { notify("warn", "O capítulo precisa manter ao menos uma memória."); return; }
    if (!window.confirm(`Remover “${memory.title || "esta memória"}” deste capítulo?`)) return;
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}/memories/${memory.memory_id}`, { method: "DELETE" });
      await load();
      setSelectionDirty(true);
      notify("ok", "Memória removida. Gere um novo manuscrito.");
    } catch (err: any) { notify("err", err?.message || "Não conseguimos remover a memória."); }
    finally { setBusy(false); }
  }

  async function moveMemory(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (!chapterId || target < 0 || target >= memories.length) return;
    const next = [...memories];
    [next[index], next[target]] = [next[target], next[index]];
    setMemories(next.map((m, i) => ({ ...m, sort_order: i + 1 })));
    setBusy(true);
    try {
      for (let i = 0; i < next.length; i += 1) {
        await apiJson(`/api/chapters/${chapterId}/memories/${next[i].memory_id}/order`, { method: "PUT", body: JSON.stringify({ sort_order: i + 1 }) });
      }
      setSelectionDirty(true);
      notify("ok", "Ordem narrativa atualizada. Gere um novo manuscrito.");
    } catch (err: any) { await load(); notify("err", err?.message || "Não conseguimos atualizar a ordem."); }
    finally { setBusy(false); }
  }

  async function regenerate() {
    if (!memories.length) return;

    // No fluxo de capítulo novo, a persistência técnica acontece imediatamente
    // antes da primeira geração. Se a geração for bloqueada pelo enforcement,
    // esse registro não pode sobreviver como capítulo órfão.
    let provisionalChapterId: number | null = null;

    setBusy(true);
    try {
      if (isNewChapter) {
        const raw = sessionStorage.getItem(NEW_CHAPTER_DRAFT_KEY);
        const draft = raw ? JSON.parse(raw) : null;
        if (!draft) throw new Error("Rascunho do capítulo não encontrado.");

        const created = await apiJson<any>("/api/chapters", {
          method: "POST",
          body: JSON.stringify({ title: title.trim(), description: draft.description ?? null, body: "", status: "DRAFT" }),
        });

        const cid = positiveInt(
          created?.chapter_id ??
          created?.id ??
          created?.chapter?.chapter_id ??
          created?.data?.chapter_id
        );

        if (!cid) throw new Error("O capítulo foi criado, mas o identificador retornado é inválido.");
        provisionalChapterId = cid;

        for (const memory of memories) {
          await apiJson(`/api/chapters/${cid}/memories/${memory.memory_id}`, {
            method: "POST",
            body: JSON.stringify({ is_primary: 0 }),
          });
        }

        await apiJson<any>(`/api/chapters/${cid}/regenerate`, {
          method: "POST",
          body: JSON.stringify({ title: title.trim() || null }),
        });

        // Só deixa de ser provisório depois que a geração realmente passou.
        provisionalChapterId = null;
        sessionStorage.removeItem(NEW_CHAPTER_DRAFT_KEY);
        nav(`/chapters/${cid}?mode=editorial`, { replace: true });
        return;
      }

      const payload = await apiJson<any>(`/api/chapters/${chapterId}/regenerate`, {
        method: "POST",
        body: JSON.stringify({ title: title.trim() || null }),
      });

      const nextBody = String(
        payload?.body ??
        payload?.content ??
        payload?.manuscript ??
        payload?.chapter?.body ??
        payload?.current_version?.body ??
        ""
      );

      if (payload?.proposal) {
        const generationId = positiveInt(payload?.generation_id ?? payload?.meta?.generation_id);
        const sourceVersionId = positiveInt(payload?.source_version_id);
        if (!generationId || !sourceVersionId || !nextBody.trim()) throw new Error("A proposta foi gerada, mas retornou incompleta.");
        setRegenerationProposal({ generation_id: generationId, source_version_id: sourceVersionId, title: String(payload?.title ?? title), description: payload?.description ?? chapter?.description ?? null, body: nextBody });
        setTitle(String(payload?.title ?? title));
        setBody(nextBody);
        setSelectionDirty(false);
        notify("ok", "Proposta gerada. Aceite para incorporá-la ao capítulo ou descarte para manter o manuscrito atual.");
      } else {
        if (nextBody.trim()) setBody(nextBody);
        await load();
        setSelectionDirty(false);
        notify("ok", "Novo manuscrito gerado somente com as memórias do capítulo.");
      }
    } catch (err: any) {
      const kind = quotaKindFromError(err);

      if (kind) {
        // Enforcement negou a primeira geração:
        // remove o capítulo técnico criado para a tentativa e encerra o draft.
        if (provisionalChapterId) {
          try {
            await apiJson(`/api/chapters/${provisionalChapterId}`, { method: "DELETE" });
          } catch {
            // O modal de enforcement continua sendo prioritário.
            // Se a limpeza falhar, o backend/log deve revelar o resíduo para auditoria.
          }
        }

        if (isNewChapter) {
          sessionStorage.removeItem(NEW_CHAPTER_DRAFT_KEY);
        }

        setToast(null);
        setEnforcementBlock({ kind });
      } else {
        notify("err", err?.message || "Não conseguimos gerar o novo manuscrito.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function acceptRegenerationProposal() {
    if (!chapterId || !regenerationProposal) return;
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}/regenerate/accept`, { method: "POST", body: JSON.stringify({ generation_id: regenerationProposal.generation_id, source_version_id: regenerationProposal.source_version_id, title: title.trim(), description: regenerationProposal.description ?? chapter?.description ?? null, body }) });
      setRegenerationProposal(null);
      await load();
      notify("ok", "Proposta aceita, salva automaticamente e incorporada ao capítulo.");
    } catch (err: any) { notify("err", err?.message || "Não conseguimos aceitar a proposta."); }
    finally { setBusy(false); }
  }

  async function discardRegenerationProposal() {
    if (!chapterId || !regenerationProposal) return;
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}/regenerate/discard`, { method: "POST", body: JSON.stringify({ generation_id: regenerationProposal.generation_id, source_version_id: regenerationProposal.source_version_id }) });
      setRegenerationProposal(null);
      await load();
      notify("ok", "Proposta descartada. O manuscrito anterior foi mantido.");
    } catch (err: any) { notify("err", err?.message || "Não conseguimos descartar a proposta."); }
    finally { setBusy(false); }
  }

  async function publish() {
    if (!chapterId || !chapter) return;
    if (selectionDirty) { notify("warn", "A composição mudou. Gere um novo manuscrito antes de publicar."); return; }
    const saved = await saveChapter(true);
    if (!saved) return;
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}/publish`, { method: "POST" });
      await load();
      notify("ok", "Capítulo publicado com sucesso.");
    } catch (err: any) {
      const pending = Array.isArray(err?.payload?.pending_requirements) ? ` (${err.payload.pending_requirements.join(", ")})` : "";
      notify("err", `${err?.message || "Não conseguimos publicar o capítulo."}${pending}`);
    } finally { setBusy(false); }
  }

  async function unpublish() {
    if (!chapterId) return;
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}/unpublish`, { method: "POST" });
      await load();
      notify("ok", "Capítulo retirado da publicação.");
    } catch (err: any) { notify("err", err?.message || "Não conseguimos despublicar o capítulo."); }
    finally { setBusy(false); }
  }


  async function deleteChapter() {
    if (!chapterId || busy) return;
    setBusy(true);
    try {
      await apiJson(`/api/chapters/${chapterId}`, { method: "DELETE" });
      setDeleteOpen(false);
      nav("/chapters", { replace: true });
    } catch (err: any) {
      notify("err", err?.message || "Não conseguimos excluir o capítulo.");
    } finally { setBusy(false); }
  }

  function enterEditorial() {
    const next: Record<string, string> = { mode: "editorial" };
    if (bookId) next.bookId = String(bookId);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function leaveEditorial() {
    if (isNewChapter) { sessionStorage.removeItem(NEW_CHAPTER_DRAFT_KEY); nav("/chapters", { replace: true }); return; }
    const next: Record<string, string> = {};
    if (bookId) next.bookId = String(bookId);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (loading) return <main className="cec-page"><style>{css}</style><EnforcementLimitModal open={!!enforcementBlock} kind={enforcementBlock?.kind} detail={enforcementBlock?.detail} onAcknowledge={() => nav("/chapters", { replace: true })} onViewPlan={() => nav("/plans")} /><div className="cec-shell"><p>Preparando o capítulo...</p></div></main>;
  if (!chapter) return <main className="cec-page"><style>{css}</style><div className="cec-shell"><p>Capítulo não encontrado.</p></div></main>;

  if (!editorialMode && !isNewChapter) {
    const paragraphs = chapterParagraphs(chapter.body, chapter.title);
    const placements = editorialImagePlacements(paragraphs.length, memories);
    const imagesByParagraph = new Map<number, EditorialPlacement[]>();
    placements.forEach((placement) => {
      const current = imagesByParagraph.get(placement.paragraphIndex) || [];
      current.push(placement);
      imagesByParagraph.set(placement.paragraphIndex, current);
    });

    return (
      <main className="cec-page"><style>{css}</style><EnforcementLimitModal open={!!enforcementBlock} kind={enforcementBlock?.kind} detail={enforcementBlock?.detail} onAcknowledge={() => nav("/chapters", { replace: true })} onViewPlan={() => nav("/plans")} /><div className="reader-shell">
        <header className="reader-toolbar">
          <button onClick={() => nav(backToCollection)}>{backLabel}</button>
          <div className="reader-actions">
            <button onClick={enterEditorial}>Editar capítulo</button><button className="danger-action" onClick={()=>setDeleteOpen(true)} disabled={busy}>Excluir capítulo</button>
            {chapter.status === "PUBLIC"
              ? <button onClick={unpublish} disabled={busy}>Despublicar</button>
              : <button className="primary" onClick={publish} disabled={busy}>Publicar</button>}
          </div>
        </header>
        <article className="reader-paper">
          <div className="chapter-label">CAPÍTULO</div>
          <h1>{chapter.title}</h1>
          <div className="continuous-copy">
            {paragraphs.length ? paragraphs.map((paragraph, paragraphIndex) => (
              <React.Fragment key={`paragraph-${paragraphIndex}`}>
                {(imagesByParagraph.get(paragraphIndex) || []).map(({ memory, imageIndex }) => {
                  const image = memoryImage(memory);
                  if (!image) return null;
                  const side = imageIndex % 2 === 0 ? "left" : "right";
                  return (
                    <figure
                      key={`image-${memory.memory_id}`}
                      className={`reader-image reader-image-${side}`}
                    >
                      <img
                        src={image}
                        alt={memory.title || "Imagem do capítulo"}
                        onLoad={classifyEditorialImage}
                      />
                    </figure>
                  );
                })}
                <p className="reader-paragraph">{paragraph}</p>
              </React.Fragment>
            )) : <p className="reader-paragraph">{chapter.body}</p>}
            <div className="clear"/>
          </div>
        </article>
        {toast ? <div className={`toast ${toast.kind}`}>{toast.message}</div> : null}
        {deleteOpen ? <div className="modal-backdrop" onMouseDown={()=>!busy&&setDeleteOpen(false)}><div className="delete-dialog" onMouseDown={(e)=>e.stopPropagation()}><span>CICLO EDITORIAL</span><h2>Excluir este capítulo?</h2><p>O capítulo sairá do fluxo ativo e do Feed. As versões permanecem preservadas para rastreabilidade.</p><div><button onClick={()=>setDeleteOpen(false)} disabled={busy}>Cancelar</button><button className="danger-confirm" onClick={deleteChapter} disabled={busy}>{busy ? "Excluindo…" : "Excluir capítulo"}</button></div></div></div> : null}
      </div></main>
    );
  }

  return (
    <main className="cec-page"><style>{css}</style><EnforcementLimitModal open={!!enforcementBlock} kind={enforcementBlock?.kind} detail={enforcementBlock?.detail} onAcknowledge={() => nav("/chapters", { replace: true })} onViewPlan={() => nav("/plans")} /><div className="cec-shell">
      <nav className="cec-breadcrumb" aria-label="Navegação do capítulo"><button className="cec-back-link" onClick={leaveEditorial} disabled={busy}><span>Capítulo</span><b>/</b><strong>{title || chapter.title || "Revisar capítulo"}</strong></button></nav>

      <section className="cec-hero"><span>CHAPTER EDITORIAL COMPOSER</span><h1>Revisar capítulo</h1><p>Escolha as memórias, organize a ordem narrativa e gere novamente o manuscrito.</p></section>

      {toast ? <div className={`notice ${toast.kind}`}>{toast.message}</div> : null}

      <section className="memory-section"><div className="section-head"><div><span>MATÉRIA-PRIMA</span><h2>Memórias do capítulo</h2></div></div>
        <div className="memory-list">{memories.map((memory, index) => <article className="memory-row" key={memory.memory_id}>{memoryImage(memory) ? <img src={memoryImage(memory)!} alt=""/> : <div className="memory-placeholder">HDUD</div>}<div className="memory-copy"><small>MEMÓRIA {String(index + 1).padStart(2,"0")}</small><h3>{memory.title || "Memória sem título"}</h3><p>{clean(memory.excerpt || memory.content).slice(0, 230) || "Sem prévia disponível."}</p></div><div className="memory-actions"><button onClick={() => moveMemory(index,-1)} disabled={busy || index===0}>↑</button><button onClick={() => moveMemory(index,1)} disabled={busy || index===memories.length-1}>↓</button><button className="remove" onClick={() => removeMemory(memory)} disabled={busy}>Remover</button></div></article>)}</div>
      </section>

      <div className="regenerate-row"><button onClick={openPicker} disabled={busy}>+ Inserir memória</button><button className="generate" onClick={regenerate} disabled={busy || !memories.length || !!regenerationProposal}>{busy ? (body.trim() ? "Regenerando manuscrito…" : "Gerando manuscrito…") : (body.trim() ? "Regenerar manuscrito" : "Gerar manuscrito")}</button></div>

      <section className="manuscript-section"><div className="section-head"><div><span>MANUSCRITO</span><h2>Texto do capítulo</h2></div></div>
        {selectionDirty ? <div className="dirty-warning">A seleção ou a ordem das memórias mudou. Gere um novo manuscrito para consolidar o capítulo.</div> : null}{regenerationProposal ? <div className="proposal-warning"><strong>PROPOSTA DA IA</strong><span>Este texto ainda não alterou a versão corrente do capítulo. Ao aceitar, a proposta será salva automaticamente como nova versão.</span></div> : null}
        <input className="title-input" value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Título do capítulo"/>
        <div className={`provenance-editor${hasAiProvenance ? " provenance-editor-active" : ""}`}>
          {hasAiProvenance ? <div className="provenance-overlay" aria-hidden="true">{provenanceSegments.map((segment,index)=><span key={`${segment.origin}-${index}`} className={segment.origin === "AI" ? "provenance-ai" : "provenance-author"}>{segment.text}</span>)}</div> : null}
          <textarea ref={manuscriptRef} className={hasAiProvenance ? "provenance-input" : ""} value={body} onChange={(e)=>setBody(e.target.value)} onInput={(e)=>autoGrowTextarea(e.currentTarget, 420)} onKeyDown={(event)=>{ if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="a"){event.preventDefault(); event.currentTarget.select();}}} placeholder="O manuscrito aparecerá aqui..."/>
        </div>
        {regenerationProposal ? <div className="proposal-actions"><button className="danger-action" onClick={discardRegenerationProposal} disabled={busy}>{busy ? "Processando…" : "Descartar proposta"}</button><button className="primary" onClick={acceptRegenerationProposal} disabled={busy}>{busy ? "Salvando…" : "Aceitar proposta"}</button></div> : null}
        <div className="manuscript-actions"><button className="danger-action" onClick={()=>setDeleteOpen(true)} disabled={busy || isNewChapter}>Excluir capítulo</button><button onClick={() => saveChapter()} disabled={busy || isNewChapter || !!regenerationProposal}>Salvar capítulo</button>{chapter.status === "PUBLIC" ? <button onClick={unpublish} disabled={busy}>Despublicar</button> : <button className="primary" onClick={publish} disabled={busy || selectionDirty || isNewChapter || !!regenerationProposal}>Publicar</button>}</div>
      </section>

      {deleteOpen ? <div className="modal-backdrop" onMouseDown={()=>!busy&&setDeleteOpen(false)}><div className="delete-dialog" onMouseDown={(e)=>e.stopPropagation()}><span>CICLO EDITORIAL</span><h2>Excluir este capítulo?</h2><p>O capítulo sairá do fluxo ativo e do Feed. As versões permanecem preservadas para rastreabilidade.</p><div><button onClick={()=>setDeleteOpen(false)} disabled={busy}>Cancelar</button><button className="danger-confirm" onClick={deleteChapter} disabled={busy}>{busy ? "Excluindo…" : "Excluir capítulo"}</button></div></div></div> : null}
      {pickerOpen ? <div className="modal-backdrop" onMouseDown={()=>setPickerOpen(false)}><div className="picker" onMouseDown={(e)=>e.stopPropagation()}><div className="picker-head"><div><span>ACERVO</span><h2>Inserir memória</h2></div><button onClick={()=>setPickerOpen(false)}>Fechar</button></div><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Buscar uma memória..."/><div className="picker-list">{available.map((memory)=><button className="picker-item" key={memory.memory_id} onClick={()=>addMemory(memory)}><strong>{memory.title || "Memória sem título"}</strong><span>{clean(memory.content).slice(0,150)}</span></button>)}{!available.length ? <p>Nenhuma memória disponível.</p> : null}</div></div></div> : null}
    </div></main>
  );
}

const css = `
html,body,#root{min-height:100%;height:auto!important;overflow-y:auto!important}.cec-page{min-height:100vh;background:var(--hdud-background,#fffdf9);color:var(--hdud-text,#171714);font-family:Inter,system-ui,sans-serif}.cec-shell,.reader-shell{max-width:1240px;margin:0 auto;padding:22px}.cec-breadcrumb{display:flex;align-items:center;padding:12px 0 4px}.cec-back-link{display:inline-flex;align-items:center;gap:9px;border:0;background:transparent;border-radius:0;padding:4px 0;font-family:Georgia,serif;font-size:14px;font-weight:500;box-shadow:none}.cec-back-link span{color:#44506a}.cec-back-link b{font-weight:400;opacity:.28}.cec-back-link strong{font-weight:700;max-width:min(62vw,520px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cec-back-link:hover span{text-decoration:underline}.reader-toolbar{max-width:1080px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:10px 0 4px;position:relative;z-index:2;background:transparent}button{border:1px solid rgba(23,23,20,.15);background:#fff;border-radius:999px;padding:10px 16px;font-weight:700;cursor:pointer;color:inherit}button:disabled{opacity:.45;cursor:not-allowed}button.primary,.generate{background:#171714;color:#fff;border-color:#171714}.danger-action{color:#9b3028;border-color:rgba(155,48,40,.25);background:transparent}.danger-confirm{background:#9b3028;color:#fff;border-color:#9b3028}.delete-dialog{width:min(520px,100%);background:#fffdf9;border-radius:20px;padding:28px;box-shadow:0 30px 90px rgba(0,0,0,.25)}.delete-dialog span{font-size:11px;font-weight:900;letter-spacing:2px;opacity:.5}.delete-dialog h2{font:500 38px/1.08 Georgia,serif;margin:12px 0}.delete-dialog p{font:17px/1.6 Georgia,serif;opacity:.7}.delete-dialog>div{display:flex;justify-content:flex-end;gap:10px;margin-top:24px}.cec-actions,.reader-actions,.manuscript-actions{display:flex;gap:9px}.manuscript-actions{position:relative;z-index:3;clear:both;justify-content:flex-end;margin-top:26px;padding-top:20px;border-top:1px solid rgba(23,23,20,.10)}.regenerate-row{display:flex;justify-content:flex-end;align-items:center;gap:10px;max-width:1000px;margin:0 auto 8px;padding-top:14px}.cec-hero{padding:54px 0 34px;max-width:820px}.cec-hero span,.section-head span,.picker-head span,.chapter-label{font-size:11px;font-weight:900;letter-spacing:2.3px;opacity:.52}.cec-hero h1{font:500 clamp(44px,6vw,76px)/1.02 Georgia,serif;margin:16px 0}.cec-hero p{font:20px/1.6 Georgia,serif;opacity:.68}.memory-section,.manuscript-section{padding:30px 0 56px}.section-head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:20px}.section-head h2,.picker-head h2{font:500 34px/1.1 Georgia,serif;margin:7px 0 0}.memory-list{display:flex;flex-direction:column}.memory-row{display:grid;grid-template-columns:130px minmax(0,1fr) auto;gap:22px;align-items:center;padding:22px 0;border-bottom:1px solid rgba(23,23,20,.1)}.memory-row img,.memory-placeholder{width:130px;height:96px;object-fit:cover;border-radius:10px;background:#eee9df;display:grid;place-items:center;font-weight:900;opacity:.65}.memory-copy small{font-weight:900;letter-spacing:1.5px;opacity:.43}.memory-copy h3{font:500 25px/1.15 Georgia,serif;margin:7px 0}.memory-copy p{margin:0;line-height:1.55;opacity:.66}.memory-actions{display:flex;gap:7px;align-items:center}.memory-actions .remove{color:#a7352b}.manuscript-section{max-width:1000px;margin:0 auto}.title-input{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid rgba(23,23,20,.13);background:transparent;padding:20px 2px;font:500 40px/1.1 Georgia,serif;outline:none}.provenance-editor{position:relative;display:grid;width:100%;margin-top:24px;min-height:420px}.provenance-editor>*{grid-area:1/1}.manuscript-section textarea{position:relative;z-index:2;width:100%;height:auto;min-height:420px;box-sizing:border-box;margin:0;padding:0;border:0;outline:none;resize:none;overflow:hidden;background:transparent;font:20px/1.9 Georgia,serif;color:inherit}.provenance-overlay{position:relative;z-index:1;box-sizing:border-box;min-height:420px;pointer-events:none;white-space:pre-wrap;overflow-wrap:break-word;font:20px/1.9 Georgia,serif;color:inherit}.provenance-ai{color:#b42318}.provenance-author{color:inherit}.manuscript-section textarea.provenance-input{color:transparent;caret-color:var(--hdud-text,#171714)}.manuscript-section textarea.provenance-input::selection{background:rgba(68,80,106,.22);color:transparent}.manuscript-section textarea.provenance-input::placeholder{color:rgba(23,23,20,.42)}.proposal-warning{padding:16px 18px;border-radius:14px;margin:12px 0 20px;background:#fff5d8;display:flex;align-items:center;gap:14px;flex-wrap:wrap}.proposal-warning strong{font-size:11px;letter-spacing:1.7px}.proposal-warning span{flex:1;min-width:260px}.proposal-actions{display:flex;justify-content:flex-end;align-items:center;gap:10px;clear:both;margin-top:24px;padding-top:20px;border-top:1px solid rgba(23,23,20,.10)}.dirty-warning,.notice{padding:13px 16px;border-radius:12px;margin:12px 0 20px;background:#fff5d8}.notice.ok,.toast.ok{background:#eaf7ed}.notice.err,.toast.err{background:#fdebea}.reader-paper{max-width:1080px;margin:8px auto 60px;padding:clamp(38px,7vw,88px);background:#fffdf8;box-shadow:0 24px 70px rgba(36,29,20,.1)}.reader-paper h1{font:500 clamp(48px,7vw,82px)/1.02 Georgia,serif;letter-spacing:-2px;margin:20px 0 56px}.continuous-copy{display:block;min-width:0}.reader-paragraph{font:20px/1.9 Georgia,serif;margin:0 0 1.35em;white-space:pre-wrap;text-wrap:pretty;text-align:justify;text-justify:inter-word;hyphens:auto;-webkit-hyphens:auto;-ms-hyphens:auto;letter-spacing:.01em}.reader-image{width:min(42%,390px);margin-top:.35em;margin-bottom:1.05em;break-inside:avoid}.reader-image-left{float:left;margin-right:34px}.reader-image-right{float:right;margin-left:34px}.reader-image-tall{width:min(34%,310px)}.reader-image-wide{float:none!important;clear:both;width:min(100%,820px);margin:1.6em auto 1.35em}.reader-image img{display:block;width:100%;height:auto;max-height:520px;object-fit:contain;border-radius:12px}.clear{clear:both}.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:13px 18px;border-radius:12px;background:#fff5d8;box-shadow:0 12px 32px rgba(0,0,0,.14);z-index:50}.modal-backdrop{position:fixed;inset:0;background:rgba(20,18,14,.46);z-index:60;display:grid;place-items:center;padding:20px}.picker{width:min(760px,100%);max-height:82vh;overflow:auto;background:#fffdf9;border-radius:18px;padding:24px;box-shadow:0 30px 90px rgba(0,0,0,.25)}.picker-head{display:flex;justify-content:space-between;align-items:start}.picker>input{width:100%;box-sizing:border-box;margin:18px 0;padding:14px 16px;border:1px solid rgba(23,23,20,.15);border-radius:12px;background:#fff;font-size:16px}.picker-list{display:flex;flex-direction:column}.picker-item{border:0;border-radius:0;border-bottom:1px solid rgba(23,23,20,.1);text-align:left;background:transparent;padding:16px 2px;display:flex;flex-direction:column;gap:6px}.picker-item span{font-weight:400;opacity:.62}.picker-item:hover{background:rgba(23,23,20,.035)}
@media(max-width:760px){.cec-back-link strong{max-width:58vw}.reader-toolbar{align-items:flex-start;flex-wrap:wrap}.cec-actions,.reader-actions{flex-wrap:wrap}.memory-row{grid-template-columns:86px minmax(0,1fr)}.memory-row img,.memory-placeholder{width:86px;height:76px}.memory-actions{grid-column:1/-1;justify-content:flex-end}.reader-image,.reader-image-left,.reader-image-right,.reader-image-tall,.reader-image-wide{float:none!important;clear:both;width:100%;margin:24px 0}.reader-paper{padding:32px 24px}.section-head{align-items:flex-start;flex-direction:column}}
`;
