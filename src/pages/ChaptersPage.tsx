// C:\HDUD_DATA\hdud-web-app\src\pages\ChaptersPage.tsx

import React, { useEffect, useMemo, useRef, useState } from "react";
import { apiRequest, getToken, parseJwtPayload, tryMany } from "./chapters/api";
import ChaptersHeader from "./chapters/components/ChaptersHeader";
import ChaptersList from "./chapters/components/ChaptersList";
import ChaptersMoments from "./chapters/components/ChaptersMoments";
import MemoryPickerModal from "./chapters/components/MemoryPickerModal";
import MoveMemoryModal from "./chapters/components/MoveMemoryModal";
import { buildChaptersPageUI } from "./chapters/styles";
import type {
  ApiChapterDetail,
  ApiChapterListItem,
  ApiChapterMemoriesResponse,
  ApiMemoriesAliasResponse,
  ChapterMemoryItem,
  ChapterStatus,
  MoveLinkState,
  Snapshot,
  SortKey,
  StatusFilter,
  Toast,
} from "./chapters/types";
import {
  buildEffectiveOrders,
  consumeOpenChapterHint,
  DEFAULT_NEW_DESCRIPTION,
  DEFAULT_NEW_TITLE,
  diffDirty,
  daysAgoLabel,
  extractErrMsg,
  extractLinkedChapterIdFromConflict,
  formatAttempts,
  formatDateBR,
  greetingPTBR,
  isConflictAlreadyLinked,
  normDesc,
  normSnap,
  normText,
  normTitle,
  safeTrimOrNull,
  sortChapterMemoriesNarrative,
  toStatus,
  unwrapDetail,
  unwrapList,
} from "./chapters/utils";

const HDUD_DASHBOARD_CHAPTER_DRAFT_KEY = "hdud_dashboard_chapter_draft";
const HDUD_GARDEN_CHAPTER_DRAFT_KEY = "hdud_garden_chapter_draft";

type DashboardDraftMemory = {
  memory_id: number;
  title: string;
  preview: string;
  atIso: string | null;
  chapter_id: number | null;
};

type DashboardChapterDraft = {
  source: "dashboard" | "garden";
  created_at: string;
  title: string;
  description: string;
  body: string;
  memoryIds: number[];
  memories: DashboardDraftMemory[];
};

type AiChapterSuggestionData = {
  chapter_title_suggestion: string | null;
  chapter_summary: string | null;
  themes: string[];
  sections: string[];
  emotional_arc: string[];
  confidence_score: number | null;
};

type AiChapterSuggestionMeta = {
  suggestion_status?: string | null;
  source_memory_count?: number | null;
  source_snapshot?: any;
  provider?: string | null;
  model?: string | null;
  prompt_version?: string | null;
  tokens_input?: number | null;
  tokens_output?: number | null;
  created_at?: string | null;
  applied_at?: string | null;
  discarded_at?: string | null;
  generated_at?: string | null;
};

type AiChapterSuggestion = {
  ok: boolean;
  status: number;
  chapter_id: number;
  suggestion_id: number | null;
  data: AiChapterSuggestionData;
  meta: AiChapterSuggestionMeta;
};

type ApplyScope = "title" | "summary" | "all";

type AiApplyResponse = {
  ok: boolean;
  applied: boolean;
  code?: string | null;
  message?: string | null;
  chapter_id: number;
  suggestion_id: number;
  apply_scope: ApplyScope;
  chapter_version_id: number | null;
  chapter?: {
    chapter_id: number;
    title: string;
    description: string | null;
    body: string;
  } | null;
  suggestion?: {
    suggestion_id: number;
    suggestion_status?: string | null;
    applied_at?: string | null;
  } | null;
  changes?: {
    title_changed: boolean;
    body_changed: boolean;
  } | null;
};

function normalizeAiSuggestion(raw: any): AiChapterSuggestion | null {
  if (!raw || typeof raw !== "object") return null;

  const data = raw.data && typeof raw.data === "object" ? raw.data : {};
  const meta = raw.meta && typeof raw.meta === "object" ? raw.meta : {};

  return {
    ok: !!raw.ok,
    status: Number(raw.status ?? 200),
    chapter_id: Number(raw.chapter_id ?? 0),
    suggestion_id:
      raw.suggestion_id != null && Number.isFinite(Number(raw.suggestion_id))
        ? Number(raw.suggestion_id)
        : null,
    data: {
      chapter_title_suggestion:
        data.chapter_title_suggestion != null
          ? String(data.chapter_title_suggestion)
          : null,
      chapter_summary:
        data.chapter_summary != null ? String(data.chapter_summary) : null,
      themes: Array.isArray(data.themes)
        ? data.themes.map((x: any) => String(x))
        : [],
      sections: Array.isArray(data.sections)
        ? data.sections.map((x: any) => String(x))
        : [],
      emotional_arc: Array.isArray(data.emotional_arc)
        ? data.emotional_arc.map((x: any) => String(x))
        : [],
      confidence_score:
        data.confidence_score != null &&
        Number.isFinite(Number(data.confidence_score))
          ? Number(data.confidence_score)
          : null,
    },
    meta: {
      suggestion_status:
        meta.suggestion_status != null ? String(meta.suggestion_status) : null,
      source_memory_count:
        meta.source_memory_count != null &&
        Number.isFinite(Number(meta.source_memory_count))
          ? Number(meta.source_memory_count)
          : null,
      source_snapshot: meta.source_snapshot ?? null,
      provider: meta.provider != null ? String(meta.provider) : null,
      model: meta.model != null ? String(meta.model) : null,
      prompt_version:
        meta.prompt_version != null ? String(meta.prompt_version) : null,
      tokens_input:
        meta.tokens_input != null && Number.isFinite(Number(meta.tokens_input))
          ? Number(meta.tokens_input)
          : null,
      tokens_output:
        meta.tokens_output != null &&
        Number.isFinite(Number(meta.tokens_output))
          ? Number(meta.tokens_output)
          : null,
      created_at: meta.created_at != null ? String(meta.created_at) : null,
      applied_at: meta.applied_at != null ? String(meta.applied_at) : null,
      discarded_at:
        meta.discarded_at != null ? String(meta.discarded_at) : null,
      generated_at:
        meta.generated_at != null ? String(meta.generated_at) : null,
    },
  };
}

function consumeDashboardDraft(): DashboardChapterDraft | null {
  try {
    const keys = [
      HDUD_GARDEN_CHAPTER_DRAFT_KEY,
      HDUD_DASHBOARD_CHAPTER_DRAFT_KEY,
    ];

    let raw: string | null = null;
    let usedKey: string | null = null;

    for (const key of keys) {
      const value = sessionStorage.getItem(key);
      if (value) {
        raw = value;
        usedKey = key;
        break;
      }
    }

    if (!raw) return null;

    keys.forEach((key) => sessionStorage.removeItem(key));

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;

    const memories = Array.isArray(parsed.memories)
      ? parsed.memories
          .map((m: any) => ({
            memory_id: Number(m?.memory_id),
            title: String(m?.title ?? "").trim() || "Memória sem título",
            preview: String(m?.preview ?? "").trim(),
            atIso: m?.atIso != null ? String(m.atIso) : null,
            chapter_id:
              m?.chapter_id != null && Number.isFinite(Number(m.chapter_id))
                ? Number(m.chapter_id)
                : null,
          }))
          .filter(
            (m: DashboardDraftMemory) =>
              Number.isFinite(m.memory_id) && m.memory_id > 0,
          )
      : [];

    const source =
      parsed?.source === "garden" || usedKey === HDUD_GARDEN_CHAPTER_DRAFT_KEY
        ? "garden"
        : "dashboard";

    return {
      source,
      created_at: parsed?.created_at
        ? String(parsed.created_at)
        : new Date().toISOString(),
      title: String(parsed?.title ?? "").trim() || DEFAULT_NEW_TITLE,
      description:
        String(parsed?.description ?? "").trim() || DEFAULT_NEW_DESCRIPTION,
      body: String(parsed?.body ?? ""),
      memoryIds:
        Array.isArray(parsed?.memoryIds) && parsed.memoryIds.length
          ? parsed.memoryIds
              .map((x: any) => Number(x))
              .filter((x: number) => Number.isFinite(x) && x > 0)
          : memories.map((m: DashboardDraftMemory) => m.memory_id),
      memories,
    };
  } catch {
    return null;
  }
}


function getChapterMemoryImage(memory: any): string | null {
  const authorId = Number(memory?.author_id);
  const memoryId = Number(memory?.memory_id);
  const mediaId = Number(memory?.media_id);
  if (Number.isFinite(authorId) && authorId > 0 && Number.isFinite(memoryId) && memoryId > 0 && Number.isFinite(mediaId) && mediaId > 0) {
    return `/cdn/memory-media/${authorId}/${memoryId}/${mediaId}/original`;
  }
  const direct = [memory?.feed_url, memory?.image_url, memory?.media_url, memory?.cover_url, memory?.thumbnail_url, memory?.thumb_url, memory?.photo_url];
  for (const value of direct) if (typeof value === "string" && value.trim()) return value.trim();
  const media = Array.isArray(memory?.media) ? memory.media : Array.isArray(memory?.images) ? memory.images : [];
  for (const item of media) {
    const value = item?.feed_url ?? item?.detail_url ?? item?.url ?? item?.path ?? item?.storage_url;
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function splitChapterBody(value: string): [string, string] {
  const text = String(value ?? "");
  if (text.length <= 1100) return [text, ""];
  const target = Math.min(1400, Math.max(780, Math.round(text.length * 0.38)));
  const after = text.indexOf("\n\n", target);
  const before = text.lastIndexOf("\n\n", target);
  const cut = after > 0 && after - target < 360 ? after : before > 520 ? before : target;
  return [text.slice(0, cut).trimEnd(), text.slice(cut).trimStart()];
}

function stripRepeatedOpeningTitle(value: string, chapterTitle: string): string {
  const text = String(value ?? "").replace(/^\s+/, "");
  const title = String(chapterTitle ?? "").trim();
  if (!title || !text) return text;
  const firstBreak = text.search(/\n\s*\n|\n/);
  const firstLine = (firstBreak >= 0 ? text.slice(0, firstBreak) : text).trim();
  const normalize = (v: string) => v.toLocaleLowerCase("pt-BR").replace(/[^a-z0-9áàâãéèêíïóôõöúçñ]+/gi, " ").trim();
  if (normalize(firstLine) !== normalize(title)) return text;
  return (firstBreak >= 0 ? text.slice(firstBreak) : "").replace(/^\s+/, "");
}

function autoSizeTextarea(el: HTMLTextAreaElement | null, minimum = 0) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.max(minimum, el.scrollHeight)}px`;
}

export default function ChaptersPage() {
  const token = getToken();
  const canUseApi = !!token;
  const ui = useMemo(() => buildChaptersPageUI(), []);

  const jwt = useMemo(() => (token ? parseJwtPayload(token) : null), [token]);

  const authorId = useMemo(() => {
    const a = jwt?.author_id ?? jwt?.authorId ?? jwt?.sub_author_id ?? null;
    const n = Number(a);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [jwt]);

  const [mode, setMode] = useState<"list" | "edit">("list");

  const [items, setItems] = useState<ApiChapterListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("RECENT");

  const [hoverId, setHoverId] = useState<number | null>(null);

  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(
    null,
  );
  const [openChapterId, setOpenChapterId] = useState<number | null>(null);

  const [isNewUnsaved, setIsNewUnsaved] = useState<boolean>(false);

  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [body, setBody] = useState<string>("");
  const [status, setStatus] = useState<ChapterStatus>("DRAFT");

  const [versionLabel, setVersionLabel] = useState<string>("v1");
  const [createdAt, setCreatedAt] = useState<string>("—");
  const [updatedAt, setUpdatedAt] = useState<string>("—");
  const [publishedAt, setPublishedAt] = useState<string>("—");

  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<any>(null);

  const [lastApiInfo, setLastApiInfo] = useState<string>("");
  const [showDiag, setShowDiag] = useState<boolean>(false);

  const didFocusTitle = useRef(false);
  const ecxTitleRef = useRef<HTMLTextAreaElement | null>(null);
  const ecxOpeningRef = useRef<HTMLTextAreaElement | null>(null);
  const ecxContinuationRef = useRef<HTMLTextAreaElement | null>(null);

  const pendingOpenChapterIdRef = useRef<number | null>((() => {
    const hinted = consumeOpenChapterHint();
    if (hinted) return hinted;
    try {
      const raw = new URLSearchParams(window.location.search).get("open");
      const id = Number(raw);
      return Number.isFinite(id) && id > 0 ? id : null;
    } catch {
      return null;
    }
  })());

  const listSeqRef = useRef(0);
  const detailSeqRef = useRef(0);

  const snapshotRef = useRef<Snapshot | null>(null);

  const [chapterMemories, setChapterMemories] = useState<ChapterMemoryItem[]>(
    [],
  );
  const [loadingMemories, setLoadingMemories] = useState(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQ, setPickerQ] = useState("");
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerItems, setPickerItems] = useState<ChapterMemoryItem[]>([]);

  // Novo Capítulo — composer de nascimento editorial.
  // O capítulo só é persistido depois que o autor define intenção + memórias.
  const [newChapterOpen, setNewChapterOpen] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [newChapterDescription, setNewChapterDescription] = useState("");
  const [newChapterMemories, setNewChapterMemories] = useState<ChapterMemoryItem[]>([]);
  const [newChapterSelectedIds, setNewChapterSelectedIds] = useState<number[]>([]);
  const [newChapterLoadingMemories, setNewChapterLoadingMemories] = useState(false);
  const [newChapterCreating, setNewChapterCreating] = useState(false);
  const [newChapterError, setNewChapterError] = useState<string | null>(null);

  const [linkedElsewhereMap, setLinkedElsewhereMap] = useState<
    Record<number, number>
  >({});
  const [moveLink, setMoveLink] = useState<MoveLinkState>(null);

  const [aiSuggestion, setAiSuggestion] = useState<AiChapterSuggestion | null>(
    null,
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiLoadedOnce, setAiLoadedOnce] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiApplyingScope, setAiApplyingScope] = useState<ApplyScope | null>(
    null,
  );

  const [pendingDashboardDraftMemories, setPendingDashboardDraftMemories] =
    useState<DashboardDraftMemory[]>([]);

  const isDirty = useMemo(() => {
    if (loading || saving) return false;
    const snap = snapshotRef.current;
    if (!snap) return false;

    const a: Snapshot = {
      title: normTitle(title),
      description: normDesc(description),
      body: normText(body),
      status,
    };
    const b = normSnap(snap);

    return (
      a.title !== b.title ||
      a.description !== b.description ||
      a.body !== b.body ||
      a.status !== b.status
    );
  }, [title, description, body, status, loading, saving]);

  const dirtyInfo = useMemo(() => {
    const snap = snapshotRef.current;
    if (!snap) return "snapshot: null";
    const cur: Snapshot = {
      title: normTitle(title),
      description: normDesc(description),
      body: normText(body),
      status,
    };
    const b = normSnap(snap);
    const diffs = diffDirty(cur, b);
    return diffs.length ? diffs.join(" | ") : "OK (no diffs)";
  }, [title, description, body, status]);

  const aiCardStyle = useMemo<React.CSSProperties>(
    () => ({
      marginTop: 18,
      position: "relative",
      borderRadius: 18,
      border: "1px solid rgba(15,23,42,0.08)",
      background:
        "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(250,248,242,0.98) 100%)",
      boxShadow: "0 10px 24px rgba(15,23,42,0.08)",
      padding: 20,
      width: "100%",
      maxWidth: "100%",
      minWidth: 0,
      boxSizing: "border-box",
      overflow: "hidden",
      overflowX: "hidden",
    }),
    [],
  );

  const aiGlowStyle = useMemo<React.CSSProperties>(
    () => ({
      position: "absolute",
      inset: -60,
      background:
        "radial-gradient(circle at top right, rgba(34,197,94,0.08), transparent 26%), radial-gradient(circle at left center, rgba(59,130,246,0.06), transparent 24%)",
      pointerEvents: "none",
    }),
    [],
  );

  const aiMutedStyle = useMemo<React.CSSProperties>(
    () => ({
      color: "rgba(15,23,42,0.68)",
      fontSize: 13,
      lineHeight: 1.45,
    }),
    [],
  );

  function setToastAuto(t: Toast | null, ms = 3500) {
    setToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (t) toastTimer.current = setTimeout(() => setToast(null), ms);
  }

  function setApiInfo(
    label: string,
    usedPath: string,
    attempts: Array<{ path: string; status: number; ok: boolean }>,
  ) {
    const a = formatAttempts(attempts);
    setLastApiInfo(`${label}: ${usedPath}${a ? ` | tentativas: ${a}` : ""}`);
  }

  function confirmIfDirty(actionLabel: string): boolean {
    if (!isDirty) return true;
    try {
      return window.confirm(
        `Você tem alterações não salvas.\n\nAção: ${actionLabel}\n\nSe continuar, você pode perder o que digitou.\n\nContinuar mesmo assim?`,
      );
    } catch {
      return true;
    }
  }

  function needAuthGuard(): boolean {
    const t = getToken();
    if (!t) {
      setToastAuto({
        kind: "warn",
        msg: "Token ausente. Faça login para ver/editar capítulos.",
      });
      return true;
    }

    const j = parseJwtPayload(t);
    const a = j?.author_id ?? j?.authorId ?? j?.sub_author_id ?? null;
    const n = Number(a);

    if (!(Number.isFinite(n) && n > 0)) {
      setToastAuto({
        kind: "warn",
        msg: "Não consegui identificar author_id no token. Refaça login.",
      });
      return true;
    }

    return false;
  }

  function resetAiSuggestionState() {
    setAiSuggestion(null);
    setAiError(null);
    setAiLoading(false);
    setAiLoadedOnce(false);
    setAiApplyingScope(null);
  }

  function goEditMode() {
    setMode("edit");
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {}
  }

  function goListMode() {
    if (!confirmIfDirty("Voltar para lista")) return;

    setMode("list");
    setOpenChapterId(null);
    setIsNewUnsaved(false);
    snapshotRef.current = null;
    setTitle("");
    setDescription("");
    setBody("");
    setStatus("DRAFT");
    setVersionLabel("v1");
    setCreatedAt("—");
    setUpdatedAt("—");
    setPublishedAt("—");
    didFocusTitle.current = false;

    setChapterMemories([]);
    setPickerOpen(false);
    setPickerQ("");
    setPickerItems([]);
    setMoveLink(null);
    setPendingDashboardDraftMemories([]);
    resetAiSuggestionState();
  }

  async function openNewChapterComposer() {
    if (!confirmIfDirty("Criar novo capítulo")) return;

    setNewChapterOpen(true);
    setNewChapterTitle("");
    setNewChapterDescription("");
    setNewChapterSelectedIds([]);
    setNewChapterError(null);
    setNewChapterLoadingMemories(true);

    try {
      const result = await tryMany<ApiMemoriesAliasResponse | any>([
        () => apiRequest<any>("/api/memories", { method: "GET" }),
      ]);

      if (!result.ok || !result.data) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        setNewChapterMemories([]);
        setNewChapterError(
          `Não foi possível carregar suas memórias (${hint})${msg ? ` — ${msg}` : ""}.`,
        );
        return;
      }

      const rawList = Array.isArray((result.data as any).memories)
        ? (result.data as any).memories
        : Array.isArray((result.data as any).items)
          ? (result.data as any).items
          : [];

      const normalized: ChapterMemoryItem[] = rawList
        .map((m: any) => ({
          memory_id: Number(m.memory_id ?? m.id),
          title: m.title ?? null,
          content: m.content ?? m.excerpt ?? null,
          created_at: m.created_at ?? null,
          life_phase: m.life_phase ?? m?.meta?.life_phase ?? null,
          phase_name: m.phase_name ?? m?.meta?.phase_name ?? null,
        }))
        .filter((x) => Number.isFinite(x.memory_id) && x.memory_id > 0);

      setNewChapterMemories(normalized);
    } catch (err: any) {
      setNewChapterMemories([]);
      setNewChapterError(err?.message || "Não foi possível carregar suas memórias.");
    } finally {
      setNewChapterLoadingMemories(false);
    }
  }

  function closeNewChapterComposer() {
    if (newChapterCreating) return;
    setNewChapterOpen(false);
    setNewChapterError(null);
  }

  function toggleNewChapterMemory(memoryId: number) {
    setNewChapterSelectedIds((current) =>
      current.includes(memoryId)
        ? current.filter((id) => id !== memoryId)
        : [...current, memoryId],
    );
  }

  async function createChapterFromComposer() {
    if (needAuthGuard()) return;

    const cleanTitle = newChapterTitle.trim();
    const cleanDescription = newChapterDescription.trim();

    if (cleanTitle.length < 2) {
      setNewChapterError("Informe um título para o capítulo.");
      return;
    }

    if (!newChapterSelectedIds.length) {
      setNewChapterError("Escolha ao menos uma memória para construir o capítulo.");
      return;
    }

    setNewChapterCreating(true);
    setNewChapterError(null);

    try {
      // Apenas cria o capítulo-base. Nenhuma IA é chamada nesta etapa.
      const chapterId = await createOnServer({
        title: cleanTitle,
        description: cleanDescription || null,
        body: "",
        status: "DRAFT",
      });

      if (!chapterId) {
        throw new Error("O capítulo não pôde ser criado.");
      }

      // Vincula as memórias escolhidas antes de abrir o Composer editorial.
      for (const memoryId of newChapterSelectedIds) {
        const link = await tryMany<any>([
          () =>
            apiRequest<any>(
              `/api/chapters/${chapterId}/memories/${memoryId}`,
              { method: "POST" },
            ),
        ]);

        if (!link.ok && !isConflictAlreadyLinked(link.status, link.data)) {
          const hint = link.status ? `HTTP ${link.status}` : "erro";
          const msg = extractErrMsg(link.data);
          throw new Error(
            `O capítulo foi criado, mas a memória ${memoryId} não pôde ser vinculada (${hint})${msg ? ` — ${msg}` : ""}.`,
          );
        }
      }

      setNewChapterOpen(false);
      setNewChapterTitle("");
      setNewChapterDescription("");
      setNewChapterSelectedIds([]);

      // O autor entra no Chapter Editorial Composer já com a matéria-prima pronta.
      window.location.assign(`/chapters?open=${chapterId}`);
    } catch (err: any) {
      setNewChapterError(err?.message || "Não foi possível criar este capítulo.");
    } finally {
      setNewChapterCreating(false);
    }
  }

  function openLocalNewDraft(preset?: {
    title: string;
    description?: string | null;
    body?: string | null;
  }) {
    if (!confirmIfDirty("Criar novo capítulo")) return;

    setSelectedChapterId(null);
    setOpenChapterId(null);
    setIsNewUnsaved(true);

    const nextTitle = preset?.title ?? DEFAULT_NEW_TITLE;
    const nextDescription = String(
      preset?.description ?? DEFAULT_NEW_DESCRIPTION,
    );
    const nextBody = String(preset?.body ?? "");

    setTitle(nextTitle);
    setDescription(nextDescription);
    setBody(nextBody);
    setStatus("DRAFT");
    setVersionLabel("v1");
    setCreatedAt("—");
    setUpdatedAt("—");
    setPublishedAt("—");

    snapshotRef.current = normSnap({
      title: nextTitle,
      description: nextDescription,
      body: nextBody,
      status: "DRAFT",
    });

    didFocusTitle.current = false;

    setChapterMemories([]);
    setPickerOpen(false);
    setPickerQ("");
    setPickerItems([]);
    setMoveLink(null);
    resetAiSuggestionState();

    goEditMode();
  }

  function openDashboardDraftInEditor(draft: DashboardChapterDraft) {
    openLocalNewDraft({
      title: draft.title || DEFAULT_NEW_TITLE,
      description: draft.description || DEFAULT_NEW_DESCRIPTION,
      body: draft.body || "",
    });

    setPendingDashboardDraftMemories(draft.memories || []);
    setToastAuto(
      {
        kind: "ok",
        msg:
          draft.source === "garden"
            ? "Draft colhido do Jardim. Revise, edite e salve apenas se gostar."
            : "Prévia editorial carregada. Revise, edite e salve apenas se gostar.",
      },
      4200,
    );
  }

  async function attachPendingDraftMemoriesToChapter(chapterId: number) {
    if (!chapterId || !pendingDashboardDraftMemories.length) {
      return {
        linkedCount: 0,
        alreadyLinkedCount: 0,
        blockedCount: 0,
      };
    }

    let linkedCount = 0;
    let alreadyLinkedCount = 0;
    let blockedCount = 0;

    for (const memory of pendingDashboardDraftMemories) {
      const result = await tryMany<any>([
        () =>
          apiRequest<any>(
            `/api/chapters/${chapterId}/memories/${memory.memory_id}`,
            {
              method: "POST",
            },
          ),
      ]);

      if (result.ok) {
        const alreadyLinked = !!(result.data as any)?.already_linked;
        if (alreadyLinked) alreadyLinkedCount += 1;
        else linkedCount += 1;
        continue;
      }

      if (isConflictAlreadyLinked(result.status, result.data)) {
        blockedCount += 1;
        continue;
      }

      const hint = result.status ? `HTTP ${result.status}` : "erro";
      const msg = extractErrMsg(result.data);
      throw new Error(
        `Falha ao vincular memória ${memory.memory_id} ao capítulo (${hint})${msg ? ` — ${msg}` : ""}.`,
      );
    }

    setPendingDashboardDraftMemories([]);

    return {
      linkedCount,
      alreadyLinkedCount,
      blockedCount,
    };
  }

  async function loadLatestAiSuggestion(chapterId: number) {
    if (!chapterId || !Number.isFinite(chapterId)) return;

    setAiLoading(true);
    setAiError(null);

    try {
      const result = await tryMany<any>([
        () =>
          apiRequest<any>(`/api/chapters/${chapterId}/suggestions/latest`, {
            method: "GET",
          }),
      ]);

      setApiInfo(
        "AI_SUGGESTION_LATEST",
        result.usedPath || "—",
        result.attempts,
      );

      if (!result.ok || !result.data) {
        if (result.status === 404) {
          setAiSuggestion(null);
          setAiLoadedOnce(true);
          setAiError(null);
          return;
        }

        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        setAiSuggestion(null);
        setAiLoadedOnce(true);
        setAiError(
          `Não consegui carregar a última sugestão (${hint})${msg ? ` — ${msg}` : ""}.`,
        );
        return;
      }

      const normalized = normalizeAiSuggestion(result.data);
      setAiSuggestion(normalized);
      setAiLoadedOnce(true);
      setAiError(null);
    } finally {
      setAiLoading(false);
    }
  }

  async function suggestChapterWithAi(regenerate = false) {
    if (needAuthGuard()) return;
    if (isNewUnsaved || !openChapterId) {
      setToastAuto({
        kind: "warn",
        msg: "Salve/crie o capítulo primeiro para usar a sugestão com IA.",
      });
      return;
    }

    setAiLoading(true);
    setAiError(null);

    try {
      const payload = {
        mode: "summary",
        regenerate,
        options: {
          language: "pt-BR",
          tone: "autobiografico",
          max_sections: 6,
          max_themes: 5,
        },
      };

      const result = await tryMany<any>([
        () =>
          apiRequest<any>(`/api/chapters/${openChapterId}/suggest`, {
            method: "POST",
            body: JSON.stringify(payload),
          }),
      ]);

      setApiInfo("AI_SUGGEST", result.usedPath || "—", result.attempts);

      if (!result.ok || !result.data) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        const text = `Falha ao gerar sugestão com IA (${hint})${msg ? ` — ${msg}` : ""}.`;

        setAiError(text);
        setAiLoadedOnce(true);
        setToastAuto({ kind: "err", msg: text }, 4800);
        return;
      }

      const normalized = normalizeAiSuggestion(result.data);
      setAiSuggestion(normalized);
      setAiLoadedOnce(true);
      setAiError(null);

      setToastAuto({
        kind: "ok",
        msg: regenerate
          ? "Sugestão editorial regenerada."
          : "Sugestão editorial gerada com IA.",
      });
    } finally {
      setAiLoading(false);
    }
  }

  async function applyAiSuggestion(scope: ApplyScope) {
    if (needAuthGuard()) return;
    if (isNewUnsaved || !openChapterId) {
      setToastAuto({
        kind: "warn",
        msg: "Salve/crie o capítulo primeiro para aplicar a sugestão.",
      });
      return;
    }

    const suggestionId = Number(aiSuggestion?.suggestion_id ?? 0);
    if (!Number.isFinite(suggestionId) || suggestionId <= 0) {
      setToastAuto({
        kind: "warn",
        msg: "Nenhuma sugestão válida encontrada para aplicar.",
      });
      return;
    }

    if (!confirmIfDirty("Aplicar sugestão da IA")) return;

    setAiApplyingScope(scope);
    setAiError(null);

    try {
      const payload = {
        apply_scope: scope,
      };

      const result = await tryMany<AiApplyResponse | any>([
        () =>
          apiRequest<any>(
            `/api/chapters/${openChapterId}/suggestions/${suggestionId}/apply`,
            {
              method: "POST",
              body: JSON.stringify(payload),
            },
          ),
      ]);

      setApiInfo("AI_APPLY", result.usedPath || "—", result.attempts);

      if (!result.ok || !result.data) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        const text = `Falha ao aplicar sugestão com IA (${hint})${msg ? ` — ${msg}` : ""}.`;
        setAiError(text);
        setToastAuto({ kind: "err", msg: text }, 4800);
        return;
      }

      const response = result.data as AiApplyResponse;
      const chapterPayload = response?.chapter ?? null;

      if (chapterPayload) {
        const nextTitle = String(chapterPayload.title ?? "");
        const nextDescription = String(chapterPayload.description ?? "");
        const nextBody = normText(chapterPayload.body ?? "");

        setTitle(nextTitle);
        setDescription(nextDescription);
        setBody(nextBody);

        snapshotRef.current = normSnap({
          title: nextTitle,
          description: nextDescription,
          body: nextBody,
          status,
        });
      }

      if (
        response?.chapter_version_id != null &&
        Number.isFinite(Number(response.chapter_version_id))
      ) {
        setVersionLabel(`v${Number(response.chapter_version_id)}`);
      }

      setAiSuggestion((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          meta: {
            ...prev.meta,
            suggestion_status:
              response?.suggestion?.suggestion_status ??
              (response?.applied
                ? "applied"
                : (prev.meta?.suggestion_status ?? null)),
            applied_at:
              response?.suggestion?.applied_at ??
              (response?.applied
                ? new Date().toISOString()
                : (prev.meta?.applied_at ?? null)),
          },
        };
      });

      if (
        response?.applied === false &&
        response?.code === "NO_CHANGES_TO_APPLY"
      ) {
        setToastAuto({
          kind: "warn",
          msg: "Nada novo para aplicar. O capítulo já está alinhado com essa sugestão.",
        });
      } else if (response?.applied) {
        const label =
          scope === "title"
            ? "Título aplicado com sucesso."
            : scope === "summary"
              ? "Resumo aplicado com sucesso."
              : "Título e resumo aplicados com sucesso.";

        setToastAuto({ kind: "ok", msg: label });
      } else {
        setToastAuto({
          kind: "warn",
          msg:
            response?.message ||
            "A operação foi concluída, mas não houve alteração editorial.",
        });
      }

      await loadList();
      await loadDetail(openChapterId);
    } finally {
      setAiApplyingScope(null);
    }
  }

  async function loadList() {
    if (needAuthGuard()) return;

    const seq = ++listSeqRef.current;
    setLoading(true);
    setToast(null);

    try {
      const result = await tryMany<any>([
        () => apiRequest<any>("/api/chapters", { method: "GET" }),
        () => apiRequest<any>("/api/chapters/list", { method: "GET" }),
      ]);

      if (seq !== listSeqRef.current) return;

      setApiInfo("LIST", result.usedPath || "—", result.attempts);

      const list = unwrapList(result.data);
      if (!result.ok || !list) {
        const hint =
          result.status === 401
            ? "401 (token expirado). Faça login novamente."
            : result.status === 404
              ? "404 (rota não existe no backend)."
              : `HTTP ${result.status || "erro"}`;

        const msg = extractErrMsg(result.data);
        setToastAuto({
          kind: "err",
          msg: `Falha ao carregar capítulos (${hint})${msg ? ` — ${msg}` : ""}.`,
        });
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
          published_at:
            x.published_at != null
              ? String(x.published_at)
              : x.publishedAt != null
                ? String(x.publishedAt)
                : null,
        }))
        .filter((x) => Number.isFinite(x.chapter_id) && x.chapter_id > 0);

      setItems(normalized);

      const pending = pendingOpenChapterIdRef.current;
      if (pending) {
        const exists = normalized.some((c) => c.chapter_id === pending);
        if (exists || pending > 0) {
          if (!confirmIfDirty("Abrir capítulo solicitado")) {
            setToastAuto({
              kind: "warn",
              msg: "Você está com alterações não salvas. Salve antes de abrir outro capítulo.",
            });
            pendingOpenChapterIdRef.current = null;
            return;
          }
          pendingOpenChapterIdRef.current = null;
          await loadDetail(pending);
          return;
        }
        pendingOpenChapterIdRef.current = null;
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadChapterMemories(chapterId: number) {
    if (!chapterId || !Number.isFinite(chapterId)) return;

    setLoadingMemories(true);
    try {
      const result = await tryMany<ApiChapterMemoriesResponse | any>([
        () =>
          apiRequest<any>(`/api/chapters/${chapterId}/memories`, {
            method: "GET",
          }),
      ]);

      setApiInfo("CHAPTER_MEMORIES", result.usedPath || "—", result.attempts);

      if (!result.ok || !result.data) {
        const hint =
          result.status === 401
            ? "401"
            : result.status === 404
              ? "404"
              : result.status
                ? `HTTP ${result.status}`
                : "erro";
        const msg = extractErrMsg(result.data);
        setToastAuto(
          {
            kind: "warn",
            msg: `Não consegui carregar as memórias vinculadas deste capítulo (${hint})${msg ? ` — ${msg}` : ""}.`,
          },
          3200,
        );
        setChapterMemories([]);
        return;
      }

      const rawItems = Array.isArray((result.data as any).items)
        ? (result.data as any).items
        : [];
      const normalized: ChapterMemoryItem[] = rawItems
        .map((m: any) => ({
          ...m,
          memory_id: Number(m.memory_id ?? m.id),
          author_id: m.author_id != null ? Number(m.author_id) : undefined,
          title: m.title ?? null,
          content: m.content ?? null,
          created_at: m.created_at ?? null,
          version_number:
            m.version_number != null ? Number(m.version_number) : null,
          phase_id: m.phase_id != null ? Number(m.phase_id) : null,
          life_phase: m.life_phase ?? null,
          phase_name: m.phase_name ?? null,
          sort_order:
            m.sort_order != null && Number.isFinite(Number(m.sort_order))
              ? Number(m.sort_order)
              : null,
          linked_at: m.linked_at ?? m.linkedAt ?? null,
        }))
        .filter((x) => Number.isFinite(x.memory_id) && x.memory_id > 0);

      setChapterMemories(sortChapterMemoriesNarrative(normalized));
    } finally {
      setLoadingMemories(false);
    }
  }

  async function loadDetail(chapterId: number) {
    if (needAuthGuard()) return;

    const seq = ++detailSeqRef.current;
    setLoading(true);
    setToast(null);

    try {
      const result = await tryMany<ApiChapterDetail | any>([
        () => apiRequest<any>(`/api/chapters/${chapterId}`, { method: "GET" }),
        () =>
          apiRequest<any>(`/api/chapters/detail/${chapterId}`, {
            method: "GET",
          }),
      ]);

      if (seq !== detailSeqRef.current) return;

      setApiInfo("DETAIL", result.usedPath || "—", result.attempts);

      if (!result.ok || !result.data) {
        const hint =
          result.status === 401
            ? "401 (token expirado)."
            : result.status === 404
              ? "404 (não encontrado)."
              : `HTTP ${result.status || "erro"}`;
        const msg = extractErrMsg(result.data);
        setToastAuto({
          kind: "err",
          msg: `Falha ao abrir capítulo (${hint})${msg ? ` — ${msg}` : ""}.`,
        });
        return;
      }

      const d = unwrapDetail(result.data);
      if (!d) {
        setToastAuto({
          kind: "err",
          msg: "Resposta inválida ao abrir capítulo.",
        });
        return;
      }

      setSelectedChapterId(chapterId);
      setOpenChapterId(chapterId);
      setIsNewUnsaved(false);
      setPendingDashboardDraftMemories([]);

      setTitle(String((d as any).title ?? ""));
      setDescription(String((d as any).description ?? ""));

      const resolvedBody =
        (d as any).body ??
        (d as any).content ??
        (d as any).text ??
        (d as any).chapter_body ??
        (d as any).chapterBody ??
        "";

      setBody(normText(resolvedBody));

      const st = toStatus((d as any).status);
      setStatus(st);

      setCreatedAt(
        formatDateBR((d as any).created_at ?? (d as any).createdAt ?? null),
      );
      setUpdatedAt(
        formatDateBR((d as any).updated_at ?? (d as any).updatedAt ?? null),
      );
      setPublishedAt(
        formatDateBR((d as any).published_at ?? (d as any).publishedAt ?? null),
      );

      const curVer =
        (d as any).current_version_id != null
          ? Number((d as any).current_version_id)
          : (d as any).currentVersionId != null
            ? Number((d as any).currentVersionId)
            : null;

      setVersionLabel(curVer ? `v${curVer}` : "v1");

      snapshotRef.current = normSnap({
        title: String((d as any).title ?? ""),
        description: String((d as any).description ?? ""),
        body: normText(resolvedBody),
        status: st,
      });

      didFocusTitle.current = false;

      goEditMode();
      void loadChapterMemories(chapterId);
      void loadLatestAiSuggestion(chapterId);
    } finally {
      setLoading(false);
    }
  }

  async function createOnServer(payload: {
    title: string;
    description: string | null;
    body: string;
    status: ChapterStatus;
  }) {
    if (needAuthGuard()) return null;

    const postPayload: any = {
      title: payload.title,
      description: payload.description,
      status: payload.status,
      body: payload.body ?? "",
    };

    const result = await tryMany<any>([
      () =>
        apiRequest<any>("/api/chapters", {
          method: "POST",
          body: JSON.stringify(postPayload),
        }),
    ]);

    setApiInfo("CREATE", result.usedPath || "—", result.attempts);

    if (!result.ok) {
      const hint =
        result.status === 401
          ? "401 (token expirado). Faça login novamente."
          : result.status === 404
            ? "404 (rota de criação não existe no backend)."
            : `HTTP ${result.status || "erro"}`;

      const msg = extractErrMsg(result.data);
      setToastAuto({
        kind: "err",
        msg: `Erro ao criar capítulo (${hint})${msg ? ` — ${msg}` : ""}.`,
      });
      return null;
    }

    const createdId =
      (result.data as any)?.chapter_id ??
      (result.data as any)?.id ??
      (result.data as any)?.chapter?.chapter_id ??
      (result.data as any)?.data?.chapter_id ??
      null;

    const cid = Number(createdId);
    return Number.isFinite(cid) && cid > 0 ? cid : null;
  }

  async function saveExistingViaPut(
    chapterId: number,
    targetStatusAfterSave?: ChapterStatus,
  ) {
    const payload: any = {
      title: safeTrimOrNull(title) ?? "",
      description: safeTrimOrNull(description),
      body: body ?? "",
    };

    const result = await tryMany<any>([
      () =>
        apiRequest<any>(`/api/chapters/${chapterId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        }),
    ]);

    setApiInfo("SAVE", result.usedPath || "—", result.attempts);

    if (!result.ok) {
      const hint =
        result.status === 401
          ? "401 (token expirado)."
          : result.status === 404
            ? "404 (rota não existe)."
            : `HTTP ${result.status || "erro"}`;
      const msg = extractErrMsg(result.data);
      setToastAuto({
        kind: "err",
        msg: `Falha ao salvar (${hint})${msg ? ` — ${msg}` : ""}.`,
      });
      return false;
    }

    snapshotRef.current = normSnap({
      title: normTitle(title),
      description: normDesc(description),
      body: normText(body),
      status: targetStatusAfterSave ?? status,
    });

    setToastAuto({ kind: "ok", msg: "Salvo." });
    return true;
  }

  async function publishExisting(chapterId: number) {
    const result = await tryMany<any>([
      () =>
        apiRequest<any>(`/api/chapters/${chapterId}/publish`, {
          method: "POST",
        }),
    ]);

    setApiInfo("PUBLISH", result.usedPath || "—", result.attempts);

    if (!result.ok) {
      const hint =
        result.status === 401
          ? "401 (token expirado)."
          : result.status === 404
            ? "404 (rota não existe)."
            : `HTTP ${result.status || "erro"}`;
      const msg = extractErrMsg(result.data);
      setToastAuto({
        kind: "err",
        msg: `Falha ao publicar (${hint})${msg ? ` — ${msg}` : ""}.`,
      });
      return false;
    }

    setStatus("PUBLIC");

    snapshotRef.current = normSnap({
      title: normTitle(title),
      description: normDesc(description),
      body: normText(body),
      status: "PUBLIC",
    });

    setToastAuto({ kind: "ok", msg: "Publicado." });
    return true;
  }

  async function unpublishExisting(chapterId: number) {
    const result = await tryMany<any>([
      () =>
        apiRequest<any>(`/api/chapters/${chapterId}/unpublish`, {
          method: "POST",
        }),
    ]);

    setApiInfo("UNPUBLISH", result.usedPath || "—", result.attempts);

    if (!result.ok) {
      const hint =
        result.status === 401
          ? "401 (token expirado)."
          : result.status === 404
            ? "404 (rota não existe)."
            : `HTTP ${result.status || "erro"}`;
      const msg = extractErrMsg(result.data);
      setToastAuto({
        kind: "err",
        msg: `Falha ao despublicar (${hint})${msg ? ` — ${msg}` : ""}.`,
      });
      return false;
    }

    setStatus("DRAFT");

    snapshotRef.current = normSnap({
      title: normTitle(title),
      description: normDesc(description),
      body: normText(body),
      status: "DRAFT",
    });

    setToastAuto({ kind: "ok", msg: "Despublicado (voltou para rascunho)." });
    return true;
  }

  async function saveDraft() {
    if (needAuthGuard()) return;

    if (isNewUnsaved) {
      setSaving(true);
      setToast(null);
      try {
        const payload = {
          title: safeTrimOrNull(title) ?? "",
          description: safeTrimOrNull(description),
          body: body ?? "",
          status: "DRAFT" as ChapterStatus,
        };

        const cid = await createOnServer(payload);
        if (!cid) return;

        const linkSummary = await attachPendingDraftMemoriesToChapter(cid);

        setIsNewUnsaved(false);
        setOpenChapterId(cid);
        setSelectedChapterId(cid);

        snapshotRef.current = normSnap({
          title: normTitle(title),
          description: normDesc(description),
          body: normText(body),
          status: "DRAFT",
        });

        if (
          linkSummary.linkedCount > 0 ||
          linkSummary.alreadyLinkedCount > 0 ||
          linkSummary.blockedCount > 0
        ) {
          setToastAuto(
            {
              kind: linkSummary.blockedCount > 0 ? "warn" : "ok",
              msg:
                `Capítulo salvo (criado). ` +
                `${linkSummary.linkedCount} vínculo(s) novo(s), ` +
                `${linkSummary.alreadyLinkedCount} já existente(s), ` +
                `${linkSummary.blockedCount} bloqueado(s).`,
            },
            4600,
          );
        } else {
          setToastAuto({ kind: "ok", msg: "Capítulo salvo (criado)." });
        }

        await loadList();
        await loadDetail(cid);
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!openChapterId) return;

    setSaving(true);
    setToast(null);
    try {
      const ok = await saveExistingViaPut(openChapterId, status);
      if (!ok) return;

      await loadList();
      await loadDetail(openChapterId);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    if (needAuthGuard()) return;

    if (!isNewUnsaved && status === "PUBLIC" && !isDirty) {
      setToastAuto({ kind: "warn", msg: "Este capítulo já está publicado." });
      return;
    }

    if (isNewUnsaved) {
      setSaving(true);
      setToast(null);
      try {
        const payload = {
          title: safeTrimOrNull(title) ?? "",
          description: safeTrimOrNull(description),
          body: body ?? "",
          status: "PUBLIC" as ChapterStatus,
        };

        const cid = await createOnServer(payload);
        if (!cid) return;

        const linkSummary = await attachPendingDraftMemoriesToChapter(cid);

        setIsNewUnsaved(false);
        setOpenChapterId(cid);
        setSelectedChapterId(cid);

        setStatus("PUBLIC");
        snapshotRef.current = normSnap({
          title: normTitle(title),
          description: normDesc(description),
          body: normText(body),
          status: "PUBLIC",
        });

        if (
          linkSummary.linkedCount > 0 ||
          linkSummary.alreadyLinkedCount > 0 ||
          linkSummary.blockedCount > 0
        ) {
          setToastAuto(
            {
              kind: linkSummary.blockedCount > 0 ? "warn" : "ok",
              msg:
                `Publicado. ` +
                `${linkSummary.linkedCount} vínculo(s) novo(s), ` +
                `${linkSummary.alreadyLinkedCount} já existente(s), ` +
                `${linkSummary.blockedCount} bloqueado(s).`,
            },
            4600,
          );
        } else {
          setToastAuto({ kind: "ok", msg: "Publicado." });
        }

        await loadList();
        await loadDetail(cid);
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!openChapterId) return;

    setSaving(true);
    setToast(null);
    try {
      if (isDirty) {
        const okSave = await saveExistingViaPut(openChapterId, "PUBLIC");
        if (!okSave) return;
      }

      const okPub = await publishExisting(openChapterId);
      if (!okPub) return;

      await loadList();
      await loadDetail(openChapterId);
    } finally {
      setSaving(false);
    }
  }

  async function unpublish() {
    if (status !== "PUBLIC") {
      setToastAuto({ kind: "warn", msg: "Este capítulo já está em rascunho." });
      return;
    }

    if (isNewUnsaved || !openChapterId) {
      setToastAuto({
        kind: "warn",
        msg: "Este capítulo ainda não existe no banco.",
      });
      return;
    }

    setSaving(true);
    setToast(null);
    try {
      const ok = await unpublishExisting(openChapterId);
      if (!ok) return;

      await loadList();
      await loadDetail(openChapterId);
    } finally {
      setSaving(false);
    }
  }

  async function openPicker() {
    if (isNewUnsaved || !openChapterId) {
      setToastAuto({
        kind: "warn",
        msg: "Salve/crie o capítulo primeiro para vincular memórias.",
      });
      return;
    }

    setLinkedElsewhereMap({});
    setMoveLink(null);

    setPickerOpen(true);
    setPickerQ("");
    setPickerLoading(true);

    try {
      const result = await tryMany<ApiMemoriesAliasResponse | any>([
        () => apiRequest<any>(`/api/memories`, { method: "GET" }),
      ]);

      setApiInfo("PICKER_MEMORIES", result.usedPath || "—", result.attempts);

      if (!result.ok || !result.data) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        setToastAuto({
          kind: "warn",
          msg: `Não consegui carregar o inventário de memórias (${hint})${msg ? ` — ${msg}` : ""}.`,
        });
        setPickerItems([]);
        return;
      }

      const rawList = Array.isArray((result.data as any).memories)
        ? (result.data as any).memories
        : [];
      const normalized: ChapterMemoryItem[] = rawList
        .map((m: any) => ({
          memory_id: Number(m.memory_id ?? m.id),
          title: m.title ?? null,
          content: m.content ?? null,
          created_at: m.created_at ?? null,
          life_phase: m.life_phase ?? m?.meta?.life_phase ?? null,
          phase_name: m.phase_name ?? m?.meta?.phase_name ?? null,
        }))
        .filter((x) => Number.isFinite(x.memory_id) && x.memory_id > 0);

      setPickerItems(normalized);
    } finally {
      setPickerLoading(false);
    }
  }

  async function doMoveMemory(
    fromChapterId: number,
    toChapterId: number,
    memoryId: number,
  ) {
    setSaving(true);
    try {
      const move = await tryMany<any>([
        () =>
          apiRequest<any>(
            `/api/chapters/${toChapterId}/memories/${memoryId}/move`,
            { method: "POST" },
          ),
      ]);

      setApiInfo("MOVE_MEMORY", move.usedPath || "—", move.attempts);

      if (!move.ok) {
        const hint = move.status ? `HTTP ${move.status}` : "erro";
        const msg = extractErrMsg(move.data);

        setToastAuto({
          kind: "err",
          msg: `Falha ao mover memória (${hint})${msg ? ` — ${msg}` : ""}.`,
        });

        return false;
      }

      setLinkedElsewhereMap((prev) => {
        const next = { ...prev };
        delete next[memoryId];
        return next;
      });

      setMoveLink(null);

      setToastAuto({
        kind: "ok",
        msg: "Memória movida com sucesso.",
      });

      await loadChapterMemories(toChapterId);
      return true;
    } finally {
      setSaving(false);
    }
  }

  async function linkMemory(memoryId: number, memoryTitle?: string | null) {
    if (!openChapterId) return;

    setSaving(true);
    try {
      const result = await tryMany<any>([
        () =>
          apiRequest<any>(
            `/api/chapters/${openChapterId}/memories/${memoryId}`,
            { method: "POST" },
          ),
      ]);

      setApiInfo("LINK_MEMORY", result.usedPath || "—", result.attempts);

      if (!result.ok) {
        if (isConflictAlreadyLinked(result.status, result.data)) {
          const fromId = extractLinkedChapterIdFromConflict(result.data);

          if (fromId && fromId !== openChapterId) {
            setLinkedElsewhereMap((prev) => ({ ...prev, [memoryId]: fromId }));
            setPickerOpen(true);
            setMoveLink({
              open: true,
              memory_id: memoryId,
              from_chapter_id: fromId,
              to_chapter_id: openChapterId,
              title: memoryTitle ?? null,
            });
            return;
          }

          if (fromId && fromId === openChapterId) {
            setToastAuto(
              {
                kind: "warn",
                msg: "Essa memória já está vinculada a este capítulo.",
              },
              4200,
            );
            return;
          }

          setToastAuto(
            {
              kind: "warn",
              msg: "Essa memória já está vinculada, mas o backend não retornou current_chapter_id (409).",
            },
            5200,
          );
          return;
        }

        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        setToastAuto({
          kind: "err",
          msg: `Falha ao vincular memória ao capítulo (${hint})${msg ? ` — ${msg}` : ""}.`,
        });
        return;
      }

      const alreadyLinked = !!(result.data as any)?.already_linked;
      if (alreadyLinked) {
        setToastAuto(
          {
            kind: "warn",
            msg: "Essa memória já está vinculada a este capítulo.",
          },
          3200,
        );
        return;
      }

      setToastAuto({ kind: "ok", msg: "Memória vinculada." });
      setMoveLink(null);
      setLinkedElsewhereMap((prev) => {
        const next = { ...prev };
        delete next[memoryId];
        return next;
      });
      setPickerOpen(false);
      await loadChapterMemories(openChapterId);
    } finally {
      setSaving(false);
    }
  }

  async function unlinkMemory(memoryId: number) {
    if (!openChapterId) return;

    setSaving(true);
    try {
      const result = await tryMany<any>([
        () =>
          apiRequest<any>(
            `/api/chapters/${openChapterId}/memories/${memoryId}`,
            { method: "DELETE" },
          ),
      ]);

      setApiInfo("UNLINK_MEMORY", result.usedPath || "—", result.attempts);

      if (!result.ok) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        setToastAuto({
          kind: "err",
          msg: `Falha ao remover vínculo da memória (${hint})${msg ? ` — ${msg}` : ""}.`,
        });
        return;
      }

      setToastAuto({ kind: "ok", msg: "Vínculo removido." });
      await loadChapterMemories(openChapterId);
    } finally {
      setSaving(false);
    }
  }

  async function setMemoryOrder(
    chapterId: number,
    memoryId: number,
    sortOrder: number,
  ) {
    const payload = { sort_order: sortOrder };

    const result = await tryMany<any>([
      () =>
        apiRequest<any>(
          `/api/chapters/${chapterId}/memories/${memoryId}/order`,
          { method: "PUT", body: JSON.stringify(payload) },
        ),
    ]);

    setApiInfo("ORDER_MEMORY", result.usedPath || "—", result.attempts);

    if (!result.ok) {
      const hint = result.status ? `HTTP ${result.status}` : "erro";
      const msg = extractErrMsg(result.data);
      setToastAuto({
        kind: "err",
        msg: `Falha ao reordenar (${hint})${msg ? ` — ${msg}` : ""}.`,
      });
      return false;
    }

    return true;
  }

  async function moveMemory(memoryId: number, dir: -1 | 1) {
    if (!openChapterId) return;
    if (saving || loading || loadingMemories) return;

    const withEff = buildEffectiveOrders(chapterMemories) as any[];
    const idx = withEff.findIndex((x) => x.memory_id === memoryId);
    if (idx < 0) return;

    const j = idx + dir;
    if (j < 0 || j >= withEff.length) return;

    const a = withEff[idx];
    const b = withEff[j];

    const ao = Number(a._eff);
    const bo = Number(b._eff);

    setSaving(true);
    try {
      const ok1 = await setMemoryOrder(openChapterId, a.memory_id, bo);
      if (!ok1) return;
      const ok2 = await setMemoryOrder(openChapterId, b.memory_id, ao);
      if (!ok2) return;

      await loadChapterMemories(openChapterId);
      setToastAuto({ kind: "ok", msg: "Ordem atualizada." }, 2200);
    } finally {
      setSaving(false);
    }
  }

  function goToMemoryHub(memoryId: number, mode: "view" | "edit" = "view") {
    try {
      sessionStorage.setItem("hdud_open_memory_id", String(memoryId));
      sessionStorage.setItem("hdud_memory_open_mode", mode);
    } catch {}

    try {
      window.location.assign("/memories");
    } catch {
      window.location.href = "/memories";
    }
  }

  function handleOpenMemory(memoryId: number) {
    goToMemoryHub(memoryId, "view");
  }

  function handleEditMemory(memoryId: number) {
    goToMemoryHub(memoryId, "edit");
  }

  async function handleRemoveMemory(memoryId: number) {
    const target = chapterMemories.find((m) => m.memory_id === memoryId);
    const label = target?.title?.trim() || `Memória #${memoryId}`;

    const ok = window.confirm(
      `Remover “${label}” deste capítulo?\n\nA memória continuará existindo no acervo, apenas sairá deste capítulo.`,
    );

    if (!ok) return;
    await unlinkMemory(memoryId);
  }

  async function reloadSelected() {
    if (!openChapterId) return;
    if (!confirmIfDirty("Recarregar capítulo")) return;
    await loadDetail(openChapterId);
    setToastAuto({ kind: "ok", msg: "Capítulo recarregado." });
  }

  function renderPendingDashboardDraftCard() {
    if (
      mode !== "edit" ||
      !isNewUnsaved ||
      !pendingDashboardDraftMemories.length
    )
      return null;

    return (
      <div
        style={{
          marginTop: 18,
          borderRadius: 18,
          border: "1px solid rgba(15,23,42,0.08)",
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(250,248,242,0.98) 100%)",
          boxShadow: "0 10px 24px rgba(15,23,42,0.08)",
          padding: 20,
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          overflowX: "hidden",
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 1.1,
            textTransform: "uppercase",
            color: "rgba(15,23,42,0.55)",
          }}
        >
          Prévia vinda do Dashboard
        </div>

        <div
          style={{
            marginTop: 6,
            fontSize: 22,
            fontWeight: 900,
            lineHeight: 1.15,
            color: "#0f172a",
          }}
        >
          Memórias sugeridas para este rascunho
        </div>

        <div style={{ ...aiMutedStyle, marginTop: 8 }}>
          Este capítulo ainda está local. Quando você salvar ou publicar, a HDUD
          criará o capítulo real e tentará vincular automaticamente as memórias
          abaixo.
        </div>

        <div
          style={{
            marginTop: 14,
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              borderRadius: 999,
              padding: "7px 12px",
              background: "#eef6ff",
              border: "1px solid rgba(59,130,246,0.16)",
              color: "#1d4ed8",
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            {pendingDashboardDraftMemories.length} memória(s) pendente(s)
          </span>
        </div>

        <div
          style={{
            marginTop: 16,
            display: "grid",
            gap: 10,
          }}
        >
          {pendingDashboardDraftMemories.map((m) => (
            <div
              key={`pending-draft-memory-${m.memory_id}`}
              style={{
                display: "grid",
                gap: 6,
                minWidth: 0,
                padding: "12px 14px",
                borderRadius: 14,
                background: "#fffefb",
                border: "1px solid rgba(15,23,42,0.08)",
              }}
            >
              <div style={{ fontWeight: 850, color: "#0f172a" }}>
                {m.title || `Memória #${m.memory_id}`}
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "rgba(15,23,42,0.72)",
                  lineHeight: 1.45,
                }}
              >
                {m.preview || "Sem prévia disponível."}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(15,23,42,0.58)",
                  fontWeight: 700,
                }}
              >
                {m.chapter_id
                  ? `Já participa do capítulo #${m.chapter_id}`
                  : "Ainda sem capítulo"}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderAiSuggestionCard() {
    if (mode !== "edit") return null;

    const hasSuggestion = !!aiSuggestion?.suggestion_id;
    const sourceCount =
      aiSuggestion?.meta?.source_memory_count ?? chapterMemories.length ?? 0;
    const confidence =
      aiSuggestion?.data?.confidence_score != null
        ? `${Math.round(Number(aiSuggestion.data.confidence_score) * 100)}%`
        : "—";

    const isApplyingTitle = aiApplyingScope === "title";
    const isApplyingSummary = aiApplyingScope === "summary";
    const isApplyingAll = aiApplyingScope === "all";
    const isAiBusy = aiLoading || !!aiApplyingScope || saving || loading;

    return (
      <div style={aiCardStyle}>
        <div style={aiGlowStyle} />

        <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              display: "flex",
              gap: 14,
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
            }}
          >
            <div style={{ minWidth: 0, flex: "1 1 360px" }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: 1.1,
                  textTransform: "uppercase",
                  color: "rgba(15,23,42,0.55)",
                }}
              >
                Editor assistido por IA
              </div>

              <div
                style={{
                  marginTop: 4,
                  fontSize: 24,
                  fontWeight: 900,
                  lineHeight: 1.12,
                  color: "#0f172a",
                }}
              >
                ✨ Sugerir capítulo com IA
              </div>

              <div style={{ ...aiMutedStyle, marginTop: 8, maxWidth: 920 }}>
                A HDUD lê as memórias vinculadas e propõe uma síntese editorial
                com título, resumo, temas centrais e estrutura sugerida.
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                flexWrap: "wrap",
                minWidth: 0,
                maxWidth: "100%",
              }}
            >
              <button
                type="button"
                onClick={() => void suggestChapterWithAi(false)}
                disabled={isAiBusy || isNewUnsaved || !openChapterId}
                style={{
                  border: "1px solid rgba(34,197,94,0.28)",
                  background: "#16a34a",
                  color: "white",
                  borderRadius: 12,
                  padding: "10px 14px",
                  fontWeight: 800,
                  cursor:
                    isAiBusy || isNewUnsaved || !openChapterId
                      ? "not-allowed"
                      : "pointer",
                  opacity:
                    isAiBusy || isNewUnsaved || !openChapterId ? 0.72 : 1,
                  boxShadow: "0 6px 14px rgba(22,163,74,0.18)",
                }}
                title="Gerar síntese editorial do capítulo"
              >
                {aiLoading ? "Gerando…" : "✨ Sugerir capítulo com IA"}
              </button>

              <button
                type="button"
                onClick={() => void suggestChapterWithAi(true)}
                disabled={isAiBusy || isNewUnsaved || !openChapterId}
                style={{
                  border: "1px solid rgba(15,23,42,0.12)",
                  background: "#ffffff",
                  color: "#0f172a",
                  borderRadius: 12,
                  padding: "10px 14px",
                  fontWeight: 800,
                  cursor:
                    isAiBusy || isNewUnsaved || !openChapterId
                      ? "not-allowed"
                      : "pointer",
                  opacity:
                    isAiBusy || isNewUnsaved || !openChapterId ? 0.72 : 1,
                }}
                title="Gerar uma nova proposta editorial"
              >
                Gerar novamente
              </button>
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(220px, 100%), 1fr))",
              gap: 12,
            }}
          >
            <div
              style={{
                borderRadius: 14,
                padding: 14,
                border: "1px solid rgba(15,23,42,0.08)",
                background: "#fffdf8",
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(15,23,42,0.62)",
                  fontWeight: 700,
                }}
              >
                Memórias lidas
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontSize: 26,
                  fontWeight: 900,
                  color: "#0f172a",
                }}
              >
                {sourceCount || "—"}
              </div>
            </div>

            <div
              style={{
                borderRadius: 14,
                padding: 14,
                border: "1px solid rgba(15,23,42,0.08)",
                background: "#fffdf8",
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(15,23,42,0.62)",
                  fontWeight: 700,
                }}
              >
                Confiança editorial
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontSize: 26,
                  fontWeight: 900,
                  color: "#0f172a",
                }}
              >
                {confidence}
              </div>
            </div>
          </div>

          {aiError ? (
            <div
              style={{
                marginTop: 16,
                borderRadius: 14,
                border: "1px solid rgba(239,68,68,0.20)",
                background: "rgba(254,242,242,0.95)",
                padding: 14,
                color: "#991b1b",
                fontWeight: 700,
              }}
            >
              {aiError}
            </div>
          ) : null}

          {!aiLoading && !hasSuggestion && aiLoadedOnce && !aiError ? (
            <div
              style={{
                marginTop: 16,
                borderRadius: 14,
                border: "1px dashed rgba(15,23,42,0.14)",
                background: "#fffdfa",
                padding: 18,
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Nenhuma sugestão gerada ainda
              </div>
              <div style={{ ...aiMutedStyle, marginTop: 6 }}>
                Quando você acionar a IA, a HDUD vai propor um título, um resumo
                narrativo, temas centrais e uma estrutura sugerida para este
                capítulo.
              </div>
            </div>
          ) : null}

          {hasSuggestion ? (
            <div
              style={{
                marginTop: 18,
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(320px, 100%), 1fr))",
                gap: 16,
                minWidth: 0,
                maxWidth: "100%",
              }}
            >
              <div
                style={{
                  borderRadius: 16,
                  padding: 20,
                  border: "1px solid rgba(15,23,42,0.08)",
                  background: "#fffefb",
                  minWidth: 0,
                  boxSizing: "border-box",
                  overflowX: "hidden",
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    color: "rgba(15,23,42,0.62)",
                    fontWeight: 800,
                    textTransform: "uppercase",
                  }}
                >
                  Título sugerido
                </div>

                <div
                  style={{
                    marginTop: 10,
                    fontSize: 34,
                    lineHeight: 1.08,
                    fontWeight: 950,
                    color: "#0f172a",
                    letterSpacing: "-0.02em",
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  }}
                >
                  {aiSuggestion?.data?.chapter_title_suggestion || "—"}
                </div>

                <div
                  style={{
                    marginTop: 22,
                    fontSize: 12,
                    color: "rgba(15,23,42,0.62)",
                    fontWeight: 800,
                    textTransform: "uppercase",
                  }}
                >
                  Resumo narrativo
                </div>

                <div
                  style={{
                    marginTop: 10,
                    padding: "16px 18px",
                    borderRadius: 14,
                    background: "#fcfaf4",
                    border: "1px solid rgba(15,23,42,0.06)",
                    fontSize: 17,
                    lineHeight: 1.78,
                    color: "#1e293b",
                    whiteSpace: "pre-wrap",
                    minHeight: 180,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                    maxWidth: "100%",
                    boxSizing: "border-box",
                  }}
                >
                  {aiSuggestion?.data?.chapter_summary || "—"}
                </div>

                <div
                  style={{
                    marginTop: 16,
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void applyAiSuggestion("title")}
                    disabled={isAiBusy || !hasSuggestion}
                    style={{
                      border: "1px solid rgba(59,130,246,0.18)",
                      background: "#eef6ff",
                      color: "#1d4ed8",
                      borderRadius: 12,
                      padding: "10px 14px",
                      fontWeight: 800,
                      cursor:
                        isAiBusy || !hasSuggestion ? "not-allowed" : "pointer",
                      opacity: isAiBusy || !hasSuggestion ? 0.62 : 1,
                    }}
                  >
                    {isApplyingTitle ? "Aplicando título…" : "Aplicar título"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void applyAiSuggestion("summary")}
                    disabled={isAiBusy || !hasSuggestion}
                    style={{
                      border: "1px solid rgba(16,185,129,0.18)",
                      background: "#ecfdf5",
                      color: "#047857",
                      borderRadius: 12,
                      padding: "10px 14px",
                      fontWeight: 800,
                      cursor:
                        isAiBusy || !hasSuggestion ? "not-allowed" : "pointer",
                      opacity: isAiBusy || !hasSuggestion ? 0.62 : 1,
                    }}
                  >
                    {isApplyingSummary ? "Aplicando resumo…" : "Aplicar resumo"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void applyAiSuggestion("all")}
                    disabled={isAiBusy || !hasSuggestion}
                    style={{
                      border: "1px solid rgba(109,40,217,0.16)",
                      background: "#f5f3ff",
                      color: "#6d28d9",
                      borderRadius: 12,
                      padding: "10px 14px",
                      fontWeight: 800,
                      cursor:
                        isAiBusy || !hasSuggestion ? "not-allowed" : "pointer",
                      opacity: isAiBusy || !hasSuggestion ? 0.62 : 1,
                    }}
                  >
                    {isApplyingAll ? "Aplicando tudo…" : "Aplicar tudo"}
                  </button>
                </div>

                {(aiSuggestion?.meta?.created_at ||
                  aiSuggestion?.meta?.generated_at) && (
                  <div
                    style={{
                      marginTop: 14,
                      display: "flex",
                      gap: 12,
                      flexWrap: "wrap",
                      color: "rgba(15,23,42,0.62)",
                      fontSize: 12,
                      lineHeight: 1.45,
                    }}
                  >
                    <span>
                      Gerado em{" "}
                      {formatDateBR(
                        aiSuggestion?.meta?.created_at ??
                          aiSuggestion?.meta?.generated_at ??
                          null,
                      )}
                    </span>
                    <span>•</span>
                    <span>Modelo: {aiSuggestion?.meta?.model || "—"}</span>
                    <span>•</span>
                    <span>
                      Prompt: {aiSuggestion?.meta?.prompt_version || "—"}
                    </span>
                    {aiSuggestion?.meta?.suggestion_status ? (
                      <>
                        <span>•</span>
                        <span>
                          Status: {aiSuggestion.meta.suggestion_status}
                        </span>
                      </>
                    ) : null}
                    {aiSuggestion?.meta?.applied_at ? (
                      <>
                        <span>•</span>
                        <span>
                          Aplicado em{" "}
                          {formatDateBR(aiSuggestion.meta.applied_at)}
                        </span>
                      </>
                    ) : null}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 16,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    borderRadius: 16,
                    padding: 18,
                    border: "1px solid rgba(15,23,42,0.08)",
                    background: "#fffefb",
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(15,23,42,0.62)",
                      fontWeight: 800,
                      textTransform: "uppercase",
                    }}
                  >
                    Temas centrais
                  </div>

                  <div
                    style={{
                      marginTop: 12,
                      display: "flex",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    {aiSuggestion?.data?.themes?.length ? (
                      aiSuggestion.data.themes.map((theme, idx) => (
                        <span
                          key={`${theme}-${idx}`}
                          style={{
                            borderRadius: 999,
                            padding: "7px 12px",
                            background: "#eef6ff",
                            border: "1px solid rgba(59,130,246,0.16)",
                            color: "#1d4ed8",
                            fontSize: 13,
                            fontWeight: 800,
                          }}
                        >
                          {theme}
                        </span>
                      ))
                    ) : (
                      <span style={aiMutedStyle}>Sem temas identificados.</span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    borderRadius: 16,
                    padding: 18,
                    border: "1px solid rgba(15,23,42,0.08)",
                    background: "#fffefb",
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(15,23,42,0.62)",
                      fontWeight: 800,
                      textTransform: "uppercase",
                    }}
                  >
                    Estrutura sugerida
                  </div>

                  <div
                    style={{
                      marginTop: 12,
                      display: "grid",
                      gap: 10,
                    }}
                  >
                    {aiSuggestion?.data?.sections?.length ? (
                      aiSuggestion.data.sections.map((section, idx) => (
                        <div
                          key={`${section}-${idx}`}
                          style={{
                            display: "flex",
                            gap: 10,
                            alignItems: "flex-start",
                            padding: "10px 12px",
                            borderRadius: 12,
                            background: "#f8fafc",
                            border: "1px solid rgba(15,23,42,0.08)",
                          }}
                        >
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              minWidth: 24,
                              borderRadius: 999,
                              display: "grid",
                              placeItems: "center",
                              background: "#ede9fe",
                              color: "#6d28d9",
                              fontSize: 12,
                              fontWeight: 900,
                            }}
                          >
                            {idx + 1}
                          </div>
                          <div
                            style={{
                              lineHeight: 1.45,
                              fontWeight: 700,
                              color: "#0f172a",
                            }}
                          >
                            {section}
                          </div>
                        </div>
                      ))
                    ) : (
                      <span style={aiMutedStyle}>Sem seções sugeridas.</span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    borderRadius: 16,
                    padding: 18,
                    border: "1px solid rgba(15,23,42,0.08)",
                    background: "#fffefb",
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(15,23,42,0.62)",
                      fontWeight: 800,
                      textTransform: "uppercase",
                    }}
                  >
                    Arco emocional
                  </div>

                  <div
                    style={{
                      marginTop: 12,
                      display: "flex",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    {aiSuggestion?.data?.emotional_arc?.length ? (
                      aiSuggestion.data.emotional_arc.map((item, idx) => (
                        <span
                          key={`${item}-${idx}`}
                          style={{
                            borderRadius: 999,
                            padding: "7px 12px",
                            background: "#f5f3ff",
                            border: "1px solid rgba(109,40,217,0.14)",
                            color: "#6d28d9",
                            fontSize: 13,
                            fontWeight: 800,
                          }}
                        >
                          {item}
                        </span>
                      ))
                    ) : (
                      <span style={aiMutedStyle}>
                        Sem arco emocional detectado.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  useEffect(() => {
    try {
      const ev = new CustomEvent("hdud:dirty", {
        detail: {
          dirty: !!isDirty,
          message:
            "Você tem alterações não salvas no capítulo. Deseja sair sem salvar?",
          source: "chapters",
        },
      });
      window.dispatchEvent(ev);
    } catch {}
  }, [isDirty]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      (e as any).returnValue = "";
      return "";
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!canUseApi) {
      setToastAuto({
        kind: "warn",
        msg: "Token ausente. Faça login para ver/editar capítulos.",
      });
      return;
    }

    const draft = consumeDashboardDraft();
    if (draft) {
      openDashboardDraftInEditor(draft);
      return;
    }

    try {
      const params = new URLSearchParams(window.location.search);
      const requestedMode = params.get("mode");
      const requestedId = Number(params.get("open"));
      if (requestedMode === "edit" && Number.isFinite(requestedId) && requestedId > 0) {
        pendingOpenChapterIdRef.current = null;
        window.location.replace(`/chapters/${requestedId}`);
        return;
      }
    } catch {
      // mantém o carregamento normal da lista
    }

    void loadList();
  }, [canUseApi]);

  const viewItems = useMemo(() => {
    let list = items.slice();

    const needle = q.trim().toLowerCase();
    if (needle) {
      list = list.filter((c) => {
        const t = String(c.title ?? "").toLowerCase();
        const d = String(c.description ?? "").toLowerCase();
        return (
          t.includes(needle) ||
          d.includes(needle) ||
          String(c.chapter_id).includes(needle)
        );
      });
    }

    if (statusFilter !== "ALL")
      list = list.filter((c) => c.status === statusFilter);

    if (sortKey === "TITLE") {
      list.sort((a, b) =>
        String(a.title ?? "").localeCompare(String(b.title ?? ""), "pt-BR", {
          sensitivity: "base",
        }),
      );
    } else {
      list.sort((a, b) => {
        const da = new Date(a.updated_at || a.created_at || 0).getTime();
        const db = new Date(b.updated_at || b.created_at || 0).getTime();
        return sortKey === "RECENT" ? db - da : da - db;
      });
    }

    return list;
  }, [items, q, statusFilter, sortKey]);

  const countLabel = useMemo(() => {
    const filtered =
      q.trim().length > 0 || statusFilter !== "ALL" || sortKey !== "RECENT";
    return filtered
      ? `${viewItems.length}/${items.length} capítulo(s)`
      : `${items.length} capítulo(s)`;
  }, [items.length, viewItems.length, q, statusFilter, sortKey]);

  const latestChapter = useMemo(() => {
    if (items.length === 0) return null;
    const sorted = items
      .slice()
      .sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at).getTime() -
          new Date(a.updated_at || a.created_at).getTime(),
      );
    return sorted[0] ?? null;
  }, [items]);

  const pulseLabel = useMemo(() => {
    if (!latestChapter)
      return "Seu mapa ainda está vazio — comece com o primeiro capítulo.";
    const at = latestChapter.updated_at || latestChapter.created_at;
    return `Último capítulo ${daysAgoLabel(at)}.`;
  }, [latestChapter]);

  const moment = useMemo(() => {
    const sorted = viewItems
      .slice()
      .sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at).getTime() -
          new Date(a.updated_at || a.created_at).getTime(),
      );

    const destaque = sorted[0] ?? null;

    let revisitar: ApiChapterListItem | null = null;
    if (sorted.length >= 2) {
      const oldest = viewItems
        .slice()
        .sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
        );
      const pool = oldest.slice(0, Math.min(6, oldest.length));
      revisitar = pool[Math.floor(Math.random() * pool.length)] ?? null;
    }

    return { destaque, revisitar };
  }, [viewItems]);

  const microcopy = useMemo(() => {
    const parts: string[] = [];
    const needle = q.trim();

    if (needle) parts.push(`busca: “${needle}”`);
    if (statusFilter !== "ALL")
      parts.push(
        statusFilter === "PUBLIC" ? "status: públicos" : "status: rascunhos",
      );
    if (sortKey === "OLD") parts.push("ordem: mais antigos");
    if (sortKey === "TITLE") parts.push("ordem: por título");

    if (parts.length === 0)
      return "Um mapa vivo da sua vida — fases que organizam e dão sentido às memórias.";
    return `Mostrando ${parts.join(" • ")}.`;
  }, [q, statusFilter, sortKey]);

  const pickerViewItems = useMemo(() => {
    const needle = pickerQ.trim().toLowerCase();
    if (!needle) return pickerItems;

    return pickerItems.filter((m) => {
      const t = String(m.title ?? "").toLowerCase();
      const c = String(m.content ?? "").toLowerCase();
      return (
        t.includes(needle) ||
        c.includes(needle) ||
        String(m.memory_id).includes(needle)
      );
    });
  }, [pickerItems, pickerQ]);

  const linkedIds = useMemo(
    () => new Set(chapterMemories.map((m) => m.memory_id)),
    [chapterMemories],
  );

  const editorialBody = stripRepeatedOpeningTitle(body, title);
  const [editorOpeningBody, editorContinuationBody] = splitChapterBody(editorialBody);
  const editorImages = useMemo(() => chapterMemories.map((m) => ({ memory: m, src: getChapterMemoryImage(m) })).filter((x) => !!x.src).slice(0, 3), [chapterMemories]);
  const updateEditorialBody = (opening: string, continuation: string) => setBody(continuation.trim() ? `${opening.trimEnd()}\n\n${continuation.trimStart()}` : opening);

  useEffect(() => {
    autoSizeTextarea(ecxTitleRef.current, 72);
    autoSizeTextarea(ecxDescriptionRef.current, 44);
    autoSizeTextarea(ecxOpeningRef.current, 390);
    autoSizeTextarea(ecxContinuationRef.current, 220);
  }, [title, description, editorOpeningBody, editorContinuationBody]);

  return (
    <div
      style={{
        ...ui.page,
        padding: "10px 0 26px",
        width: "100%",
        maxWidth: "100%",
        overflowX: "hidden",
      }}
    >
      <div
        style={{
          ...ui.container,
          width: "100%",
          maxWidth: 920,
          margin: "0 auto",
          boxSizing: "border-box",
          minWidth: 0,
          overflowX: "hidden",
        }}
      >
        <div style={ui.headerCard}>
          <div style={ui.headerGlow} />

          <div style={ui.h1Row}>
            <div>
              <h1 style={ui.h1}>Capítulos</h1>
              <div style={ui.subtitle}>
                {greetingPTBR()}, Alexandre.{" "}
                <span style={{ opacity: 0.82 }}>{pulseLabel}</span>
              </div>
            </div>

            <div style={ui.pill}>{countLabel}</div>
          </div>

          <div
            style={{
              marginTop: 10,
              opacity: 0.82,
              fontWeight: 750,
              position: "relative",
              zIndex: 1,
            }}
          >
            {microcopy}
          </div>

          {mode === "list" ? (
            <div style={ui.toolbarRow}>
              <button
                type="button"
                style={ui.btnPrimary}
                onClick={() => void openNewChapterComposer()}
                disabled={loading || saving}
                title="Começar um novo capítulo"
              >
                + Criar capítulo
              </button>

              <div style={ui.spacer} />

              <input
                style={{
                  ...ui.input,
                  width: "min(280px, 100%)",
                  flex: "1 1 220px",
                }}
                placeholder="Buscar (título, descrição ou #ID)…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />

              <select
                style={ui.select}
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
              >
                <option value="ALL">Status: Todos</option>
                <option value="DRAFT">Status: Rascunhos</option>
                <option value="PUBLIC">Status: Públicos</option>
              </select>

              <select
                style={ui.select}
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
              >
                <option value="RECENT">Mais recentes</option>
                <option value="OLD">Mais antigos</option>
                <option value="TITLE">Título</option>
              </select>

              <button
                type="button"
                style={ui.btn}
                onClick={() => void loadList()}
                disabled={loading || saving}
              >
                {loading ? "Atualizando…" : "Atualizar"}
              </button>

              <button
                type="button"
                style={showDiag ? ui.btnPrimary : ui.btn}
                onClick={() => setShowDiag((v) => !v)}
                disabled={loading || saving}
              >
                Diagnóstico
              </button>
            </div>
          ) : null}
        </div>

        {mode === "list" ? (
          <>
            <ChaptersMoments
              ui={ui}
              latestChapter={latestChapter}
              pulseLabel={pulseLabel}
              destaque={moment.destaque}
              revisitar={moment.revisitar}
              hoverId={hoverId}
              setHoverId={setHoverId}
              confirmIfDirty={confirmIfDirty}
              onOpenChapter={(chapterId) => {
                if (!confirmIfDirty("Abrir capítulo")) return;
                window.location.assign(`/chapters/${chapterId}`);
              }}
            />

            <ChaptersList
              ui={ui}
              items={viewItems}
              allItemsCount={items.length}
              openChapterId={openChapterId}
              selectedChapterId={selectedChapterId}
              hoverId={hoverId}
              setHoverId={setHoverId}
              confirmIfDirty={confirmIfDirty}
              onOpenChapter={(chapterId) => {
                if (!confirmIfDirty("Abrir capítulo")) return;
                window.location.assign(`/chapters/${chapterId}`);
              }}
              onClearFilters={() => {
                setQ("");
                setStatusFilter("ALL");
                setSortKey("RECENT");
              }}
            />
          </>
        ) : null}

        {mode === "edit" ? (
          <>
            <style>{ecxCss}</style>
            <div style={ecx.toolbar}>
              <button type="button" style={ui.btn} onClick={goListMode} disabled={saving}>← Capítulos</button>
              <div style={ecx.toolbarCenter}>
                <span style={ecx.kicker}>{status === "PUBLIC" ? "Publicado" : "Rascunho"}</span>
                <span style={ecx.muted}>{saving ? "Salvando…" : isDirty ? "Alterações pendentes" : "Tudo salvo"}</span>
              </div>
              <div style={ecx.actions}>
                <button type="button" style={ui.btn} onClick={() => void saveDraft()} disabled={loading || saving}>Salvar</button>
                {status === "PUBLIC" ? <button type="button" style={ui.btn} onClick={() => void unpublish()} disabled={loading || saving}>Despublicar</button> : null}
                <button type="button" style={ui.btnPrimary} onClick={() => void publish()} disabled={loading || saving}>Publicar</button>
              </div>
            </div>

            <article style={ecx.paper}>
              <div style={ecx.chapterLabel}>CAPÍTULO</div>
              <textarea ref={ecxTitleRef} rows={1} className="ecx-title" value={title} onChange={(e) => setTitle(e.target.value)} onInput={(e) => autoSizeTextarea(e.currentTarget, 72)} placeholder="Título do capítulo" style={ecx.title} />
              <section className="ecx-opening" style={ecx.opening}>
                <div className="ecx-mosaic" style={editorImages.length ? ecx.mosaic : ecx.mosaicEmpty}>
                  {editorImages.length ? editorImages.map(({memory, src}, index) => (
                    <figure key={`${memory.memory_id}-${index}`} style={ecx.editorFigure}>
                      <img src={src!} alt={memory.title || "Imagem do capítulo"} style={ecx.image} onError={(e) => { e.currentTarget.closest("figure")?.setAttribute("hidden", "true"); }} />
                      <figcaption style={ecx.editorCaption}>{memory.title || `Memória ${memory.memory_id}`}</figcaption>
                    </figure>
                  )) : <><span style={ecx.emptyMark}>HDUD</span><small style={ecx.emptyText}>{loadingMemories ? "Carregando imagens…" : "As imagens das memórias aparecerão aqui."}</small></>}
                </div>
                <textarea ref={ecxOpeningRef} className="ecx-body" value={editorOpeningBody} onChange={(e) => updateEditorialBody(e.target.value, editorContinuationBody)} onInput={(e) => autoSizeTextarea(e.currentTarget, 390)} placeholder="Escreva sua história aqui…" style={ecx.openingText} />
              </section>

              <textarea ref={ecxContinuationRef} className="ecx-body" value={editorContinuationBody} onChange={(e) => updateEditorialBody(editorOpeningBody, e.target.value)} onInput={(e) => autoSizeTextarea(e.currentTarget, 220)} placeholder={editorOpeningBody ? "Continue a narrativa…" : ""} style={{...ecx.fullText, display: editorContinuationBody || editorialBody.length > 1100 ? "block" : "none"}} />

              <footer style={ecx.editorFooter}>
                <button type="button" style={ecx.textButton} onClick={() => void openPicker()} disabled={isNewUnsaved || saving}>+ Inserir memória</button>
                <span>{chapterMemories.length} memória(s) · {versionLabel} · atualizado {updatedAt}</span>
                {showDiag ? <span>{lastApiInfo} · {dirtyInfo}</span> : null}
              </footer>
            </article>

            {toast ? <div style={{...ecx.toast, background: toast.kind === "ok" ? "rgba(52,199,89,.10)" : toast.kind === "warn" ? "rgba(255,204,0,.10)" : "rgba(255,59,48,.10)"}}>{toast.msg}</div> : null}
            {renderPendingDashboardDraftCard()}
            {renderAiSuggestionCard()}
          </>
        ) : null}

        {newChapterOpen ? (
          <div
            className="new-chapter-backdrop"
            role="presentation"
            onMouseDown={() => closeNewChapterComposer()}
          >
            <section
              className="new-chapter-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Novo Capítulo"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="new-chapter-scroll">
                <p className="new-chapter-kicker">NOVO CAPÍTULO</p>
                <h2>Comece pelo capítulo que você deseja construir.</h2>

                <label className="new-chapter-field">
                  <span>Título</span>
                  <input
                    autoFocus
                    value={newChapterTitle}
                    onChange={(event) => setNewChapterTitle(event.target.value)}
                    disabled={newChapterCreating}
                    placeholder=""
                  />
                </label>

                <label className="new-chapter-field">
                  <span>Sobre o que será este capítulo?</span>
                  <textarea
                    value={newChapterDescription}
                    onChange={(event) => setNewChapterDescription(event.target.value)}
                    disabled={newChapterCreating}
                    rows={4}
                    placeholder=""
                  />
                </label>

                <div className="new-chapter-memory-head">
                  <strong>Escolha as memórias</strong>
                  <span>Adicione ou remova memórias antes de gerar o manuscrito.</span>
                </div>

                <div className="new-chapter-memory-list">
                  {newChapterLoadingMemories ? (
                    <p className="new-chapter-muted">Carregando suas memórias...</p>
                  ) : null}

                  {!newChapterLoadingMemories && !newChapterMemories.length ? (
                    <p className="new-chapter-muted">Nenhuma memória disponível.</p>
                  ) : null}

                  {newChapterMemories.map((memory) => {
                    const checked = newChapterSelectedIds.includes(memory.memory_id);
                    return (
                      <label
                        key={memory.memory_id}
                        className={`new-chapter-memory-item${checked ? " selected" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={newChapterCreating}
                          onChange={() => toggleNewChapterMemory(memory.memory_id)}
                        />
                        <span>
                          <strong>{memory.title || `Memória ${memory.memory_id}`}</strong>
                          <small>● Adicionada por você</small>
                        </span>
                      </label>
                    );
                  })}
                </div>

                {newChapterError ? (
                  <div className="new-chapter-error">{newChapterError}</div>
                ) : null}
              </div>

              <footer className="new-chapter-actions">
                <button
                  type="button"
                  className="new-chapter-secondary"
                  disabled={newChapterCreating}
                  onClick={closeNewChapterComposer}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="new-chapter-primary"
                  disabled={
                    newChapterCreating ||
                    newChapterTitle.trim().length < 2 ||
                    !newChapterSelectedIds.length
                  }
                  onClick={() => void createChapterFromComposer()}
                >
                  {newChapterCreating ? "Criando..." : "Continuar para o manuscrito"}
                </button>
              </footer>
            </section>
          </div>
        ) : null}

        <MemoryPickerModal
          ui={ui}
          pickerOpen={pickerOpen}
          pickerQ={pickerQ}
          pickerLoading={pickerLoading}
          pickerViewItems={pickerViewItems}
          linkedIds={linkedIds}
          linkedElsewhereMap={linkedElsewhereMap}
          openChapterId={openChapterId}
          saving={saving}
          setPickerOpen={setPickerOpen}
          setPickerQ={setPickerQ}
          setMoveLink={setMoveLink}
          linkMemory={linkMemory}
        />

        <MoveMemoryModal
          ui={ui}
          moveLink={moveLink}
          saving={saving}
          openChapterId={openChapterId}
          setMoveLink={setMoveLink}
          setPickerOpen={setPickerOpen}
          setLinkedElsewhereMap={setLinkedElsewhereMap}
          doMoveMemory={doMoveMemory}
          loadChapterMemories={loadChapterMemories}
        />
      </div>
    </div>
  );
}


const ecxCss = `
  .new-chapter-backdrop{position:fixed;inset:0;z-index:12000;background:rgba(34,29,22,.34);backdrop-filter:blur(4px);display:grid;place-items:center;padding:24px;box-sizing:border-box}
  .new-chapter-dialog{width:min(760px,calc(100vw - 48px));max-height:calc(100vh - 48px);background:#fffdf9;border:1px solid rgba(48,42,34,.12);border-radius:24px;box-shadow:0 30px 90px rgba(55,44,31,.26);display:flex;flex-direction:column;overflow:hidden;color:#101b31;font-family:Inter,system-ui,sans-serif}
  .new-chapter-scroll{padding:38px 42px 24px;overflow:auto}
  .new-chapter-kicker{margin:0;color:#a66c16;font-size:12px;letter-spacing:.13em;text-transform:uppercase;font-weight:800}
  .new-chapter-dialog h2{margin:12px 0 28px;font-family:Georgia,"Times New Roman",serif;font-size:clamp(38px,5vw,54px);line-height:.98;letter-spacing:-.025em;font-weight:600;max-width:620px}
  .new-chapter-field{display:block;margin-top:22px}
  .new-chapter-field>span,.new-chapter-memory-head strong{display:block;font-family:Georgia,"Times New Roman",serif;font-size:18px;font-weight:700;margin-bottom:10px}
  .new-chapter-field input,.new-chapter-field textarea{width:100%;box-sizing:border-box;border:1px solid rgba(48,42,34,.18);border-radius:13px;background:#fff;padding:15px 16px;font:16px/1.5 Georgia,"Times New Roman",serif;color:#101b31;outline:none}
  .new-chapter-field input:focus,.new-chapter-field textarea:focus{border-color:rgba(166,108,22,.55);box-shadow:0 0 0 3px rgba(166,108,22,.08)}
  .new-chapter-memory-head{margin-top:26px}.new-chapter-memory-head strong{margin-bottom:4px}.new-chapter-memory-head span{display:block;color:#707681;font-family:Georgia,"Times New Roman",serif;font-size:15px}
  .new-chapter-memory-list{margin-top:13px;border-top:1px solid rgba(48,42,34,.12);border-bottom:1px solid rgba(48,42,34,.12);max-height:310px;overflow:auto}
  .new-chapter-memory-item{display:flex;gap:14px;align-items:flex-start;padding:14px 9px;border-bottom:1px solid rgba(48,42,34,.08);cursor:pointer;background:transparent;transition:background .15s}
  .new-chapter-memory-item:last-child{border-bottom:0}.new-chapter-memory-item:hover,.new-chapter-memory-item.selected{background:rgba(166,108,22,.045)}
  .new-chapter-memory-item input{margin-top:4px}.new-chapter-memory-item>span{min-width:0}.new-chapter-memory-item strong{display:block;font-family:Georgia,"Times New Roman",serif;font-size:17px}.new-chapter-memory-item small{display:block;margin-top:4px;color:#737985;font-size:12px}
  .new-chapter-muted{padding:16px 8px;color:#737985}.new-chapter-error{margin-top:14px;padding:11px 13px;border-radius:10px;background:#fff0ee;border:1px solid #f3c4bf;color:#9b3028;font-size:13px;font-weight:700}
  .new-chapter-actions{display:flex;justify-content:flex-end;gap:10px;padding:17px 24px;border-top:1px solid rgba(48,42,34,.1);background:#fffaf4}
  .new-chapter-actions button{border-radius:12px;padding:11px 16px;font-weight:800;cursor:pointer}.new-chapter-actions button:disabled{opacity:.5;cursor:not-allowed}
  .new-chapter-secondary{border:1px solid rgba(48,42,34,.14);background:#fff;color:#273247}.new-chapter-primary{border:1px solid #14213a;background:#14213a;color:#fff}
  .ecx-title, .ecx-description, .ecx-body { width:100%; border:0 !important; outline:none !important; box-shadow:none !important; background:transparent !important; color:inherit; box-sizing:border-box; overflow:hidden; resize:none; }
  .ecx-title { white-space:pre-wrap; overflow-wrap:anywhere; }
  .ecx-body { white-space:pre-wrap; }
  @media (max-width:760px){ .ecx-opening{grid-template-columns:1fr !important}.ecx-mosaic{min-height:300px !important}.ecx-title{font-size:42px !important} }
`;

const ecx: Record<string, React.CSSProperties> = {
  toolbar: { display:"grid", gridTemplateColumns:"auto 1fr auto", alignItems:"center", gap:14, position:"relative", zIndex:2, padding:"12px 0 18px", background:"transparent" },
  toolbarCenter: { display:"flex", justifyContent:"center", gap:12, alignItems:"center" },
  kicker: { fontSize:11, letterSpacing:1.5, textTransform:"uppercase", opacity:.62 },
  muted: { fontSize:12, opacity:.46 },
  actions: { display:"flex", gap:8, alignItems:"center" },
  paper: { width:"100%", maxWidth:1080, margin:"8px auto 42px", padding:"clamp(34px, 6vw, 80px)", background:"var(--hdud-surface, #fffdf8)", boxShadow:"0 24px 70px rgba(36,29,20,.10)", boxSizing:"border-box", borderRadius:4 },
  chapterLabel: { fontSize:11, fontWeight:800, letterSpacing:3, opacity:.44, marginBottom:22 },
  title: { minHeight:72, resize:"none", overflow:"hidden", fontFamily:"Georgia, 'Times New Roman', serif", fontSize:"clamp(46px, 7vw, 80px)", fontWeight:500, lineHeight:1.02, letterSpacing:-2.1, padding:0 },
  description: { minHeight:44, resize:"none", fontFamily:"Georgia, 'Times New Roman', serif", fontSize:20, lineHeight:1.55, opacity:.66, padding:0, marginTop:16 },
  opening: { display:"grid", gridTemplateColumns:"minmax(320px,.92fr) minmax(0,1.08fr)", gap:"clamp(24px,3.6vw,44px)", alignItems:"start", marginTop:42 },
  mosaic: { display:"flex", flexDirection:"column", gap:14, minHeight:390 },
  mosaicEmpty: { minHeight:390, display:"flex", flexDirection:"column", justifyContent:"center", alignItems:"center", textAlign:"center", gap:10, border:"1px solid rgba(80,62,38,.12)", background:"linear-gradient(145deg,rgba(185,157,105,.16),rgba(255,255,255,.2))" },
  editorFigure: { margin:0, borderRadius:12, overflow:"hidden", background:"rgba(50,40,30,.04)", boxShadow:"0 10px 24px rgba(36,29,20,.08)" },
  image: { width:"100%", height:180, objectFit:"cover", display:"block" },
  editorCaption: { padding:"8px 10px", fontFamily:"Georgia, 'Times New Roman', serif", fontSize:11, lineHeight:1.35, opacity:.58 },
  emptyMark: { fontFamily:"Georgia, 'Times New Roman', serif", fontSize:34, letterSpacing:5, opacity:.65 },
  emptyText: { maxWidth:220, lineHeight:1.5, opacity:.48 },
  openingText: { minHeight:390, resize:"none", overflow:"hidden", fontFamily:"Georgia, 'Times New Roman', serif", fontSize:20, lineHeight:1.86, padding:0, whiteSpace:"pre-wrap" },
  fullText: { minHeight:360, resize:"none", overflow:"hidden", fontFamily:"Georgia, 'Times New Roman', serif", fontSize:20, lineHeight:1.86, padding:0, marginTop:28, whiteSpace:"pre-wrap" },
  editorFooter: { display:"flex", flexWrap:"wrap", justifyContent:"space-between", gap:12, marginTop:48, paddingTop:18, borderTop:"1px solid rgba(80,62,38,.10)", fontSize:12, opacity:.55 },
  textButton: { border:0, background:"transparent", cursor:"pointer", color:"inherit", fontWeight:700, padding:0 },
  toast: { maxWidth:1080, margin:"-28px auto 24px", padding:12, borderRadius:10, fontSize:13 },
};
