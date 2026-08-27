import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import EnforcementLimitModal, { type EnforcementLimitKind } from "../components/quota/EnforcementLimitModal";

type MemoryOrigin = "AI" | "AUTHOR";

type Memory = {
  memory_id: number;
  title?: string;
  content?: string;
  excerpt?: string | null;
  memory_date?: string | null;
  editorial_origin?: MemoryOrigin;
  origin?: MemoryOrigin;
  image_url?: string | null;
  cover_url?: string | null;
  media_url?: string | null;
  media_id?: number | null;
  sort_order?: number | null;
  narrative_order?: number | null;
};

type StoryPayload = {
  story?: any;
  has_ai_manuscript?: boolean;
  memories?: Memory[];
  selected_memory_ids?: number[];
  draft?: any;
  timeline?: any[];
};

function getToken(): string | null {
  return localStorage.getItem("hdud_access_token") || localStorage.getItem("HDUD_TOKEN") || localStorage.getItem("access_token") || localStorage.getItem("token");
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { "Content-Type": "application/json", ...((init?.headers as Record<string, string>) || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path, { ...init, headers });
  const data = await response.json().catch(() => null);
  if (response.status === 401) window.location.assign("/login");
  if (!response.ok) {
    const error = new Error(data?.error || data?.detail || "Falha ao conversar com a HDUD.") as Error & { status?: number; payload?: unknown };
    error.status = response.status;
    error.payload = data;
    throw error;
  }
  return data as T;
}

function clean(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function memoryText(memory: Memory): string {
  return clean(memory.excerpt || memory.content || "");
}

function memoryOrigin(memory: Memory): MemoryOrigin {
  const value = clean(memory.editorial_origin || memory.origin).toUpperCase();
  return value === "AUTHOR" || value === "AUTOR" ? "AUTHOR" : "AI";
}

function withMemoryOrigin(memory: Memory, origin: MemoryOrigin): Memory {
  return { ...memory, editorial_origin: origin, origin };
}

function toPositiveInt(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function isHypothesisKey(value: string): boolean {
  return /^hypothesis_[a-z0-9_:-]+$/i.test(String(value || "").trim());
}

function autoGrowTextarea(element: HTMLTextAreaElement | null, minimum = 420) {
  if (!element) return;
  element.style.height = "auto";
  element.style.height = `${Math.max(minimum, element.scrollHeight)}px`;
}


export default function StoryEditorialPage() {
  const params = useParams();
  const routeKey = decodeURIComponent(String(params.storyId || params.id || "").trim());
  const numericStoryId = toPositiveInt(routeKey);
  const hypothesisId = isHypothesisKey(routeKey) ? routeKey : null;
  const nav = useNavigate();
  const manuscriptRef = useRef<HTMLTextAreaElement | null>(null);

  const endpoint = (numericPath: string, hypothesisPath: string): string => {
    if (hypothesisId) return `/api/stories/hypotheses/${encodeURIComponent(hypothesisId)}${hypothesisPath}`;
    return `/api/stories/${numericStoryId}${numericPath}`;
  };

  const [story, setStory] = useState<any>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [available, setAvailable] = useState<Memory[]>([]);
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draft, setDraft] = useState<any>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [converting, setConverting] = useState(false);
  const [savedStoryId, setSavedStoryId] = useState<number | null>(null);
  const [isPersistedStory, setIsPersistedStory] = useState(false);
  const [originalHypothesisId, setOriginalHypothesisId] = useState<string | null>(hypothesisId);
  const [sourceStoryId, setSourceStoryId] = useState<number | null>(null);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectionDirty, setSelectionDirty] = useState(false);
  const [hasAiManuscript, setHasAiManuscript] = useState(false);
  const [enforcementBlock, setEnforcementBlock] = useState<{ kind: EnforcementLimitKind; detail?: string } | null>(null);

  const selectedMemories = useMemo(() => {
    const byId = new Map(memories.map((memory) => [memory.memory_id, memory]));
    return selectedIds.map((id) => byId.get(id)).filter((memory): memory is Memory => Boolean(memory));
  }, [memories, selectedIds]);
  const editorialMemoryOrigins = useMemo(() => Object.fromEntries(
    selectedMemories.map((memory) => [String(memory.memory_id), memoryOrigin(memory)])
  ), [selectedMemories]);
  const canGenerate = selectedIds.length > 0 && !generating;
  const canApprove = title.trim().length >= 2 && content.trim().length >= 20 && selectedIds.length > 0 && !selectionDirty && !approving;

  function quotaKindFromError(err: any): EnforcementLimitKind | null {
    const payload: any = err?.payload || {};
    const code = clean(payload?.reason_code || payload?.code || payload?.error_code || payload?.type || "").toUpperCase();
    const message = clean(err?.message || payload?.error || payload?.detail || "").toUpperCase();

    if (code.includes("REGENERATION") || message.includes("REGENERA")) return "REGENERATION";
    if (
      code.includes("PLAN_MONTHLY_QUOTA_EXCEEDED") ||
      code.includes("NARRATIVE") ||
      message.includes("GERAÇÕES NARRATIVAS") ||
      message.includes("GERACOES NARRATIVAS") ||
      message.includes("FRANQUIA MENSAL")
    ) {
      return "NARRATIVE";
    }
    return null;
  }



useEffect(() => {
    if (!numericStoryId && !hypothesisId) {
      setError("Identificador da história inválido.");
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const payload = await apiJson<StoryPayload>(endpoint("/editorial-selection", "/editorial-selection"));
        setHasAiManuscript(Boolean(payload.has_ai_manuscript));
        const nextStory = payload.story || {};
        const nextDraft = payload.draft || nextStory.draft || null;

        const storyOrigin = clean(
          nextStory?.origin ??
          nextDraft?.origin ??
          (payload as any)?.origin ??
          ""
        ).toUpperCase();

        const authorCreatedStory =
          storyOrigin === "CREATED_BY_AUTHOR" ||
          clean(nextStory?.story_type).toLowerCase() === "manual_author" ||
          clean(nextDraft?.story_type).toLowerCase() === "manual_author";

        /*
         * GO LIVE 009.0.2
         * Em uma História iniciada por "Começar uma história", a curadoria
         * inicial pertence integralmente ao autor. A origem recebida em cada
         * memória não pode sobrescrever a origem editorial da Story.
         */
        const nextMemories = (Array.isArray(payload.memories) ? payload.memories : [])
          .map((memory) =>
            withMemoryOrigin(
              memory,
              authorCreatedStory ? "AUTHOR" : memoryOrigin(memory),
            )
          );

        setStory(nextStory);
        setMemories(nextMemories);
        const initialSelectedIds = Array.isArray(payload.selected_memory_ids)
          ? payload.selected_memory_ids.map(Number).filter(Boolean)
          : [...nextMemories]
              .sort((a, b) => Number(a.narrative_order || a.sort_order || 0) - Number(b.narrative_order || b.sort_order || 0))
              .map((memory) => memory.memory_id);
        setSelectedIds(initialSelectedIds);
        const savedContent = String(
          nextDraft?.narrative_content ??
          nextDraft?.content ??
          nextStory.narrative_content ??
          nextStory.content ??
          nextStory.summary ??
          ""
        );
        setDraft(nextDraft);
        setTitle(clean(nextDraft?.title || nextStory.title || nextStory.suggested_title || "História descoberta"));
        setSubtitle(clean(nextDraft?.subtitle || nextStory.central_question || nextStory.question || nextStory.subtitle || ""));
        setContent(savedContent);
        const persistedId = toPositiveInt(nextStory.persisted_story_id ?? (payload as any)?.persisted_story_id);
        const loadedPersisted = Boolean((payload as any)?.persisted || persistedId);
        const resolvedStoryId = toPositiveInt(nextStory.story_id);
        const resolvedSourceStoryId = toPositiveInt(
          nextStory.source_story_id ??
          nextDraft?.source_story_id ??
          (loadedPersisted ? null : resolvedStoryId)
        );
        const resolvedHypothesisId = clean(
          nextStory.hypothesis_id ??
          nextStory.story_key ??
          nextDraft?.hypothesis_id ??
          hypothesisId ??
          ""
        ) || null;
        setIsPersistedStory(loadedPersisted);
        setSavedStoryId(persistedId);
        setSourceStoryId(resolvedSourceStoryId);
        setOriginalHypothesisId(resolvedHypothesisId);
        setSelectionDirty(false);
      } catch (err: any) {
        setError(err?.message || "Não conseguimos abrir esta descoberta.");
      } finally {
        setLoading(false);
      }
    })();
  }, [routeKey]);

  useEffect(() => {
    autoGrowTextarea(manuscriptRef.current, 420);
  }, [content]);

  async function openMemoryPicker() {
    setPickerOpen(true);
    try {
      const payload = await apiJson<{ memories?: Memory[] }>(`${endpoint("/available-memories", "/available-memories")}?limit=200&search=${encodeURIComponent(search)}`);
      setAvailable(Array.isArray(payload.memories) ? payload.memories : []);
    } catch (err: any) {
      setError(err?.message || "Não conseguimos carregar suas memórias.");
    }
  }

  function invalidateDraft(messageText: string) {
    setDecisionOpen(false);
    setSelectionDirty(true);
    setMessage(messageText);
  }

  function toggleMemory(memoryId: number) {
    setSelectedIds((current) => current.includes(memoryId) ? current.filter((id) => id !== memoryId) : [...current, memoryId]);
    invalidateDraft("A seleção mudou. Gere um novo manuscrito.");
  }

  function moveMemory(memoryId: number, direction: -1 | 1) {
    setSelectedIds((current) => {
      const index = current.indexOf(memoryId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    invalidateDraft("A ordem narrativa mudou. Gere um novo manuscrito.");
  }

  function memoryImage(memory: Memory): string {
    return clean(memory.image_url || memory.cover_url || memory.media_url || "");
  }

  function toggleAllMemories() {
    const allIds = memories.map((memory) => memory.memory_id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : allIds);
    invalidateDraft(allSelected ? "Todas as memórias foram desmarcadas." : "Todas as memórias foram selecionadas. Gere um novo manuscrito.");
  }

  function addMemory(memory: Memory) {
    const authorMemory = withMemoryOrigin(memory, "AUTHOR");
    setMemories((current) => current.some((item) => item.memory_id === authorMemory.memory_id) ? current : [...current, authorMemory]);
    setSelectedIds((current) => current.includes(authorMemory.memory_id) ? current : [...current, authorMemory.memory_id]);
    setPickerOpen(false);
    invalidateDraft("Memória inserida. Gere um novo manuscrito.");
  }

  function selectEntireManuscript(element: HTMLTextAreaElement | null = manuscriptRef.current) {
    if (!element || element.disabled) return;

    element.focus({ preventScroll: true });

    const applySelection = () => {
      element.setSelectionRange(0, element.value.length, "forward");
    };

    applySelection();
    requestAnimationFrame(applySelection);
  }

  function handleManuscriptKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const isSelectAll =
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      (event.key.toLowerCase() === "a" || event.code === "KeyA");

    if (!isSelectAll) return;

    event.preventDefault();
    event.stopPropagation();
    selectEntireManuscript(event.currentTarget);
  }


  async function generateManuscript() {
    if (!canGenerate) return;
    setGenerating(true);
    setError(null);
    setMessage(null);
    setDecisionOpen(false);
    try {
      const persistedHypothesisId = clean(originalHypothesisId || hypothesisId || story?.hypothesis_id || story?.story_key || draft?.hypothesis_id || "");
      const generatePath = persistedHypothesisId
        ? `/api/stories/hypotheses/${encodeURIComponent(persistedHypothesisId)}/materialize`
        : endpoint("/generate", "/materialize");
      const payload = await apiJson<StoryPayload>(generatePath, {
        method: "POST",
        body: JSON.stringify({
          selected_memory_ids: selectedIds,
          memories: selectedMemories.map((memory, index) => ({ ...memory, narrative_order: index + 1 })),
          limit: 300,
          forceGenerate: true,
        }),
      });
      const nextDraft = payload.draft || {};
      setDraft(nextDraft);
      setTitle(clean(nextDraft.title || title));
      setSubtitle(clean(nextDraft.subtitle || subtitle));
      setContent(String(nextDraft.narrative_content || nextDraft.content || "").trim());
      setHasAiManuscript(true);
      setSelectionDirty(false);
      if (Array.isArray(payload.memories)) setMemories((current) => {
        const byId = new Map(current.map((item) => [item.memory_id, item]));
        payload.memories!.forEach((item) => {
          const previous = byId.get(item.memory_id);
          const currentStoryOrigin = clean(
            story?.origin ??
            draft?.origin ??
            ""
          ).toUpperCase();
          const authorCreatedStory = currentStoryOrigin === "CREATED_BY_AUTHOR";
          byId.set(
            item.memory_id,
            withMemoryOrigin(
              { ...(previous || {}), ...item },
              authorCreatedStory
                ? "AUTHOR"
                : previous
                  ? memoryOrigin(previous)
                  : memoryOrigin(item),
            ),
          );
        });
        return [...byId.values()];
      });
      setMessage("Manuscrito gerado somente com as memórias selecionadas.");
    } catch (err: any) {
      const kind = quotaKindFromError(err);
      if (kind) {
        setError(null);
        setEnforcementBlock({ kind });
      } else {
        setError(err?.message || "Não conseguimos gerar o manuscrito.");
      }
    } finally {
      setGenerating(false);
    }
  }

  async function approveStory() {
    if (!canApprove) {
      setError(selectionDirty
        ? "Gere novamente o manuscrito com a seleção atual antes de aprovar."
        : "Preencha o título, mantenha ao menos uma memória selecionada e gere um manuscrito válido antes de aprovar.");
      return;
    }
    setApproving(true);
    setError(null);
    setMessage(null);
    try {
      const approvalPath = isPersistedStory && savedStoryId
        ? `/api/stories/${savedStoryId}/save`
        : hypothesisId
          ? `/api/stories/hypotheses/${encodeURIComponent(hypothesisId)}/approve`
          : `/api/stories/${numericStoryId}/approve`;

      const payload = await apiJson<any>(approvalPath, {
        method: "POST",
        body: JSON.stringify({
          origin: story?.origin || draft?.origin || "DISCOVERED_BY_AI",
          source_story_id: sourceStoryId,
          persisted_story_id: isPersistedStory ? savedStoryId : null,
          title,
          subtitle,
          content,
          narrative_content: content,
          selected_memory_ids: selectedIds,
          memories: selectedMemories.map((memory, index) => ({
            ...memory,
            narrative_order: index + 1,
            editorial_origin: memoryOrigin(memory),
            origin: memoryOrigin(memory),
          })),
          editorial_memory_origins: editorialMemoryOrigins,
          editorial_plan: draft?.editorial_plan || story?.editorial_plan || null,
          timeline: draft?.timeline || story?.timeline || [],
          lineage: draft?.lineage || story?.lineage || draft?.relationships || story?.relationships || [],
          relationships: draft?.relationships || story?.relationships || draft?.lineage || story?.lineage || [],
          hypothesis_id: originalHypothesisId || hypothesisId || draft?.hypothesis_id || story?.hypothesis_id || null,
          draft: {
            ...(draft || {}),
            title,
            subtitle,
            narrative_content: content,
            content,
            hypothesis_id: originalHypothesisId || hypothesisId || draft?.hypothesis_id || story?.hypothesis_id || null,
            origin: story?.origin || draft?.origin || "DISCOVERED_BY_AI",
            selected_memory_ids: selectedIds,
            editorial_memory_origins: editorialMemoryOrigins,
            approval_status: "APPROVED",
          },
        }),
      });
      const nextStoryId = toPositiveInt(payload?.story_id);
      if (!nextStoryId) throw new Error("A História foi salva sem um identificador válido.");
      setSavedStoryId(nextStoryId);
      setIsPersistedStory(true);
      setMessage("História salva com sucesso.");
      setDecisionOpen(true);
    } catch (err: any) {
      setError(err?.message || "Não conseguimos salvar a História.");
    } finally {
      setApproving(false);
    }
  }

  function keepAsStory() {
    setDecisionOpen(false);
    nav("/stories");
  }

  async function discardStory() {
    if (discarding) return;
    setDiscarding(true);
    setError(null);
    setMessage(null);
    try {
      const discardPath = isPersistedStory && savedStoryId
        ? `/api/stories/${savedStoryId}`
        : hypothesisId
          ? `/api/stories/hypotheses/${encodeURIComponent(hypothesisId)}/discard`
          : `/api/stories/${numericStoryId}/discard`;
      await apiJson<any>(discardPath, { method: isPersistedStory && savedStoryId ? "DELETE" : "POST" });
      setDiscardOpen(false);
      nav("/stories", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Não conseguimos descartar a História.");
      setDiscardOpen(false);
    } finally {
      setDiscarding(false);
    }
  }

  async function transformIntoChapter() {
    if (!savedStoryId || converting) return;
    setConverting(true);
    setError(null);
    try {
      const payload = await apiJson<any>("/api/chapters/from-story", {
        method: "POST",
        body: JSON.stringify({ story_id: savedStoryId }),
      });
      const chapterId = toPositiveInt(payload?.chapter_id);
      if (!chapterId) throw new Error("O Capítulo foi criado sem um identificador válido.");

      await apiJson<any>(`/api/stories/${savedStoryId}/materialized-as-chapter`, {
        method: "POST",
        body: JSON.stringify({ chapter_id: chapterId }),
      });

      setDecisionOpen(false);
      nav(`/chapters/${chapterId}`);
    } catch (err: any) {
      setError(err?.message || "Não conseguimos transformar a História em Capítulo.");
    } finally {
      setConverting(false);
    }
  }

  if (loading) return <main className="editorial-page"><div className="editorial-shell"><p>Preparando a seleção editorial...</p></div></main>;

  const allMemoriesSelected = memories.length > 0 && memories.every((memory) => selectedIds.includes(memory.memory_id));

  return (
    <main className="editorial-page">
      <EnforcementLimitModal
        open={!!enforcementBlock}
        kind={enforcementBlock?.kind}
        detail={enforcementBlock?.detail}
        onAcknowledge={() => nav("/stories", { replace: true })}
        onViewPlan={() => nav("/plans")}
      />
      <style>{`
        .editorial-page{min-height:100%;background:var(--hdud-background,#fffdf9);color:var(--hdud-text,#171714);padding:42px 0 80px}
        .editorial-shell{width:min(920px,calc(100% - 40px));margin:auto}
        .story-breadcrumb{display:flex;align-items:center;padding:4px 0 10px}.story-back-link{display:inline-flex;align-items:center;gap:9px;border:0;background:transparent;padding:4px 0;color:inherit;font-family:Georgia,serif;font-size:14px;font-weight:500;cursor:pointer}.story-back-link span{color:#44506a}.story-back-link b{font-weight:400;opacity:.28}.story-back-link strong{font-weight:700;max-width:min(62vw,520px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.story-back-link:hover span{text-decoration:underline}
        .eyebrow{margin:38px 0 8px;color:var(--hdud-gold,#a86d19);font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:800}
        h1{font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(42px,7vw,70px);line-height:.98;margin:0;font-weight:600}
        .question{font-family:"Cormorant Garamond",Georgia,serif;font-size:26px;color:var(--hdud-muted,#68645e);margin:18px 0 0}
        .section{border-top:1px solid rgba(120,110,95,.25);padding:30px 0;margin-top:34px}
        .section h2{font-family:"Cormorant Garamond",Georgia,serif;font-size:32px;margin:0 0 6px}
        .section-sub{color:var(--hdud-muted,#68645e);margin:0 0 22px}
        .memory-toolbar{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin:18px 0 10px}.story-generate-row{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:16px;padding-top:14px}
        .memory{display:grid;grid-template-columns:28px 72px 1fr auto;gap:14px;align-items:start;padding:16px 0;border-bottom:1px solid rgba(120,110,95,.16)}
        .memory input{width:19px;height:19px;margin-top:3px;accent-color:var(--hdud-gold,#a86d19)}
        .memory strong{font-size:16px}.memory-thumb{width:72px;height:72px;border-radius:12px;object-fit:cover;background:rgba(120,110,95,.08)}.memory-thumb-empty{display:grid;place-items:center;color:#586174;font-size:14px;font-weight:900;letter-spacing:.04em;background:#eee9df}.memory-order{display:flex;flex-direction:column;gap:6px}.memory-order button{width:32px;height:30px;border:1px solid rgba(120,110,95,.25);border-radius:9px;background:transparent;cursor:pointer}.memory-order button:disabled{opacity:.25;cursor:not-allowed}.memory p{margin:6px 0 0;color:var(--hdud-muted,#68645e);line-height:1.55}
        .memory-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.origin{font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:900;border-radius:999px;padding:4px 8px}.origin-ai{background:rgba(168,109,25,.1);color:var(--hdud-gold,#a86d19)}.origin-author{background:rgba(50,95,70,.1);color:#315f46}
        .stale{margin:14px 0 0;padding:12px 14px;border-left:3px solid var(--hdud-gold,#a86d19);background:rgba(168,109,25,.07);color:var(--hdud-muted,#68645e);line-height:1.5}
        .link-button{border:0;background:none;color:var(--hdud-gold,#a86d19);padding:10px 0;font-weight:800;cursor:pointer}
        .primary{border:0;background:var(--hdud-text,#171714);color:white;padding:14px 22px;border-radius:999px;font-weight:800;cursor:pointer}
        .primary:disabled{opacity:.4;cursor:not-allowed}.approve{background:var(--hdud-gold,#a86d19)}
        .secondary{border:1px solid rgba(120,110,95,.35);background:transparent;color:var(--hdud-text,#171714);padding:13px 20px;border-radius:999px;font-weight:800;cursor:pointer}.danger{border:0;background:transparent;color:#8a3028;padding:13px 8px;font-weight:800;cursor:pointer}.danger:disabled,.secondary:disabled{opacity:.55;cursor:not-allowed}
        .fields{display:grid;gap:16px}.fields input,.fields textarea{box-sizing:border-box;width:100%;border:1px solid rgba(120,110,95,.3);background:white;border-radius:12px;padding:14px;font:inherit;color:inherit}.fields textarea{height:auto;min-height:420px;line-height:1.75;resize:none;overflow:hidden}
        .editor-hint{font-size:13px;color:var(--hdud-muted,#68645e);margin:-6px 0 0}
        .message{margin:18px 0 0;padding:12px 14px;background:rgba(168,109,25,.08);border-radius:10px}.error{background:rgba(160,30,30,.08)}
        .overlay{position:fixed;inset:0;background:rgba(20,18,14,.5);display:grid;place-items:center;padding:24px;z-index:50}.modal{width:min(720px,100%);max-height:80vh;overflow:auto;background:#fffdf9;border-radius:20px;padding:26px;box-shadow:0 24px 80px rgba(20,18,14,.25)}.modal-head{display:flex;justify-content:space-between;gap:20px;align-items:center}.modal input{box-sizing:border-box;width:100%;margin:18px 0;border:1px solid rgba(120,110,95,.3);border-radius:12px;padding:13px}.close{border:0;background:none;font-size:26px;cursor:pointer}
        .story-manuscript-actions{display:flex;justify-content:flex-end;align-items:center;gap:12px;margin-top:24px;padding-top:20px;border-top:1px solid rgba(120,110,95,.2)}.action-hint{text-align:right;margin-top:10px}.decision{width:min(560px,100%);text-align:center}.decision h2{font-family:"Cormorant Garamond",Georgia,serif;font-size:38px;margin:0 0 10px}.decision p{color:var(--hdud-muted,#68645e);line-height:1.6}.decision-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:26px}@media(max-width:760px){.story-back-link strong{max-width:58vw}.story-generate-row,.story-manuscript-actions{flex-wrap:wrap;justify-content:flex-end}}
      `}</style>
      <div className="editorial-shell">
        <nav className="story-breadcrumb" aria-label="Navegação da história">
          <button className="story-back-link" onClick={() => nav("/stories")}>
            <span>Histórias</span><b>/</b><strong>{title || clean(story?.title) || "Revisar história"}</strong>
          </button>
        </nav>
        <p className="eyebrow">Seleção editorial</p>
        <h1>{title || clean(story?.title) || "História descoberta"}</h1>
        <p className="question">{subtitle || clean(story?.central_question) || "Que história estas memórias podem contar?"}</p>

        {message && <div className="message">{message}</div>}
        {error && <div className="message error">{error}</div>}

        <section className="section">
          <h2>Memórias encontradas</h2>
          <p className="section-sub">Escolha as memórias que realmente pertencem a esta História.</p>
          {selectedMemories.map((memory, index) => {
            const image = memoryImage(memory);
            return (
              <div className="memory" key={memory.memory_id}>
                <input type="checkbox" checked onChange={() => toggleMemory(memory.memory_id)} aria-label={`Remover ${clean(memory.title) || `Memória ${memory.memory_id}`}`} />
                {image ? <img className="memory-thumb" src={image} alt="" /> : <span className="memory-thumb memory-thumb-empty">HDUD</span>}
                <span>
                  <span className="memory-head"><strong>{index + 1}. {clean(memory.title) || `Memória ${memory.memory_id}`}</strong><span className={`origin ${memoryOrigin(memory) === "AUTHOR" ? "origin-author" : "origin-ai"}`}>{memoryOrigin(memory) === "AUTHOR" ? "Autor" : "IA"}</span></span>
                  {memoryText(memory) && <p>{memoryText(memory)}</p>}
                </span>
                <span className="memory-order">
                  <button type="button" disabled={index === 0} onClick={() => moveMemory(memory.memory_id, -1)} aria-label="Mover memória para cima">↑</button>
                  <button type="button" disabled={index === selectedMemories.length - 1} onClick={() => moveMemory(memory.memory_id, 1)} aria-label="Mover memória para baixo">↓</button>
                </span>
              </div>
            );
          })}
          <div className="memory-toolbar">
            <button className="link-button" type="button" onClick={toggleAllMemories}>{allMemoriesSelected ? "Desmarcar todas" : "Selecionar todas"}</button>
          </div>
          {selectionDirty && <div className="stale">A seleção de memórias mudou. O manuscrito atual permanece preservado, mas precisa ser gerado novamente antes da aprovação.</div>}
          <div className="story-generate-row">
            <button className="secondary" type="button" onClick={() => void openMemoryPicker()}>+ Inserir memória</button>
            <button className="primary" type="button" disabled={!canGenerate} onClick={() => void generateManuscript()}>{generating ? (hasAiManuscript ? "Regenerando manuscrito..." : "Gerando manuscrito...") : (hasAiManuscript ? "Regenerar manuscrito" : "Gerar manuscrito")}</button>
          </div>
        </section>

        <section className="section">
          <h2>Manuscrito</h2>
          <p className="section-sub">Edite livremente antes de salvar a História.</p>
          <div className="fields">
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Título da História" />
            <input value={subtitle} onChange={(event) => setSubtitle(event.target.value)} placeholder="Pergunta central ou subtítulo" />
            <textarea ref={manuscriptRef} value={content} onChange={(event) => setContent(event.target.value)} onInput={(event) => autoGrowTextarea(event.currentTarget, 420)} onKeyDown={handleManuscriptKeyDown} placeholder="O manuscrito aparecerá aqui após a geração." />
            <p className="editor-hint">Use Ctrl + A dentro do manuscrito para selecionar todo o texto e substituí-lo.</p>
          </div>
          <div className="story-manuscript-actions">
            <button className="danger" type="button" disabled={approving || discarding} onClick={() => setDiscardOpen(true)}>Descartar História</button>
            <button className="primary approve" type="button" disabled={!canApprove || discarding} onClick={() => void approveStory()}>{approving ? "Aprovando..." : "Aprovar História"}</button>
          </div>
          {selectionDirty && <p className="editor-hint action-hint">Gere novamente o manuscrito com a seleção atual para liberar a aprovação.</p>}
          {error && <div className="message error">{error}</div>}
        </section>
      </div>

      {pickerOpen && (
        <div className="overlay" onMouseDown={() => setPickerOpen(false)}>
          <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-head"><div><h2>Inserir memória</h2><p>Escolha uma memória do seu acervo.</p></div><button className="close" onClick={() => setPickerOpen(false)}>×</button></div>
            <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void openMemoryPicker(); }} placeholder="Pesquisar memória..." />
            {available.filter((memory) => !selectedIds.includes(memory.memory_id)).map((memory) => (
              <button className="memory" style={{width:"100%",gridTemplateColumns:"28px 1fr",borderLeft:0,borderRight:0,borderTop:0,background:"transparent",textAlign:"left"}} key={memory.memory_id} onClick={() => addMemory(memory)}>
                <span></span><span><span className="memory-head"><strong>{clean(memory.title) || `Memória ${memory.memory_id}`}</strong><span className="origin origin-author">Autor</span></span>{memoryText(memory) && <p>{memoryText(memory)}</p>}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {discardOpen && (
        <div className="overlay" onMouseDown={() => !discarding && setDiscardOpen(false)}>
          <div className="modal decision" onMouseDown={(event) => event.stopPropagation()}>
            <p className="eyebrow" style={{marginTop:0}}>Descartar História</p>
            <h2>Deseja realmente descartar?</h2>
            <p>Ela deixará de aparecer entre suas Histórias. Suas memórias originais permanecerão preservadas.</p>
            <div className="decision-actions">
              <button className="secondary" type="button" disabled={discarding} onClick={() => setDiscardOpen(false)}>Cancelar</button>
              <button className="danger" type="button" disabled={discarding} onClick={() => void discardStory()}>{discarding ? "Descartando..." : "Descartar História"}</button>
            </div>
          </div>
        </div>
      )}

      {decisionOpen && savedStoryId && (
        <div className="overlay">
          <div className="modal decision">
            <p className="eyebrow" style={{marginTop:0}}>História salva</p>
            <h2>O que deseja fazer agora?</h2>
            <p>A História foi preservada exatamente como você a revisou. Ela pode permanecer em Histórias ou virar um Capítulo sem uma nova geração por IA.</p>
            {error && <div className="message error">{error}</div>}
            <div className="decision-actions">
              <button className="secondary" type="button" disabled={converting} onClick={keepAsStory}>Manter como História</button>
              <button className="primary approve" type="button" disabled={converting} onClick={() => void transformIntoChapter()}>{converting ? "Criando Capítulo..." : "Transformar em Capítulo"}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
