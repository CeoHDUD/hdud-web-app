// C:\HDUD_DATA\hdud-web-app\src\memories\MemoryDetailPage.tsx

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import EnforcementLimitModal, { type EnforcementLimitKind } from "../components/quota/EnforcementLimitModal";
import {
  handleQuotaIfAny,
  quotaPayloadToUserMessage,
  type QuotaModalType,
} from "../lib/quotaInterceptor";
import MemoryEditorialReviewPanel from "../components/memory-editorial/MemoryEditorialReviewPanel";

type Props = { token?: string | null; onLogout?: () => void };

type MemoryDetail = {
  id?: number | string;
  authorId?: number | string;
  chapterId?: number | null;
  phaseId?: number | null;
  lifePhase?: string | null;
  phaseName?: string | null;
  title?: string | null;
  content?: string;
  createdAt?: string;
  versionNumber?: number;
  isDeleted?: boolean;
  photoUrl?: string | null;
  originType?: string | null;
  publicationStatus?: string | null;
  publishedAt?: string | null;
  publishedVersionNumber?: number | null;
  meta?: { can_edit?: boolean; current_version?: number } | any;
  raw?: any;
};

type MemoryPublication = {
  memory_id: number;
  status?: "DRAFT" | "PUBLISHED" | string;
  persisted_status?: "DRAFT" | "PUBLISHED" | string;
  is_publishable?: boolean;
  pending_requirements?: string[];
  published_at?: string | null;
  published_version_number?: number | null;
};

type MemoryVersion = {
  memory_id: number;
  version_number: number;
  title?: string | null;
  content?: string;
  created_at?: string;
  created_by?: string;
};

type DiffRow = { t: "eq" | "add" | "del"; v: string };

type MemoryAudioItem = {
  media_id: number;
  memory_id: number;
  author_id?: number;
  media_type?: string;
  audio_url?: string | null;
  storage_path?: string | null;
  original_file_name?: string | null;
  mime_type?: string | null;
  file_size_bytes?: number | null;
  duration_seconds?: number | null;
  transcription_status?: string | null;
  transcription_raw?: string | null;
  transcription_validated?: string | null;
  transcription_refined?: string | null;
  language_code?: string | null;
  stt_provider?: string | null;
  stt_job_id?: string | null;
  is_primary_for_memory?: boolean | number | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type MemoryEditorialChange = {
  type?: string | null;
  category?: string | null;
  title?: string | null;
  before?: string | null;
  after?: string | null;
  rationale?: string | null;
  impact?: string | null;
  confidence?: number | null;
};

type MemoryEditorialSuggestion = {
  ok?: boolean;
  memory_id?: number;
  proposal_id?: number;
  ai_usage_id?: number | null;
  ai_usage_ids?: number[];
  prompt_version?: string | null;
  original?: {
    title?: string | null;
    content?: string | null;
  };
  suggestion?: {
    title?: string | null;
    content?: string | null;
  };
  editorial?: {
    model?: string | null;
    prompt_version?: string | null;
    voice_preserved?: boolean;
    voice_profile_used?: boolean;
    emotional_intensity?: number | null;
    changes_summary?: string[];
    editorial_changes?: MemoryEditorialChange[];
    source_policy?: string | null;
  };
};

type MemoryProvenance = {
  ok?: boolean;
  memory_id?: number;
  memory_version_id?: number;
  version_number?: number;
  version_origin_code?: string | null;
  source_proposal_id?: number | null;
  provenance_granularity?: string | null;
  has_ai_provenance?: boolean;
  segments?: Array<{
    segment_id?: number | null;
    segment_order?: number | null;
    start?: number | null;
    end?: number | null;
    origin?: "AUTHOR_SOURCE" | "AI_GENERATED" | "AUTHOR_EDIT" | string;
    source_proposal_id?: number | null;
    text?: string | null;
  }>;
};


type TaxonomyItem = {
  code: string;
  label: string;
  description?: string | null;
  locale?: string | null;
  sort_order?: number | null;
};

type MeiTaxonomy = {
  life_periods?: TaxonomyItem[];
  editorial_contexts?: TaxonomyItem[];
  narrative_roles?: TaxonomyItem[];
  editorial_certainty?: TaxonomyItem[];
  domains?: Record<string, TaxonomyItem[]>;
};


function normalizeMeiTaxonomyPayload(payload: any): MeiTaxonomy {
  const domains = payload?.domains && typeof payload.domains === "object"
    ? payload.domains as Record<string, unknown>
    : {};
  const domainEntries = Object.entries(domains);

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
      locale: item?.locale == null ? null : String(item.locale),
      sort_order: Number(item?.sort_order ?? item?.order ?? 0),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }) || a.code.localeCompare(b.code, "pt-BR", { sensitivity: "base" }));

  const pick = (direct: any, domainAliases: string[], rowAliases: string[]) => {
    const source = Array.isArray(direct) && direct.length
      ? direct
      : domainItems(domainAliases);
    return normalizeItems(source.length ? source : rowItems(rowAliases));
  };

  return {
    life_periods: pick(payload?.life_periods, ["LIFE_PERIOD", "LIFE_PERIODS", "PERIODO_VIDA"], ["LIFE_PERIOD", "LIFE_PERIODS", "PERIODO_VIDA"]),
    editorial_contexts: pick(payload?.editorial_contexts, ["EDITORIAL_CONTEXT", "EDITORIAL_CONTEXTS", "CONTEXT"], ["EDITORIAL_CONTEXT", "EDITORIAL_CONTEXTS", "CONTEXT"]),
    narrative_roles: pick(payload?.narrative_roles, ["NARRATIVE_ROLE", "NARRATIVE_ROLES", "ROLE"], ["NARRATIVE_ROLE", "NARRATIVE_ROLES", "ROLE"]),
    editorial_certainty: pick(payload?.editorial_certainty, ["CERTAINTY", "EDITORIAL_CERTAINTY"], ["CERTAINTY", "EDITORIAL_CERTAINTY"]),
    domains: payload?.domains || {},
  };
}

type MemoryNarrativeIntelligence = {
  memory_id?: number;
  author_id?: number;
  version_number?: number;
  life_period_code?: string | null;
  life_period?: string | null;
  narrative_arc_code?: string | null;
  narrative_arc?: string | null;
  context_code?: string | null;
  editorial_context?: string | null;
  narrative_role_code?: string | null;
  narrative_role?: string | null;
  historical_importance?: number | string | null;
  narrative_importance?: number | string | null;
  emotional_intensity?: number | string | null;
  emotional_valence?: number | string | null;
  canonical_story_key?: string | null;
  canonical_story_title?: string | null;
  editorial_notes?: string | null;
  ai_confidence?: number | string | null;
  editorial_certainty?: string | null;
  interpretation_source?: string | null;
  classification_version?: string | null;
  updated_at?: string | null;
};

const API_BASE = "/api";
const DEFAULT_LOCALE = "pt-BR";
const REQ_TIMEOUT_MS = 120000;
const EDITORIAL_MARK_RED = "#b91c1c";
const EDITORIAL_MARK_RED_SOFT = "rgba(185,28,28,0.075)";

const LIFE_PHASES = [
  { value: "", label: "— (sem fase)" },
  { value: "CHILDHOOD", label: "Infância" },
  { value: "STUDIES", label: "Estudos" },
  { value: "CAREER", label: "Carreira" },
  { value: "RELATIONSHIPS", label: "Relacionamentos" },
  { value: "FAMILY", label: "Família" },
  { value: "CRISIS", label: "Crises" },
  { value: "ACHIEVEMENTS", label: "Conquistas" },
  { value: "OTHER", label: "Outros" },
] as const;

function lifePhaseLabel(v?: string | null) {
  if (!v) return "—";
  const found = LIFE_PHASES.find((x) => x.value === v);
  return found ? found.label : String(v);
}

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

function getApiBaseUrlAbsolute(): string {
  return ((import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000").replace(
    "localhost",
    "127.0.0.1"
  );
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

type MemoryImageVariant = "feed" | "original" | "thumb";

function stripMemoryImageRuntimeParams(url: string): string {
  const clean = String(url || "").trim();
  if (!clean) return "";

  try {
    const u = new URL(clean);
    u.searchParams.delete("variant");
    u.searchParams.delete("v");
    return u.toString();
  } catch {
    return clean
      .replace(/([?&])(variant|v)=[^&#]*(&?)/gi, (_match, prefix, _key, suffix) => {
        if (prefix === "?" && suffix) return "?";
        if (prefix === "&" && suffix) return "&";
        return "";
      })
      .replace(/[?&]$/, "")
      .replace(/\?&/, "?");
  }
}

function appendMemoryImageRuntimeParams(url: string, params: Record<string, string | number | null | undefined>): string {
  const clean = String(url || "").trim();
  if (!clean) return "";

  try {
    const u = new URL(clean);
    Object.entries(params).forEach(([key, value]) => {
      if (value == null || String(value).trim() === "") return;
      u.searchParams.set(key, String(value));
    });
    return u.toString();
  } catch {
    const pairs = Object.entries(params)
      .filter(([, value]) => value != null && String(value).trim() !== "")
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);

    if (!pairs.length) return clean;
    return `${clean}${clean.includes("?") ? "&" : "?"}${pairs.join("&")}`;
  }
}

function buildMemoryImageVariantUrl(
  rawUrl: string | null | undefined,
  variant: MemoryImageVariant,
  versionSeed: string | number | null | undefined
): string {
  const absolute = toAbsoluteAssetUrl(rawUrl);
  if (!absolute) return "";

  const clean = stripMemoryImageRuntimeParams(absolute);

  if (/\/cdn\/memory-media\/\d+\/memory_\d+\/media_\d+\/(original|feed|thumb)$/i.test(clean)) {
    return appendMemoryImageRuntimeParams(
      clean.replace(/\/(original|feed|thumb)$/i, `/${variant}`),
      { v: versionSeed ?? "1" }
    );
  }

  if (clean.includes("/cdn/memories/")) {
    return appendMemoryImageRuntimeParams(clean, {
      variant,
      v: versionSeed ?? "1",
    });
  }

  return appendMemoryImageRuntimeParams(clean, { v: versionSeed ?? "1" });
}

function isAbortError(e: any) {
  return e?.name === "AbortError" || String(e?.message || "").toLowerCase().includes("aborted");
}

function fmtBytes(bytes?: number | null) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function fmtSeconds(s?: number | null) {
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const min = Math.floor(n / 60);
  const sec = n % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function normalizeAudioStatus(v?: string | null) {
  const s = String(v || "").trim().toLowerCase();

  if (!s) return "pending";
  if (s === "done") return "transcribed";

  return s;
}

function isAudioProcessingStale(item?: MemoryAudioItem | null, maxAgeMs = 15 * 60 * 1000) {
  if (!item || normalizeAudioStatus(item.transcription_status) !== "processing") return false;
  const raw = item.updated_at || item.created_at;
  if (!raw) return false;
  const at = new Date(raw).getTime();
  return Number.isFinite(at) && Date.now() - at > maxAgeMs;
}

function audioStatusLabel(v?: string | null) {
  const s = normalizeAudioStatus(v);
  if (s === "pending") return "Pendente";
  if (s === "processing") return "Processando";
  if (s === "transcribed") return "Transcrito";
  if (s === "validated") return "Validado pelo autor";
  if (s === "refined") return "Refinado editorialmente";
  if (s === "approved") return "Aprovado e aplicado";
  if (s === "failed") return "Falhou";
  return s;
}

function formatQuotaDetailForCommerce(
  type: "PLAN_AUDIO_LIMIT_EXCEEDED" | "PLAN_MONTHLY_LIMIT_EXCEEDED",
  detail?: string
) {
  const raw = String(detail || "").trim();

  if (!raw) {
    return type === "PLAN_AUDIO_LIMIT_EXCEEDED"
      ? "Você não possui créditos suficientes para processar este áudio. Faça upgrade do seu plano ou compre créditos extras para continuar agora."
      : "Seus créditos deste mês acabaram. Para continuar agora, faça upgrade do plano ou compre créditos extras.";
  }

  const monthlyMatch = raw.match(/Restam\s+(\d+)s\s+no mês.*?exige\s+(\d+)s/i);
  if (monthlyMatch) {
    const remaining = Number(monthlyMatch[1] || 0);
    const required = Number(monthlyMatch[2] || 0);

    if (remaining <= 0) {
      return `Seus créditos deste mês acabaram. Este áudio precisa de ${required}s para ser processado. Faça upgrade do plano ou compre créditos extras para continuar agora.`;
    }

    return `Você ainda tem ${remaining}s disponíveis, mas este áudio precisa de ${required}s. Faça upgrade do plano ou compre créditos extras para continuar agora.`;
  }

  const audioMatch = raw.match(/até\s+(\d+)s\s+por áudio.*?possui\s+(\d+)s/i);
  if (audioMatch) {
    const planLimit = Number(audioMatch[1] || 0);
    const required = Number(audioMatch[2] || 0);

    return `Seu plano permite até ${planLimit}s por áudio, mas este envio possui ${required}s. Faça upgrade ou compre créditos extras para continuar sem interrupções.`;
  }

  return raw;
}

function normalizePublicationStatus(v?: string | null) {
  const s = String(v || "").trim().toUpperCase();
  return s === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
}

function publicationStatusLabel(v?: string | null) {
  return normalizePublicationStatus(v) === "PUBLISHED" ? "Publicada" : "Rascunho";
}

function publicationRequirementLabel(code?: string | null) {
  const v = String(code || "").trim().toUpperCase();
  if (v === "MISSING_TITLE") return "Título obrigatório";
  if (v === "MISSING_CONTENT") return "Conteúdo obrigatório";
  if (v === "MEMORY_DELETED") return "Memória removida";
  if (v === "INVALID_VERSION") return "Versão inválida";
  return v || "Pendência editorial";
}

function emitFeedRefreshSignal() {
  try {
    const stamp = new Date().toISOString();
    localStorage.setItem("hdud_feed_refresh_at", stamp);
    window.dispatchEvent(new CustomEvent("hdud:feed-refresh", { detail: { at: stamp } }));
  } catch {}
}

async function getAudioDurationFromFile(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const audio = document.createElement("audio");
      let done = false;

      const finish = (value: number | null) => {
        if (done) return;
        done = true;
        try {
          audio.pause();
        } catch {}
        audio.removeAttribute("src");
        try {
          audio.load();
        } catch {}
        URL.revokeObjectURL(url);
        resolve(value);
      };

      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        const duration = Number(audio.duration);
        if (Number.isFinite(duration) && duration > 0) {
          finish(Math.round(duration));
        } else {
          finish(null);
        }
      };

      audio.onerror = () => finish(null);
      audio.src = url;
    } catch {
      resolve(null);
    }
  });
}

async function resolveAudioDurationSeconds(
  file: File | null,
  fallbackInput?: string | null
): Promise<number | null> {
  const typed = Number(fallbackInput);
  if (Number.isFinite(typed) && typed > 0) {
    return Math.trunc(typed);
  }

  if (!file) return null;

  const fromMetadata = await getAudioDurationFromFile(file);
  if (fromMetadata != null && Number.isFinite(fromMetadata) && fromMetadata > 0) {
    return Math.trunc(fromMetadata);
  }

  return null;
}

function firstMeaningfulSentence(content?: string | null) {
  const raw = String(content || "").replace(/\s+/g, " ").trim();
  if (!raw) return "Esta memória ainda está em construção.";
  if (raw.length <= 240) return raw;

  const parts = raw.split(/(?<=[.!?])\s+/);
  const first = parts.find((p) => p.trim().length > 0) || raw;
  if (first.length <= 240) return first;

  return `${raw.slice(0, 237).trim()}...`;
}

function truncateText(v?: string | null, max = 180) {
  const s = String(v || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s.length <= max) return s;
  return `${s.slice(0, max - 3).trim()}...`;
}

function editorialTextareaRows(v?: string | null) {
  const raw = String(v || "");
  const lineCount = Math.max(1, raw.split("\n").length);
  const visualLines = Math.ceil(raw.length / 92);
  return Math.max(8, Math.min(90, lineCount + visualLines + 3));
}

function normalizeEditorialChangeType(v?: string | null) {
  const s = String(v || "").trim().toLowerCase();

  if (s.includes("ortograf")) return "Ortografia";
  if (s.includes("gram")) return "Gramática";
  if (s.includes("pont")) return "Pontuação";
  if (s.includes("flu")) return "Fluidez";
  if (s.includes("clar")) return "Clareza";
  if (s.includes("voz")) return "Voz do autor";
  if (s.includes("estrut")) return "Estrutura";

  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Curadoria";
}

function buildEditorialChangeCards(params: {
  explicit?: MemoryEditorialChange[] | null;
  summary?: string[] | null;
  rows?: DiffRow[];
}): MemoryEditorialChange[] {
  const explicit = Array.isArray(params.explicit)
    ? params.explicit.filter((x) => x && typeof x === "object")
    : [];

  if (explicit.length) {
    return explicit.slice(0, 12).map((x, idx) => ({
      type: x.type || x.category || "curadoria",
      category: x.category || x.type || "curadoria",
      title: x.title || normalizeEditorialChangeType(x.category || x.type || "curadoria"),
      before: x.before || null,
      after: x.after || null,
      rationale: x.rationale || x.impact || null,
      impact: x.impact || null,
      confidence: x.confidence ?? null,
    }));
  }

  const summary = Array.isArray(params.summary) ? params.summary.filter(Boolean) : [];
  if (summary.length) {
    return summary.slice(0, 12).map((x) => ({
      type: "curadoria",
      category: "curadoria",
      title: String(x),
      before: null,
      after: null,
      rationale: "Ajuste editorial sugerido preservando sentido, voz e verdade factual.",
      impact: null,
      confidence: null,
    }));
  }

  const rows = Array.isArray(params.rows) ? params.rows : [];
  const cards: MemoryEditorialChange[] = [];

  for (let i = 0; i < rows.length && cards.length < 8; i++) {
    const row = rows[i];
    if (row?.t !== "del") continue;

    const next = rows[i + 1];
    if (next?.t !== "add") continue;

    cards.push({
      type: "reescrita",
      category: "reescrita",
      title: "Trecho refinado",
      before: row.v,
      after: next.v,
      rationale: "Reescrita leve para melhorar leitura sem alterar o acontecimento narrado.",
      impact: null,
      confidence: null,
    });
  }

  return cards;
}

function buildEditorialStats(params: {
  cards?: MemoryEditorialChange[];
  rows?: DiffRow[];
}) {
  const cards = Array.isArray(params.cards) ? params.cards : [];
  const rows = Array.isArray(params.rows) ? params.rows : [];

  const byType: Record<string, number> = {
    Ortografia: 0,
    Gramática: 0,
    Pontuação: 0,
    Clareza: 0,
    Fluidez: 0,
  };

  for (const card of cards) {
    const type = normalizeEditorialChangeType(card.category || card.type || card.title);
    if (type in byType) {
      byType[type] += 1;
    }
  }

  const additions = rows.filter((row) => row?.t === "add" && String(row.v || "").trim()).length;
  const removals = rows.filter((row) => row?.t === "del" && String(row.v || "").trim()).length;
  const changedPairs = rows.filter((row, index) => row?.t === "del" && rows[index + 1]?.t === "add").length;

  return {
    orthography: byType.Ortografia,
    grammar: byType.Gramática,
    punctuation: byType.Pontuação,
    clarity: byType.Clareza,
    fluency: byType.Fluidez,
    additions,
    removals,
    changedPairs,
  };
}

export default function MemoryDetailPage(props: Props) {
  const { id } = useParams();
  const nav = useNavigate();
  const token = useMemo(() => props.token || getTokenFromStorage(), [props.token]);

  const [loadingDetail, setLoadingDetail] = useState(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [memory, setMemory] = useState<MemoryDetail | null>(null);

  const [loadingPublication, setLoadingPublication] = useState(false);
  const [publicationError, setPublicationError] = useState<string | null>(null);
  const [deletingMemory, setDeletingMemory] = useState(false);
  const [publication, setPublication] = useState<MemoryPublication | null>(null);
  const [publishingMemory, setPublishingMemory] = useState(false);
  const [unpublishingMemory, setUnpublishingMemory] = useState(false);

  const [loadingVersions, setLoadingVersions] = useState(false);
  const [errorVersions, setErrorVersions] = useState<string | null>(null);
  const [versions, setVersions] = useState<MemoryVersion[]>([]);

  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftLifePeriodCode, setDraftLifePeriodCode] = useState("");
  const [draftContextCode, setDraftContextCode] = useState("");
  const [draftNarrativeRoleCode, setDraftNarrativeRoleCode] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorEdit, setErrorEdit] = useState<string | null>(null);
  const [successEdit, setSuccessEdit] = useState<string | null>(null);

  const [editorialLoading, setEditorialLoading] = useState(false);
  const [editorialApplying, setEditorialApplying] = useState(false);
  const [editorialSuggestion, setEditorialSuggestion] = useState<MemoryEditorialSuggestion | null>(null);
  const [editorialDraftTitle, setEditorialDraftTitle] = useState("");
  const [editorialDraftContent, setEditorialDraftContent] = useState("");
  const [editorialError, setEditorialError] = useState<string | null>(null);
  const [showEditorialDiff, setShowEditorialDiff] = useState(false);
  const [showEditorialDetails, setShowEditorialDetails] = useState(false);
  const [memoryProvenance, setMemoryProvenance] = useState<MemoryProvenance | null>(null);

  const [narrativeIntelligenceLoading, setNarrativeIntelligenceLoading] = useState(false);
  const [narrativeIntelligenceSaving, setNarrativeIntelligenceSaving] = useState(false);
  const [narrativeIntelligenceError, setNarrativeIntelligenceError] = useState<string | null>(null);
  const [narrativeIntelligenceSuccess, setNarrativeIntelligenceSuccess] = useState<string | null>(null);
  const [narrativeIntelligence, setNarrativeIntelligence] = useState<MemoryNarrativeIntelligence | null>(null);
  const [narrativeTaxonomy, setNarrativeTaxonomy] = useState<MeiTaxonomy | null>(null);
  const [narrativeTaxonomyLoading, setNarrativeTaxonomyLoading] = useState(false);
  const [ntgContextsLoading, setNtgContextsLoading] = useState(false);
  const [ntgRolesLoading, setNtgRolesLoading] = useState(false);
  const [ntgPathLoading, setNtgPathLoading] = useState(false);
  const [ntgTaxonomyError, setNtgTaxonomyError] = useState<string | null>(null);
  const [ntgPathStatus, setNtgPathStatus] = useState<"idle" | "valid" | "invalid">("idle");

  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);
  const [editPhotoPreviewUrl, setEditPhotoPreviewUrl] = useState<string>("");

  const [diffVA, setDiffVA] = useState<number | null>(null);
  const [diffVB, setDiffVB] = useState<number | null>(null);
  const [showDiff, setShowDiff] = useState(false);

  const [hoverVersionKey, setHoverVersionKey] = useState<string | null>(null);
  const [showVersions, setShowVersions] = useState(false);

  const [loadingAudio, setLoadingAudio] = useState(false);
  const [errorAudio, setErrorAudio] = useState<string | null>(null);
  const [successAudio, setSuccessAudio] = useState<string | null>(null);
  const [audioItems, setAudioItems] = useState<MemoryAudioItem[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState<number | null>(null);
  const [audioUploadFile, setAudioUploadFile] = useState<File | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string>("");
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingMimeTypeRef = useRef<string>("audio/webm");
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [transcribingAudio, setTranscribingAudio] = useState(false);
  const [transcriptionElapsedSeconds, setTranscriptionElapsedSeconds] = useState(0);
  const transcriptionStartedAtRef = useRef<number | null>(null);
  const [validatingAudio, setValidatingAudio] = useState(false);
  const [refiningAudio, setRefiningAudio] = useState(false);
  const [applyingAudio, setApplyingAudio] = useState(false);
  const [audioDurationInput, setAudioDurationInput] = useState("");
  const [transcriptionRawDraft, setTranscriptionRawDraft] = useState("");
  const [transcriptionValidatedDraft, setTranscriptionValidatedDraft] = useState("");
  const [transcriptionRefinedDraft, setTranscriptionRefinedDraft] = useState("");
  const [applyMode, setApplyMode] = useState<"replace_memory_content" | "append_memory_content">(
    "replace_memory_content"
  );

  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [quotaModalType, setQuotaModalType] = useState<QuotaModalType>(null);
  const [quotaModalDetail, setQuotaModalDetail] = useState<string | undefined>(undefined);
  const [uploadLimitModalOpen, setUploadLimitModalOpen] = useState(false);
  const [uploadLimitBytes, setUploadLimitBytes] = useState<number | null>(null);

  const [heroImageHover, setHeroImageHover] = useState(false);
  const [memoryImageError, setMemoryImageError] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1440
  );

  const memoryIdNum = useMemo(() => {
    const n = Number(id);
    return Number.isFinite(n) ? n : null;
  }, [id]);

  const detailAbortRef = useRef<AbortController | null>(null);
  const publicationAbortRef = useRef<AbortController | null>(null);
  const versionsAbortRef = useRef<AbortController | null>(null);
  const putAbortRef = useRef<AbortController | null>(null);
  const audioAbortRef = useRef<AbortController | null>(null);
  const selectedAudioIdRef = useRef<number | null>(null);
  const transcriptionPollRunRef = useRef(0);

  const hardLogout = useCallback(() => {
    localStorage.removeItem("hdud_access_token");
    localStorage.removeItem("HDUD_TOKEN");
    localStorage.removeItem("access_token");
    localStorage.removeItem("token");
    props.onLogout?.();
    nav("/login");
  }, [nav, props.onLogout]);

  function stopRecordingStream() {
    try {
      recordingStreamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    recordingStreamRef.current = null;
  }

  function closeQuotaModal() {
    setQuotaModalOpen(false);
    setQuotaModalType(null);
    setQuotaModalDetail(undefined);
    nav("/memories", { replace: true });
  }

  function quotaModalKind(): EnforcementLimitKind {
    return quotaModalType === "PLAN_AUDIO_LIMIT_EXCEEDED"
      ? "AUDIO_PER_FILE"
      : "AUDIO_MONTHLY";
  }

  function openQuotaModal(type: Exclude<QuotaModalType, null>, detail?: string) {
    setQuotaModalType(type);
    setQuotaModalDetail(detail);
    setQuotaModalOpen(true);
  }

  function showQuotaBlock(type: "PLAN_AUDIO_LIMIT_EXCEEDED" | "PLAN_MONTHLY_LIMIT_EXCEEDED", detail?: string) {
    const commercialDetail = formatQuotaDetailForCommerce(type, detail);
    setSuccessAudio(null);
    setErrorAudio(null);
    openQuotaModal(type, commercialDetail);
  }

  function showQuotaBlockFromError(err: any): boolean {
    const payload = err?.payload || {};
    const raw = `${payload?.reason_code || ""} ${payload?.code || ""} ${payload?.error_code || ""} ${payload?.type || ""} ${payload?.detail || ""} ${payload?.error || ""} ${err?.message || ""}`.toUpperCase();

    if (
      raw.includes("PLAN_AUDIO_LIMIT_EXCEEDED") ||
      raw.includes("AUDIO_LIMIT") ||
      raw.includes("LIMITE POR ÁUDIO") ||
      raw.includes("LIMITE POR AUDIO") ||
      raw.includes("POR GRAVAÇÃO") ||
      raw.includes("POR GRAVACAO")
    ) {
      showQuotaBlock("PLAN_AUDIO_LIMIT_EXCEEDED", err?.message || payload?.detail || payload?.error);
      return true;
    }

    if (
      raw.includes("PLAN_MONTHLY_LIMIT_EXCEEDED") ||
      raw.includes("PLAN_MONTHLY_QUOTA_EXCEEDED") ||
      raw.includes("AUDIO_TRANSCRIPTION_SECONDS") ||
      raw.includes("FRANQUIA MENSAL") ||
      raw.includes("FRANQUIA DE ÁUDIO") ||
      raw.includes("FRANQUIA DE AUDIO")
    ) {
      showQuotaBlock("PLAN_MONTHLY_LIMIT_EXCEEDED", err?.message || payload?.detail || payload?.error);
      return true;
    }

    return false;
  }

  useEffect(() => {
    selectedAudioIdRef.current = selectedAudioId;
  }, [selectedAudioId]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsImageModalOpen(false);
      }
    }

    if (isImageModalOpen) {
      window.addEventListener("keydown", onKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isImageModalOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onResize = () => setViewportWidth(window.innerWidth);
    onResize();
    window.addEventListener("resize", onResize);

    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    return () => {
      transcriptionPollRunRef.current += 1;

      if (editPhotoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(editPhotoPreviewUrl);
      }
      if (recordedUrl.startsWith("blob:")) {
        URL.revokeObjectURL(recordedUrl);
      }
      try {
        const recorder = mediaRecorderRef.current;
        if (recorder && recorder.state === "recording") recorder.stop();
      } catch {}
      mediaRecorderRef.current = null;
      stopRecordingStream();
    };
  }, [editPhotoPreviewUrl, recordedUrl]);

  const t = useMemo(() => {
    return {
      pageBg: "var(--hdud-bg, #f6f7fb)",
      surface: "var(--hdud-surface, #ffffff)",
      surface2: "var(--hdud-surface-2, #fafafa)",
      text: "var(--hdud-text, #0f172a)",
      text2: "var(--hdud-text-2, #666666)",
      border: "var(--hdud-border, #d7dbe7)",
      borderSoft: "var(--hdud-border-soft, #eeeeee)",
      shadow: "var(--hdud-shadow, 0 14px 30px rgba(20,20,40,.08))",
      btnPrimaryBg: "var(--hdud-btn-primary-bg, #0f172a)",
      btnPrimaryText: "var(--hdud-btn-primary-text, #ffffff)",
      mutedBadgeBg: "var(--hdud-badge-bg, #fafafa)",
      mutedBadgeBorder: "var(--hdud-badge-border, #dddddd)",
      mutedBadgeText: "var(--hdud-badge-text, #222222)",
      okBg: "var(--hdud-ok-bg, #f3fff5)",
      okBorder: "var(--hdud-ok-border, #cce6d0)",
      okText: "var(--hdud-ok-text, #145a20)",
      errBg: "var(--hdud-err-bg, #fff5f5)",
      errBorder: "var(--hdud-err-border, #f3bcbc)",
      errText: "var(--hdud-err-text, #a31212)",
      infoBg: "rgba(15,23,42,0.04)",
      accentSoft: "rgba(15,23,42,0.04)",
      accentSoft2: "rgba(15,23,42,0.06)",
      imageBackdrop: "linear-gradient(135deg, rgba(15,23,42,0.04), rgba(15,23,42,0.01))",
      heroGlow: "radial-gradient(circle at top left, rgba(15,23,42,0.08), transparent 55%)",
    };
  }, []);

  const subtle: CSSProperties = { color: t.text2, fontSize: 13, fontWeight: 750 };

  const isMobileLayout = viewportWidth < 900;
  const isTabletLayout = viewportWidth < 1180;

  const versionCard: CSSProperties = {
    border: `1px solid ${t.borderSoft}`,
    borderRadius: 16,
    padding: 14,
    background: t.surface,
    boxShadow: t.shadow,
    transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
    transform: "translate3d(0,0,0)",
    cursor: "default",
  };

  const versionCardHover: CSSProperties = {
    transform: "translate3d(0,-2px,0)",
    boxShadow: "0 18px 40px rgba(20,20,40,.10)",
    borderColor: "rgba(0,0,0,0.12)",
  };

  const card: CSSProperties = {
    border: `1px solid ${t.borderSoft}`,
    borderRadius: 24,
    background: t.surface,
    boxShadow: t.shadow,
    overflow: "hidden",
  };

  const sectionHeader: CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 14,
  };

  const input: CSSProperties = {
    width: "100%",
    padding: "12px 12px",
    borderRadius: 12,
    border: `1px solid ${t.border}`,
    outline: "none",
    fontSize: 14,
    background: t.surface,
    color: t.text,
    boxSizing: "border-box",
  };

  const textarea: CSSProperties = {
    ...input,
    minHeight: 180,
    resize: "none",
    overflowY: "hidden",
    fontFamily: "inherit",
    lineHeight: 1.5,
  };

  const smallTextarea: CSSProperties = {
    ...textarea,
    minHeight: 120,
  };

  const autoGrowTextarea = useCallback((element: HTMLTextAreaElement | null) => {
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.max(element.scrollHeight, 120)}px`;
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const nodes = document.querySelectorAll<HTMLTextAreaElement>('textarea[data-hdud-autogrow="true"]');
    nodes.forEach((node) => autoGrowTextarea(node));
  }, [
    autoGrowTextarea,
    draftContent,
    transcriptionRawDraft,
    transcriptionValidatedDraft,
    transcriptionRefinedDraft,
    editing,
    audioItems,
    selectedAudioId,
  ]);

  const editPhotoPreviewWrap: CSSProperties = {
    marginTop: 10,
    border: `1px solid ${t.borderSoft}`,
    borderRadius: 14,
    background: t.surface2,
    padding: 12,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: 220,
    overflow: "hidden",
    boxSizing: "border-box",
  };

  const editPhotoPreviewImage: CSSProperties = {
    display: "block",
    width: "auto",
    height: "auto",
    maxWidth: "100%",
    maxHeight: 220,
    objectFit: "contain",
    objectPosition: "center center",
    borderRadius: 12,
    background: t.surface2,
  };

  const primaryBtn: CSSProperties = {
    border: "none",
    borderRadius: 12,
    padding: "11px 14px",
    background: t.btnPrimaryBg,
    color: t.btnPrimaryText,
    cursor: "pointer",
    fontWeight: 900,
    fontSize: 13,
  };

  const ghostBtn: CSSProperties = {
    border: `1px solid ${t.border}`,
    borderRadius: 12,
    padding: "11px 14px",
    background: t.surface,
    color: t.text,
    cursor: "pointer",
    fontWeight: 800,
    fontSize: 13,
  };

  const dangerBtn: CSSProperties = {
    ...ghostBtn,
    border: `1px solid ${t.errBorder}`,
    color: t.errText,
    background: t.errBg,
  };

  const heroBadgeBase: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    padding: "6px 10px",
    fontSize: 12,
    fontWeight: 900,
    border: `1px solid ${t.border}`,
    background: t.surface,
    color: t.text,
    whiteSpace: "nowrap",
  };

  function fmtDateTimeCompactPtBR(iso?: string | null) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = String(d.getFullYear());
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
  }

  async function readJsonOrText(res: Response): Promise<any> {
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      try {
        return await res.json();
      } catch {
        return null;
      }
    }
    try {
      return await res.text();
    } catch {
      return null;
    }
  }

  function messageFromErrorPayload(payload: any): string | null {
    if (!payload) return null;
    if (typeof payload === "string") return payload;
    return payload?.detail || payload?.error || payload?.message || null;
  }

  function unwrapMemory(payload: any): any {
    if (!payload) return null;
    if (payload.memory_id != null) return payload;
    if (payload.memory?.memory_id != null) return payload.memory;
    if (payload.item?.raw?.memory_id != null) return payload.item.raw;
    if (payload.raw?.memory_id != null) return payload.raw;
    return payload;
  }

  function unwrapVersions(payload: any): any[] {
    if (!payload) return [];
    if (Array.isArray(payload.versions)) return payload.versions;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload)) return payload;
    return [];
  }

  function unwrapAudioItems(payload: any): MemoryAudioItem[] {
    if (!payload) return [];
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.audios)) return payload.audios;
    if (Array.isArray(payload.media)) return payload.media;
    if (Array.isArray(payload)) return payload;
    return [];
  }

  function unwrapAudioItem(payload: any): MemoryAudioItem | null {
    if (!payload) return null;
    if (payload.media?.media_id != null) return payload.media;
    if (payload.item?.media_id != null) return payload.item;
    if (payload.media_id != null) return payload;
    return null;
  }

  async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
    const ctrl = (init.signal ? null : new AbortController()) as AbortController | null;
    const signal = (init.signal as AbortSignal | undefined) ?? ctrl?.signal;

    const tmr = setTimeout(() => {
      try {
        ctrl?.abort();
      } catch {}
    }, timeoutMs);

    try {
      const res = await fetch(url, { ...init, signal });
      return res;
    } finally {
      clearTimeout(tmr);
    }
  }

  async function apiGet(path: string, externalSignal?: AbortSignal): Promise<any> {
    if (!token) {
      const err: any = new Error("Sessão expirada. Faça login novamente.");
      err.status = 401;
      throw err;
    }

    const res = await fetchWithTimeout(
      `${API_BASE}${path}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: externalSignal,
      },
      REQ_TIMEOUT_MS
    );

    if (!res.ok) {
      const payload = await readJsonOrText(res);
      const msg = messageFromErrorPayload(payload);
      const err: any = new Error(msg || `HTTP ${res.status}`);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }

    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      const txt = await res.text();
      throw new Error(`Resposta não-JSON (${res.status}). Início: ${txt.slice(0, 80)}`);
    }

    return res.json();
  }

  async function apiPut(path: string, body: any, externalSignal?: AbortSignal): Promise<any> {
    if (!token) {
      const err: any = new Error("Sessão expirada. Faça login novamente.");
      err.status = 401;
      throw err;
    }

    const res = await fetchWithTimeout(
      `${API_BASE}${path}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: externalSignal,
      },
      REQ_TIMEOUT_MS
    );

    if (!res.ok) {
      const payload = await readJsonOrText(res);
      const msg = messageFromErrorPayload(payload);
      const err: any = new Error(msg || `HTTP ${res.status}`);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }

    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      try {
        return await res.json();
      } catch {
        return null;
      }
    }
    return null;
  }

  async function apiPost(path: string, body?: any, externalSignal?: AbortSignal): Promise<any> {
    if (!token) {
      const err: any = new Error("Sessão expirada. Faça login novamente.");
      err.status = 401;
      throw err;
    }

    const hasBody = body !== undefined;
    const res = await fetchWithTimeout(
      `${API_BASE}${path}`,
      {
        method: "POST",
        headers: hasBody
          ? {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            }
          : {
              Authorization: `Bearer ${token}`,
            },
        body: hasBody ? JSON.stringify(body) : undefined,
        cache: "no-store",
        signal: externalSignal,
      },
      REQ_TIMEOUT_MS
    );

    if (!res.ok) {
      const payload = await readJsonOrText(res);
      const quotaHandled = await handleQuotaIfAny(payload, {
        onQuotaExceeded: (type, detail) => {
          showQuotaBlock(type, detail);
        },
      });

      if (quotaHandled) {
        const err: any = new Error(quotaPayloadToUserMessage(payload));
        err.status = res.status;
        err.payload = payload;
        err.quotaHandled = true;
        throw err;
      }

      const msg = messageFromErrorPayload(payload);
      const err: any = new Error(msg || `HTTP ${res.status}`);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }

    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      try {
        return await res.json();
      } catch {
        return null;
      }
    }
    return null;
  }




  function normalizeNtgItems(payload: any): TaxonomyItem[] {
    const candidates = [
      payload?.items,
      payload?.data,
      payload?.life_periods,
      payload?.contexts,
      payload?.editorial_contexts,
      payload?.roles,
      payload?.narrative_roles,
      payload?.result,
      payload,
    ];
    const source = candidates.find((value) => Array.isArray(value)) || [];
    return (source as any[])
      .filter((item) => item && String(item?.code ?? item?.value ?? item?.taxonomy_code ?? "").trim())
      .map((item) => ({
        code: String(item?.code ?? item?.value ?? item?.taxonomy_code ?? "").trim(),
        label: String(item?.label ?? item?.name ?? item?.translation ?? item?.title ?? item?.code ?? "").trim(),
        description: item?.description == null ? null : String(item.description),
        locale: item?.locale == null ? null : String(item.locale),
        sort_order: Number(item?.sort_order ?? item?.order ?? item?.sequence ?? 999),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }) || a.code.localeCompare(b.code, "pt-BR", { sensitivity: "base" }));
  }

  function ntgCacheKey(scope: string, ...parts: string[]) {
    return `hdud_ntg_v2:${DEFAULT_LOCALE}:${scope}:${parts.map((part) => String(part || "").trim().toUpperCase()).join(":")}`;
  }

  function readNtgCache(key: string): TaxonomyItem[] | null {
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.savedAt || Date.now() - Number(parsed.savedAt) > 10 * 60 * 1000) {
        sessionStorage.removeItem(key);
        return null;
      }
      return Array.isArray(parsed.items) ? parsed.items : null;
    } catch {
      return null;
    }
  }

  function writeNtgCache(key: string, items: TaxonomyItem[]) {
    try {
      sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), items }));
    } catch {}
  }

  const loadNtgLifePeriods = useCallback(async (force = false) => {
    if (!token) return [] as TaxonomyItem[];
    const key = ntgCacheKey("life-periods");
    const cached = force ? null : readNtgCache(key);
    setNarrativeTaxonomyLoading(true);
    setNtgTaxonomyError(null);
    try {
      const items = cached ?? normalizeNtgItems(await apiGet(`/taxonomy/life-periods?locale=${encodeURIComponent(DEFAULT_LOCALE)}`));
      if (!cached) writeNtgCache(key, items);
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), life_periods: items }));
      return items;
    } catch (e: any) {
      setNtgTaxonomyError(e?.message || "Não foi possível carregar os períodos da vida.");
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), life_periods: [] }));
      return [] as TaxonomyItem[];
    } finally {
      setNarrativeTaxonomyLoading(false);
    }
  }, [token]);

  const loadNtgContexts = useCallback(async (lifePeriodCode: string, force = false) => {
    const life = String(lifePeriodCode || "").trim();
    if (!token || !life) {
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), editorial_contexts: [], narrative_roles: [] }));
      return [] as TaxonomyItem[];
    }
    const key = ntgCacheKey("contexts", life);
    const cached = force ? null : readNtgCache(key);
    setNtgContextsLoading(true);
    setNtgTaxonomyError(null);
    try {
      const query = new URLSearchParams({ locale: DEFAULT_LOCALE, life_period_code: life });
      const items = cached ?? normalizeNtgItems(await apiGet(`/taxonomy/contexts?${query.toString()}`));
      if (!cached) writeNtgCache(key, items);
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), editorial_contexts: items, narrative_roles: [] }));
      return items;
    } catch (e: any) {
      setNtgTaxonomyError(e?.message || "Não foi possível carregar os contextos compatíveis.");
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), editorial_contexts: [], narrative_roles: [] }));
      return [] as TaxonomyItem[];
    } finally {
      setNtgContextsLoading(false);
    }
  }, [token]);

  const loadNtgRoles = useCallback(async (lifePeriodCode: string, contextCode: string, force = false) => {
    const life = String(lifePeriodCode || "").trim();
    const context = String(contextCode || "").trim();
    if (!token || !life || !context) {
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), narrative_roles: [] }));
      return [] as TaxonomyItem[];
    }
    const key = ntgCacheKey("roles", life, context);
    const cached = force ? null : readNtgCache(key);
    setNtgRolesLoading(true);
    setNtgTaxonomyError(null);
    try {
      const query = new URLSearchParams({ locale: DEFAULT_LOCALE, life_period_code: life, context_code: context });
      const items = cached ?? normalizeNtgItems(await apiGet(`/taxonomy/roles?${query.toString()}`));
      if (!cached) writeNtgCache(key, items);
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), narrative_roles: items }));
      return items;
    } catch (e: any) {
      setNtgTaxonomyError(e?.message || "Não foi possível carregar os papéis narrativos compatíveis.");
      setNarrativeTaxonomy((prev) => ({ ...(prev || {}), narrative_roles: [] }));
      return [] as TaxonomyItem[];
    } finally {
      setNtgRolesLoading(false);
    }
  }, [token]);

  const validateNtgPath = useCallback(async (lifePeriodCode: string, contextCode: string, roleCode: string) => {
    const life = String(lifePeriodCode || "").trim();
    const context = String(contextCode || "").trim();
    const role = String(roleCode || "").trim();
    if (!life || !context || !role) {
      setNtgPathStatus("idle");
      return true;
    }
    setNtgPathLoading(true);
    try {
      const query = new URLSearchParams({ locale: DEFAULT_LOCALE, life_period_code: life, context_code: context, narrative_role_code: role });
      const payload = await apiGet(`/taxonomy/path?${query.toString()}`);
      const result = payload?.data ?? payload?.path ?? payload;
      const explicit =
        result?.valid ??
        result?.is_valid ??
        result?.found ??
        result?.compatible ??
        payload?.valid ??
        payload?.is_valid ??
        payload?.found ??
        payload?.compatible;
      const valid = explicit === undefined
        ? payload?.ok === true && result != null
        : Boolean(explicit);
      setNtgPathStatus(valid ? "valid" : "invalid");
      return valid;
    } catch (e: any) {
      setNtgPathStatus("invalid");
      setNtgTaxonomyError(e?.message || "Não foi possível validar este caminho narrativo.");
      return false;
    } finally {
      setNtgPathLoading(false);
    }
  }, [token]);

  const loadNarrativeTaxonomy = loadNtgLifePeriods;

  const loadNarrativeIntelligence = useCallback(async () => {
    if (!memoryIdNum) return;
    if (!token) {
      setNarrativeIntelligenceError("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    setNarrativeIntelligenceLoading(true);
    setNarrativeIntelligenceError(null);

    try {
      const payload = await apiGet(`/memories/${memoryIdNum}/editorial`);
      setNarrativeIntelligence(payload?.editorial ?? payload ?? null);
    } catch (e: any) {
      if (e?.status === 401) {
        setNarrativeIntelligenceError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setNarrativeIntelligenceError(e?.message ?? "Erro ao carregar a Curadoria Editorial.");
      }
    } finally {
      setNarrativeIntelligenceLoading(false);
    }
  }, [hardLogout, memoryIdNum, token]);

  async function saveAuthorMetadata(memoryId: number) {
    const body = {
      life_period_code: draftLifePeriodCode || null,
      change_reason: "Período da vida informado pelo autor",
    };

    const payload = await apiPut(`/memories/${memoryId}/editorial`, body);
    setNarrativeIntelligence(payload?.editorial ?? payload ?? {
      ...narrativeIntelligence,
      ...body,
    });
  }

  function openUploadLimitModal(payload: any) {
    const rawLimit =
      payload?.limit_or_quota_value ??
      payload?.limit_value ??
      payload?.quota_value ??
      payload?.feature?.limit_or_quota_value ??
      payload?.result?.limit_or_quota_value ??
      null;
    const parsedLimit = Number(rawLimit);
    setUploadLimitBytes(Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : null);
    setSuccessEdit(null);
    setErrorEdit(null);
    setUploadLimitModalOpen(true);
  }

  function isUploadLimitPayload(payload: any, status?: number) {
    const featureCode = String(payload?.feature_code ?? payload?.feature?.code ?? "").toUpperCase();
    const reasonCode = String(payload?.reason_code ?? payload?.code ?? "").toUpperCase();
    return (
      featureCode === "UPLOAD_MAX_BYTES" ||
      reasonCode === "PLAN_LIMIT_EXCEEDED" ||
      status === 413
    );
  }

  async function uploadMemoryPhoto(memoryId: number, file: File) {
    if (!token) {
      const err: any = new Error("Sessão expirada. Faça login novamente.");
      err.status = 401;
      throw err;
    }

    const fd = new FormData();
    fd.append("file", file);

    const res = await fetch(`${API_BASE}/memory/${memoryId}/photo`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: fd,
    });

    const payload = await readJsonOrText(res);
    if (!res.ok) {
      if (isUploadLimitPayload(payload, res.status)) {
        openUploadLimitModal(payload);
        const err: any = new Error(messageFromErrorPayload(payload) || "O arquivo excede o limite de upload do seu plano.");
        err.status = res.status;
        err.payload = payload;
        err.uploadLimitHandled = true;
        throw err;
      }
      throw new Error(messageFromErrorPayload(payload) || `HTTP ${res.status}`);
    }

    return payload;
  }

  async function uploadMemoryAudio(memoryId: number, file: File, durationSeconds?: number | null) {
    if (!token) {
      const err: any = new Error("Sessão expirada. Faça login novamente.");
      err.status = 401;
      throw err;
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("is_primary", "true");

    if (durationSeconds != null && Number.isFinite(durationSeconds) && durationSeconds > 0) {
      fd.append("duration_seconds", String(Math.trunc(durationSeconds)));
    }

    const res = await fetch(`${API_BASE}/memory/${memoryId}/audio`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: fd,
    });

    const payload = await readJsonOrText(res);

    if (!res.ok) {
      const quotaHandled = await handleQuotaIfAny(payload, {
        onQuotaExceeded: (type, detail) => {
          showQuotaBlock(type, detail);
        },
      });

      if (quotaHandled) {
        const err: any = new Error(quotaPayloadToUserMessage(payload));
        err.status = res.status;
        err.payload = payload;
        err.quotaHandled = true;
        throw err;
      }

      throw new Error(messageFromErrorPayload(payload) || `HTTP ${res.status}`);
    }

    return payload;
  }

  async function startRecording() {
    try {
      setErrorAudio(null);
      setSuccessAudio(null);

      if (recordedUrl.startsWith("blob:")) {
        URL.revokeObjectURL(recordedUrl);
      }

      try {
        const prevRecorder = mediaRecorderRef.current;
        if (prevRecorder && prevRecorder.state === "recording") {
          prevRecorder.stop();
        }
      } catch {}

      mediaRecorderRef.current = null;
      stopRecordingStream();

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      recordingStreamRef.current = stream;
      recordingChunksRef.current = [];

      const mimeCandidates = [
        "audio/mp4",
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/ogg",
      ];

      const selectedMime =
        mimeCandidates.find((m) => {
          try {
            return typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m);
          } catch {
            return false;
          }
        }) || "audio/webm";

      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);

      recordingMimeTypeRef.current = recorder.mimeType || selectedMime || "audio/webm";
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        const chunk = event.data;
        if (chunk && chunk.size > 0) {
          recordingChunksRef.current.push(chunk);
        }
      };

      recorder.onerror = () => {
        setErrorAudio("Erro durante a gravação do áudio.");
        mediaRecorderRef.current = null;
        stopRecordingStream();
        setIsRecording(false);
      };

      recorder.onstop = () => {
        try {
          const chunks = recordingChunksRef.current.filter((chunk) => chunk && chunk.size > 0);

          if (!chunks.length) {
            setRecordedBlob(null);
            setAudioUploadFile(null);
            setErrorAudio("Gravação vazia. Tente novamente.");
            return;
          }

          const finalMime =
            chunks.find((chunk) => chunk.type)?.type ||
            recorder.mimeType ||
            recordingMimeTypeRef.current ||
            "audio/webm";

          const blob = new Blob(chunks, { type: finalMime });

          if (!blob.size) {
            setRecordedBlob(null);
            setAudioUploadFile(null);
            setErrorAudio("Gravação vazia. Tente novamente.");
            return;
          }

          const extension = finalMime.includes("ogg")
            ? "ogg"
            : finalMime.includes("mp4")
              ? "mp4"
              : "webm";

          const file = new File([blob], `recording.${extension}`, {
            type: finalMime,
            lastModified: Date.now(),
          });

          const url = URL.createObjectURL(blob);
          setRecordedBlob(blob);
          setRecordedUrl(url);
          setAudioUploadFile(file);

          void resolveAudioDurationSeconds(file, null).then((seconds) => {
            setAudioDurationInput(
              seconds != null && Number.isFinite(seconds) && seconds > 0 ? String(seconds) : ""
            );
          });

          setSuccessAudio(`Áudio gravado com sucesso. Agora é só enviar. (${fmtBytes(blob.size)})`);
        } finally {
          recordingChunksRef.current = [];
          mediaRecorderRef.current = null;
          stopRecordingStream();
          setIsRecording(false);
        }
      };

      setRecordedBlob(null);
      setRecordedUrl("");
      setAudioUploadFile(null);
      setAudioDurationInput("");

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error(err);
      setErrorAudio("Erro ao acessar microfone.");
      mediaRecorderRef.current = null;
      stopRecordingStream();
      setIsRecording(false);
    }
  }

  function stopRecording() {
    const recorder = mediaRecorderRef.current;

    if (!recorder) {
      stopRecordingStream();
      setIsRecording(false);
      return;
    }

    try {
      if (recorder.state === "recording") {
        try {
          recorder.requestData();
        } catch {}

        recorder.stop();
      } else {
        mediaRecorderRef.current = null;
        stopRecordingStream();
        setIsRecording(false);
      }
    } catch (err) {
      console.error(err);
      setErrorAudio("Não foi possível finalizar a gravação.");
      mediaRecorderRef.current = null;
      stopRecordingStream();
      setIsRecording(false);
    }
  }

  const loadDetail = useCallback(async () => {
    if (!memoryIdNum) return;

    if (!token) {
      setErrorDetail("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    try {
      detailAbortRef.current?.abort();
    } catch {}
    const ctrl = new AbortController();
    detailAbortRef.current = ctrl;

    setLoadingDetail(true);
    setErrorDetail(null);

    try {
      const payload = await apiGet(`/memory/${memoryIdNum}`, ctrl.signal);
      const m = unwrapMemory(payload);

      setMemory({
        id: m?.memory_id,
        authorId: m?.author_id,
        chapterId: m?.chapter_id ?? null,
        phaseId: m?.phase_id ?? null,
        lifePhase: m?.life_phase ?? null,
        phaseName: m?.phase_name ?? null,
        title: m?.title ?? null,
        content: m?.content ?? "",
        createdAt: m?.created_at,
        versionNumber: m?.version_number,
        isDeleted: m?.is_deleted,
        photoUrl: m?.photo_url ?? null,
        originType: m?.origin_type ?? null,
        publicationStatus: m?.publication_status ?? null,
        publishedAt: m?.published_at ?? null,
        publishedVersionNumber: m?.published_version_number ?? null,
        meta: m?.meta,
        raw: m,
      });
    } catch (e: any) {
      if (isAbortError(e)) return;
      if (e?.status === 401) {
        setErrorDetail("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorDetail(e?.message ?? "Erro ao carregar memória.");
      }
    } finally {
      setLoadingDetail(false);
    }
  }, [hardLogout, memoryIdNum, token]);

  const loadMemoryProvenance = useCallback(async () => {
    if (!memoryIdNum || !token) return;
    try {
      const payload = await apiGet(`/memory/${memoryIdNum}/provenance`);
      setMemoryProvenance(payload || null);
    } catch (e: any) {
      if (e?.status === 401) hardLogout();
      setMemoryProvenance(null);
    }
  }, [hardLogout, memoryIdNum, token]);

  const loadPublication = useCallback(async () => {
    if (!memoryIdNum) return;

    if (!token) {
      setPublicationError("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    try {
      publicationAbortRef.current?.abort();
    } catch {}
    const ctrl = new AbortController();
    publicationAbortRef.current = ctrl;

    setLoadingPublication(true);
    setPublicationError(null);

    try {
      const payload = await apiGet(`/memory/${memoryIdNum}/publication`, ctrl.signal);
      setPublication({
        memory_id: Number(payload?.memory_id ?? memoryIdNum),
        status: payload?.status ?? "DRAFT",
        persisted_status: payload?.persisted_status ?? payload?.status ?? "DRAFT",
        is_publishable: !!payload?.is_publishable,
        pending_requirements: Array.isArray(payload?.pending_requirements)
          ? payload.pending_requirements
          : [],
        published_at: payload?.published_at ?? null,
        published_version_number: payload?.published_version_number ?? null,
      });
    } catch (e: any) {
      if (isAbortError(e)) return;
      if (e?.status === 401) {
        setPublicationError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else if (e?.status === 403) {
        setPublicationError(null);
      } else {
        setPublicationError(e?.message ?? "Erro ao carregar status editorial.");
      }
      setPublication(null);
    } finally {
      setLoadingPublication(false);
    }
  }, [hardLogout, memoryIdNum, token]);

  const loadVersions = useCallback(async () => {
    if (!memoryIdNum) return;

    if (!token) {
      setErrorVersions("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    try {
      versionsAbortRef.current?.abort();
    } catch {}
    const ctrl = new AbortController();
    versionsAbortRef.current = ctrl;

    setLoadingVersions(true);
    setErrorVersions(null);

    try {
      const payload = await apiGet(`/memory/${memoryIdNum}/versions`, ctrl.signal);
      const list = unwrapVersions(payload) as MemoryVersion[];
      const safeList = Array.isArray(list) ? list : [];

      setVersions(safeList);

      const nums = safeList.map((x) => x.version_number).filter((x) => Number.isFinite(x));
      const uniqSorted = Array.from(new Set(nums)).sort((a, b) => a - b);

      setDiffVA((prev) => {
        if (prev != null) return prev;
        if (uniqSorted.length >= 2) return uniqSorted[uniqSorted.length - 2];
        if (uniqSorted.length === 1) return uniqSorted[0];
        return null;
      });

      setDiffVB((prev) => {
        if (prev != null) return prev;
        if (uniqSorted.length >= 2) return uniqSorted[uniqSorted.length - 1];
        if (uniqSorted.length === 1) return uniqSorted[0];
        return null;
      });
    } catch (e: any) {
      if (isAbortError(e)) return;
      if (e?.status === 401) {
        setErrorVersions("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else if (e?.status === 403) {
        setErrorVersions(null);
      } else {
        setErrorVersions(e?.message ?? "Erro ao carregar versões.");
      }
      setVersions([]);
      setShowVersions(false);
      setShowDiff(false);
    } finally {
      setLoadingVersions(false);
    }
  }, [hardLogout, memoryIdNum, token]);

  const loadAudio = useCallback(
    async (options?: {
      silent?: boolean;
      preserveSelectionId?: number | null;
    }) => {
      if (!memoryIdNum) return [] as MemoryAudioItem[];

      if (!token) {
        setErrorAudio("Sessão expirada. Faça login novamente.");
        hardLogout();
        return [] as MemoryAudioItem[];
      }

      const silent = !!options?.silent;
      const preserveSelectionId =
        options?.preserveSelectionId !== undefined
          ? options.preserveSelectionId
          : selectedAudioIdRef.current;

      if (!silent) {
        try {
          audioAbortRef.current?.abort();
        } catch {}
      }

      const ctrl = new AbortController();

      if (!silent) {
        audioAbortRef.current = ctrl;
        setLoadingAudio(true);
        setErrorAudio(null);
      }

      try {
        const payload = await apiGet(`/memory/${memoryIdNum}/audio`, ctrl.signal);
        const list = unwrapAudioItems(payload)
          .filter(Boolean)
          .map((x) => ({
            ...x,
            audio_url: x.audio_url || x.storage_path || null,
          })) as MemoryAudioItem[];

        setAudioItems(list);

        const preferred = list.find((x) => !!x.is_primary_for_memory) || list[0] || null;
        const targetId =
          preserveSelectionId != null && list.some((x) => x.media_id === preserveSelectionId)
            ? preserveSelectionId
            : preferred?.media_id ?? null;

        selectedAudioIdRef.current = targetId;
        setSelectedAudioId((prev) => (prev === targetId ? prev : targetId));

        const selected = list.find((x) => x.media_id === targetId) || preferred || null;
        const nextRaw = selected?.transcription_raw ?? "";
        const nextValidated = selected?.transcription_validated ?? selected?.transcription_raw ?? "";
        const nextRefined =
          selected?.transcription_refined ??
          selected?.transcription_validated ??
          selected?.transcription_raw ??
          "";

        setTranscriptionRawDraft((prev) => (prev === nextRaw ? prev : nextRaw));
        setTranscriptionValidatedDraft((prev) =>
          prev === nextValidated ? prev : nextValidated
        );
        setTranscriptionRefinedDraft((prev) => (prev === nextRefined ? prev : nextRefined));

        return list;
      } catch (e: any) {
        if (isAbortError(e)) return [] as MemoryAudioItem[];
        if (e?.status === 401) {
          setErrorAudio("Sessão expirada. Faça login novamente.");
          hardLogout();
        } else if (e?.status === 403) {
          if (!silent) setErrorAudio(null);
        } else if (!silent) {
          setErrorAudio(e?.message ?? "Erro ao carregar áudios da memória.");
        }
        if (!silent) {
          setAudioItems([]);
        }
        return [] as MemoryAudioItem[];
      } finally {
        if (!silent) {
          setLoadingAudio(false);
        }
      }
    },
    [hardLogout, memoryIdNum, token]
  );

  async function waitForTranscription(mediaId: number, attempts = 240, delayMs = 2500) {
    const pollRunId = transcriptionPollRunRef.current + 1;
    transcriptionPollRunRef.current = pollRunId;

    for (let i = 0; i < attempts; i++) {
      if (transcriptionPollRunRef.current !== pollRunId) {
        return false;
      }

      await new Promise((resolve) => setTimeout(resolve, delayMs));

      if (transcriptionPollRunRef.current !== pollRunId) {
        return false;
      }

      const list = await loadAudio({
        silent: true,
        preserveSelectionId: mediaId,
      });
      const item = list?.find((x) => Number(x.media_id) === Number(mediaId)) || null;

      if (!item) continue;

      selectedAudioIdRef.current = item.media_id;
      setSelectedAudioId((prev) => (prev === item.media_id ? prev : item.media_id));

      const nextRaw = item.transcription_raw ?? "";
      // Cada etapa editorial é independente. Uma nova transcrição não deve
      // reaproveitar visualmente o bruto anterior como se já estivesse validado/refinado.
      const nextValidated = item.transcription_validated ?? "";
      const nextRefined = item.transcription_refined ?? "";

      setTranscriptionRawDraft((prev) => (prev === nextRaw ? prev : nextRaw));
      setTranscriptionValidatedDraft((prev) =>
        prev === nextValidated ? prev : nextValidated
      );
      setTranscriptionRefinedDraft((prev) => (prev === nextRefined ? prev : nextRefined));

      const status = normalizeAudioStatus(item.transcription_status);

      if (
        status === "transcribed" ||
        status === "validated" ||
        status === "refined" ||
        status === "approved" ||
        status === "done"
      ) {
        setSuccessAudio("Áudio transcrito com sucesso.");
        return true;
      }

      if (status === "failed") {
        throw new Error("A transcrição falhou no processamento.");
      }
    }

    setSuccessAudio("A transcrição continua em processamento. Você pode permanecer nesta tela; o status será atualizado automaticamente.");
    return false;
  }

  function startEdit() {
    if (!memory) return;
    setSuccessEdit(null);
    setErrorEdit(null);
    setDraftTitle((memory.title ?? "") as string);
    setDraftContent(memory.content ?? "");
    const lifePeriodCode = String(narrativeIntelligence?.life_period_code || narrativeIntelligence?.life_period || "");
    const contextCode = String(narrativeIntelligence?.context_code || narrativeIntelligence?.editorial_context || "");
    const narrativeRoleCode = String(narrativeIntelligence?.narrative_role_code || narrativeIntelligence?.narrative_role || "");
    setDraftLifePeriodCode(lifePeriodCode);
    setDraftContextCode(contextCode);
    setDraftNarrativeRoleCode(narrativeRoleCode);
    setNtgPathStatus(narrativeRoleCode ? "valid" : "idle");
    void (async () => {
      await loadNtgLifePeriods();
      if (lifePeriodCode) await loadNtgContexts(lifePeriodCode);
      if (lifePeriodCode && contextCode) await loadNtgRoles(lifePeriodCode, contextCode);
    })();
    setEditPhotoFile(null);

    if (editPhotoPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(editPhotoPreviewUrl);
    }
    setEditPhotoPreviewUrl("");

    setEditing(true);
  }

  function cancelEdit() {
    setErrorEdit(null);
    setSuccessEdit(null);
    setEditing(false);
    setDraftTitle("");
    setDraftContent("");
    setDraftLifePeriodCode("");
    setDraftContextCode("");
    setDraftNarrativeRoleCode("");
    setEditPhotoFile(null);

    if (editPhotoPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(editPhotoPreviewUrl);
    }
    setEditPhotoPreviewUrl("");
  }

  const currentVersion =
    (memory?.raw?.meta?.current_version ?? memory?.raw?.meta?.currentVersion ?? memory?.versionNumber ?? 1) as number;

  const canEdit = !!(memory?.raw?.meta?.can_edit ?? memory?.raw?.meta?.canEdit ?? false);
  const isSocialReadOnly = !!memory && !canEdit;

  const selectedAudio = useMemo(() => {
    if (selectedAudioId == null) return audioItems[0] || null;
    return audioItems.find((x) => x.media_id === selectedAudioId) || audioItems[0] || null;
  }, [audioItems, selectedAudioId]);

  useEffect(() => {
    const selectedStatus = normalizeAudioStatus(selectedAudio?.transcription_status);
    const active = transcribingAudio || selectedStatus === "processing";

    if (!active) {
      transcriptionStartedAtRef.current = null;
      setTranscriptionElapsedSeconds(0);
      return;
    }

    if (transcriptionStartedAtRef.current == null) {
      transcriptionStartedAtRef.current = Date.now();
      setTranscriptionElapsedSeconds(0);
    }

    const tick = () => {
      const startedAt = transcriptionStartedAtRef.current ?? Date.now();
      setTranscriptionElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [transcribingAudio, selectedAudio?.media_id, selectedAudio?.transcription_status]);

  const selectedAudioAbsoluteUrl = useMemo(() => {
    const raw = selectedAudio?.audio_url || selectedAudio?.storage_path || null;
    const abs = toAbsoluteAssetUrl(raw);
    if (!abs) return "";
    const seed = selectedAudio?.updated_at || selectedAudio?.created_at || String(selectedAudio?.media_id || "");
    return `${abs}${abs.includes("?") ? "&" : "?"}v=${encodeURIComponent(seed)}`;
  }, [selectedAudio]);

  const selectedAudioStatus = normalizeAudioStatus(selectedAudio?.transcription_status);
  const hasRawTranscription = !!transcriptionRawDraft.trim();
  const hasPersistedValidation =
    !!String(selectedAudio?.transcription_validated || "").trim() ||
    selectedAudioStatus === "validated" ||
    selectedAudioStatus === "refined" ||
    selectedAudioStatus === "approved";
  const hasPersistedRefinement =
    !!String(selectedAudio?.transcription_refined || "").trim() ||
    selectedAudioStatus === "refined" ||
    selectedAudioStatus === "approved";

  // Mantém o frontend sincronizado imediatamente com a resposta autoritativa
  // de cada etapa do pipeline de voz. O GET subsequente passa a ser apenas
  // reconciliação defensiva, nunca requisito para a UI refletir a mudança.
  const syncAudioMediaState = useCallback((media?: MemoryAudioItem | null) => {
    if (!media?.media_id) return;

    setAudioItems((prev) => {
      const index = prev.findIndex((item) => Number(item.media_id) === Number(media.media_id));
      if (index < 0) return [media, ...prev];

      const next = [...prev];
      next[index] = { ...next[index], ...media };
      return next;
    });

    selectedAudioIdRef.current = Number(media.media_id);
    setSelectedAudioId(Number(media.media_id));

    setTranscriptionRawDraft(String(media.transcription_raw ?? ""));
    setTranscriptionValidatedDraft(String(media.transcription_validated ?? ""));
    setTranscriptionRefinedDraft(String(media.transcription_refined ?? ""));
  }, []);

  const effectivePublication = useMemo<MemoryPublication>(() => {
    if (publication) return publication;

    const persistedStatus = normalizePublicationStatus(
      memory?.publicationStatus ??
        memory?.raw?.publication_status ??
        null
    );

    const title = String(memory?.title ?? memory?.raw?.title ?? "").trim();
    const content = String(memory?.content ?? memory?.raw?.content ?? "").trim();
    const versionNumber = Number(
      memory?.versionNumber ??
        memory?.raw?.version_number ??
        memory?.meta?.current_version ??
        0
    );

    const pending: string[] = [];
    if (!title) pending.push("MISSING_TITLE");
    if (!content) pending.push("MISSING_CONTENT");
    if (!Number.isInteger(versionNumber) || versionNumber <= 0) pending.push("INVALID_VERSION");

    return {
      memory_id: Number(memory?.id ?? memoryIdNum ?? 0),
      status: persistedStatus,
      persisted_status: persistedStatus,
      is_publishable: pending.length === 0,
      pending_requirements: pending,
      published_at: persistedStatus === "PUBLISHED"
        ? memory?.publishedAt ?? memory?.raw?.published_at ?? null
        : null,
      published_version_number: persistedStatus === "PUBLISHED"
        ? memory?.publishedVersionNumber ?? memory?.raw?.published_version_number ?? null
        : null,
    };
  }, [memory, memoryIdNum, publication]);

  const publicationStatus = normalizePublicationStatus(
    effectivePublication?.status ?? effectivePublication?.persisted_status ?? null
  );
  const isPublished = publicationStatus === "PUBLISHED";
  const isDraft = !isPublished;
  const pendingRequirements = Array.isArray(effectivePublication?.pending_requirements)
    ? effectivePublication.pending_requirements
    : [];
  const canPublishMemory =
    canEdit &&
    !editing &&
    !publishingMemory &&
    !unpublishingMemory &&
    isDraft &&
    !!effectivePublication?.is_publishable &&
    currentVersion > 0;
  const canUnpublishMemory =
    canEdit &&
    !editing &&
    !publishingMemory &&
    !unpublishingMemory &&
    isPublished;

  async function handlePublishMemory() {
    if (!memoryIdNum) return;
    if (!canEdit) return;

    setErrorEdit(null);
    setSuccessEdit(null);
    setPublicationError(null);
    setPublishingMemory(true);

    try {
      await apiPost(`/memory/${memoryIdNum}/publish`, {
        expected_version_number: Number(currentVersion),
      });

      await Promise.all([
        loadDetail(),
        loadVersions(),
        loadAudio({ silent: false }),
        loadPublication(),
      ]);

      emitFeedRefreshSignal();
      setSuccessEdit("Esta memória agora faz parte da sua história publicada.");
    } catch (e: any) {
      if (e?.status === 401) {
        setErrorEdit("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorEdit(e?.message ?? "Erro ao publicar memória.");
      }
    } finally {
      setPublishingMemory(false);
    }
  }

  async function handleUnpublishMemory() {
    if (!memoryIdNum) return;
    if (!canEdit) return;

    const ok = window.confirm(
      "Despublicar esta memória?\n\nEla deixará de aparecer no Dashboard e no feed."
    );
    if (!ok) return;

    setErrorEdit(null);
    setSuccessEdit(null);
    setPublicationError(null);
    setUnpublishingMemory(true);

    try {
      await apiPost(`/memory/${memoryIdNum}/unpublish`);

      await Promise.all([
        loadDetail(),
        loadVersions(),
        loadAudio({ silent: false }),
        loadPublication(),
      ]);

      emitFeedRefreshSignal();
      setSuccessEdit("Memória recolhida para rascunho. Ela continua preservada e editável.");
    } catch (e: any) {
      if (e?.status === 401) {
        setErrorEdit("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorEdit(e?.message ?? "Erro ao despublicar memória.");
      }
    } finally {
      setUnpublishingMemory(false);
    }
  }

  async function saveEdit() {
    if (!memoryIdNum) return;

    setSuccessEdit(null);
    setErrorEdit(null);

    if (!token) {
      setErrorEdit("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    const contentTrim = (draftContent ?? "").trim();
    if (!contentTrim) {
      setErrorEdit("Conteúdo é obrigatório.");
      return;
    }

    const titleTrim = (draftTitle ?? "").trim();

    const payload: any = {
      content: contentTrim,
      title: titleTrim ? titleTrim : null,
    };

    try {
      putAbortRef.current?.abort();
    } catch {}
    const ctrl = new AbortController();
    putAbortRef.current = ctrl;

    setSavingEdit(true);
    try {
      await apiPut(`/memory/${memoryIdNum}`, payload, ctrl.signal);
      await saveAuthorMetadata(memoryIdNum);

      if (editPhotoFile) {
        setUploadingPhoto(true);
        await uploadMemoryPhoto(memoryIdNum, editPhotoFile);
      }

      await loadDetail();
      await loadVersions();
      await loadMemoryProvenance();
      await loadPublication();

      setEditing(false);
      setEditPhotoFile(null);

      if (editPhotoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(editPhotoPreviewUrl);
      }
      setEditPhotoPreviewUrl("");

      setSuccessEdit(
        editPhotoFile
          ? "Alterações salvas e foto da memória atualizada."
          : "Alterações salvas — nova versão registrada."
      );
    } catch (e: any) {
      if (isAbortError(e)) return;
      if (e?.uploadLimitHandled) {
        // O modal comercial já comunica o bloqueio; não duplicar com alerta tímido na página.
      } else if (e?.status === 401) {
        setErrorEdit("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorEdit(e?.message ?? "Erro ao salvar alterações.");
      }
    } finally {
      setSavingEdit(false);
      setUploadingPhoto(false);
    }
  }

  async function generateEditorialSuggestion() {
    if (!memoryIdNum) return;
    if (!canEdit) return;

    const sourceTitle = String(memory?.title ?? "").trim();
    const sourceContent = String(memory?.content ?? "").trim();

    if (!sourceContent) {
      setEditorialError("A memória precisa ter conteúdo para gerar sugestão editorial.");
      return;
    }

    setEditorialLoading(true);
    setEditorialError(null);
    setSuccessEdit(null);
    setErrorEdit(null);
    setShowEditorialDiff(true);

    try {
      const payload = await apiPost(`/memory/${memoryIdNum}/editorial-suggestion`, {
        title: sourceTitle || null,
        content: sourceContent,
      });

      const suggestionTitle = String(payload?.suggestion?.title ?? sourceTitle ?? "");
      const suggestionContent = String(payload?.suggestion?.content ?? sourceContent ?? "");

      setEditorialSuggestion(payload || null);
      setEditorialDraftTitle(suggestionTitle);
      setEditorialDraftContent(suggestionContent);
      setSuccessEdit("A sala editorial preparou uma sugestão. Revise com calma antes de aplicar.");
    } catch (e: any) {
      if (e?.status === 401) {
        setEditorialError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setEditorialError(e?.message ?? "Erro ao gerar sugestão editorial.");
      }
    } finally {
      setEditorialLoading(false);
    }
  }

  async function applyEditorialSuggestion() {
    if (!memoryIdNum) return;
    if (!canEdit) return;
    if (!editorialSuggestion) return;

    const content = editorialDraftContent.trim();
    if (!content) {
      setEditorialError("A sugestão editorial precisa ter conteúdo antes de aplicar.");
      return;
    }

    const ok = window.confirm(
      "Aplicar esta sugestão editorial?\n\nIsso criará uma NOVA versão da memória."
    );
    if (!ok) return;

    setEditorialApplying(true);
    setEditorialError(null);
    setSuccessEdit(null);
    setErrorEdit(null);

    try {
      const proposalId = Number(editorialSuggestion?.proposal_id);
      if (!Number.isFinite(proposalId) || proposalId <= 0) {
        throw new Error("Proposta editorial sem identificador de proveniência.");
      }

      await apiPost(`/memory/${memoryIdNum}/editorial-apply`, {
        proposal_id: proposalId,
        title: editorialDraftTitle.trim() || null,
        content,
      });

      await loadDetail();
      await loadVersions();
      await loadMemoryProvenance();
      await loadPublication();

      setEditorialSuggestion(null);
      setEditorialDraftTitle("");
      setEditorialDraftContent("");
      setShowEditorialDiff(false);
      setShowEditorialDetails(false);
      setSuccessEdit("Curadoria aplicada — uma nova versão da memória foi preservada.");
    } catch (e: any) {
      if (e?.status === 401) {
        setEditorialError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setEditorialError(e?.message ?? "Erro ao aplicar sugestão editorial.");
      }
    } finally {
      setEditorialApplying(false);
    }
  }

  async function refuseEditorialSuggestion() {
    if (!memoryIdNum || !editorialSuggestion) return;

    const proposalId = Number(editorialSuggestion?.proposal_id);
    if (!Number.isFinite(proposalId) || proposalId <= 0) {
      setEditorialError("Proposta editorial sem identificador de proveniência.");
      return;
    }

    setEditorialApplying(true);
    setEditorialError(null);
    setSuccessEdit(null);

    try {
      await apiPost(`/memory/${memoryIdNum}/editorial-reject`, {
        proposal_id: proposalId,
      });

      setEditorialSuggestion(null);
      setEditorialDraftTitle("");
      setEditorialDraftContent("");
      setShowEditorialDiff(false);
      setShowEditorialDetails(false);
      setSuccessEdit("Sugestão editorial recusada. O original foi mantido e a decisão ficou registrada.");
    } catch (e: any) {
      if (e?.status === 401) {
        setEditorialError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setEditorialError(e?.message ?? "Erro ao rejeitar sugestão editorial.");
      }
    } finally {
      setEditorialApplying(false);
    }
  }

  async function restoreVersion(v: MemoryVersion) {
    if (!memoryIdNum) return;
    if (!canEdit) return;

    const ok = window.confirm(
      `Restaurar a versão v${v.version_number}?\n\nIsso criará uma NOVA versão baseada nessa versão.`
    );
    if (!ok) return;

    setErrorEdit(null);
    setSuccessEdit(null);

    try {
      putAbortRef.current?.abort();
    } catch {}
    const ctrl = new AbortController();
    putAbortRef.current = ctrl;

    setSavingEdit(true);
    try {
      const payload = {
        title: ((v.title ?? "") as string).trim() || null,
        content: (v.content ?? "").trim(),
        life_phase: memory?.lifePhase ?? null,
      };

      if (!payload.content) throw new Error("Não é possível restaurar uma versão sem conteúdo.");

      await apiPut(`/memory/${memoryIdNum}`, payload, ctrl.signal);
      await loadDetail();
      await loadVersions();
      await loadMemoryProvenance();
      await loadPublication();
      setSuccessEdit(`Rollback criado: nova versão baseada na v${v.version_number}.`);
    } catch (e: any) {
      if (isAbortError(e)) return;
      if (e?.status === 401) {
        setErrorEdit("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorEdit(e?.message ?? "Erro ao restaurar versão.");
      }
    } finally {
      setSavingEdit(false);
    }
  }

  function getVersionContent(vn: number | null): string {
    if (vn == null) return "";
    const v = versions.find((x) => x.version_number === vn);
    return (v?.content ?? "") as string;
  }

  function diffLines(a = "", b = ""): DiffRow[] {
    const aL = String(a ?? "").split("\n");
    const bL = String(b ?? "").split("\n");
    const out: DiffRow[] = [];
    const max = Math.max(aL.length, bL.length);

    for (let i = 0; i < max; i++) {
      const left = aL[i] ?? "";
      const right = bL[i] ?? "";

      if (left === right) {
        if (left.trim() !== "") out.push({ t: "eq", v: left });
        continue;
      }

      if (left.trim() !== "") out.push({ t: "del", v: left });
      if (right.trim() !== "") out.push({ t: "add", v: right });
    }

    return out;
  }

  async function handleAudioUpload() {
    if (!memoryIdNum) return;
    if (!audioUploadFile) {
      setErrorAudio("Selecione um áudio antes de enviar.");
      return;
    }

    transcriptionPollRunRef.current += 1;
    setErrorAudio(null);
    setSuccessAudio(null);
    setUploadingAudio(true);

    try {
      const duration = await resolveAudioDurationSeconds(audioUploadFile, audioDurationInput);

      if (duration == null || !Number.isFinite(duration) || duration <= 0) {
        setErrorAudio("Não foi possível identificar a duração do áudio. Revise o arquivo e tente novamente.");
        return;
      }

      const payload = await uploadMemoryAudio(memoryIdNum, audioUploadFile, duration);
      const media = unwrapAudioItem(payload);

      setAudioUploadFile(null);
      setAudioDurationInput(String(duration));

      await loadAudio();

      if (media?.media_id != null) {
        const mediaId = Number(media.media_id);
        setSelectedAudioId(mediaId);
        setSuccessAudio("Áudio enviado. Estamos transcrevendo sua memória agora.");

        transcriptionStartedAtRef.current = Date.now();
        setTranscriptionElapsedSeconds(0);
        setTranscribingAudio(true);
        try {
          await apiPost(`/memory/${memoryIdNum}/audio/${mediaId}/transcribe`, {
            audio_seconds: duration,
          });
          setSuccessAudio("Transcrevendo sua memória. O status será atualizado automaticamente.");
          await waitForTranscription(mediaId);
        } finally {
          setTranscribingAudio(false);
        }
      } else {
        setSuccessAudio("Áudio enviado e vinculado à memória.");
      }
    } catch (e: any) {
      if (e?.quotaHandled || showQuotaBlockFromError(e)) {
        return;
      }

      if (e?.status === 401) {
        setErrorAudio("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorAudio(e?.message ?? "Erro ao enviar áudio.");
      }
    } finally {
      setUploadingAudio(false);
    }
  }

  async function handleTranscribeAudio() {
    if (!memoryIdNum || !selectedAudio?.media_id) return;

    transcriptionPollRunRef.current += 1;
    setErrorAudio(null);
    setSuccessAudio(null);

    // Retranscrever = iniciar uma NOVA tentativa de transcrição.
    // A memória já aplicada/versionada permanece intacta, assim como o histórico
    // de revisões no backend, mas o wizard atual deve nascer limpo.
    setTranscriptionRawDraft("");
    setTranscriptionValidatedDraft("");
    setTranscriptionRefinedDraft("");

    // Limpa também o estado local da mídia imediatamente para impedir que um
    // render intermediário recoloque a tentativa anterior enquanto o novo job inicia.
    syncAudioMediaState({
      ...selectedAudio,
      transcription_status: "processing",
      transcription_raw: null,
      transcription_validated: null,
      transcription_refined: null,
      updated_at: new Date().toISOString(),
    });

    transcriptionStartedAtRef.current = Date.now();
    setTranscriptionElapsedSeconds(0);
    setTranscribingAudio(true);

    try {
      const fallbackDuration =
        Number.isFinite(Number(selectedAudio?.duration_seconds)) &&
        Number(selectedAudio?.duration_seconds) > 0
          ? Math.trunc(Number(selectedAudio.duration_seconds))
          : null;

      const typedDuration = Number(audioDurationInput);
      const audioSeconds =
        Number.isFinite(typedDuration) && typedDuration > 0
          ? Math.trunc(typedDuration)
          : fallbackDuration;

      if (audioSeconds == null || !Number.isFinite(audioSeconds) || audioSeconds <= 0) {
        setErrorAudio("Não foi possível validar a duração do áudio para transcrição.");
        return;
      }

      await apiPost(`/memory/${memoryIdNum}/audio/${selectedAudio.media_id}/transcribe`, {
        audio_seconds: audioSeconds,
      });

      setSuccessAudio("Transcrevendo sua memória. O status será atualizado automaticamente.");
      await waitForTranscription(selectedAudio.media_id);
    } catch (e: any) {
      if (e?.quotaHandled || showQuotaBlockFromError(e)) {
        return;
      }

      const msg = String(e?.message || "");
      const isRealAuthError =
        e?.status === 401 &&
        /token|sess[aã]o expirada|token ausente|token inv[aá]lido|expirado/i.test(msg);

      if (isRealAuthError) {
        setErrorAudio("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorAudio(e?.message ?? "Erro ao transcrever áudio automaticamente.");
      }
    } finally {
      setTranscribingAudio(false);
    }
  }

  async function handleValidateAudio() {
    if (!memoryIdNum || !selectedAudio?.media_id) return;

    const validated = transcriptionValidatedDraft.trim();
    if (!validated) {
      setErrorAudio("Confirme ou ajuste o texto validado pelo autor.");
      return;
    }

    setErrorAudio(null);
    setSuccessAudio(null);
    setValidatingAudio(true);

    try {
      const payload = await apiPut(`/memory/${memoryIdNum}/audio/${selectedAudio.media_id}/validate`, {
        transcription_validated: validated,
      });

      const media = unwrapAudioItem(payload);
      syncAudioMediaState(media);
      setSuccessAudio("Texto validado pelo autor.");

      await loadAudio({
        silent: true,
        preserveSelectionId: selectedAudio.media_id,
      });
    } catch (e: any) {
      if (e?.status === 401) {
        setErrorAudio("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorAudio(e?.message ?? "Erro ao validar texto.");
      }
    } finally {
      setValidatingAudio(false);
    }
  }

  async function handleRefineAudio() {
    if (!memoryIdNum || !selectedAudio?.media_id) return;

    const sourceText = (transcriptionValidatedDraft.trim() || transcriptionRawDraft.trim()).trim();
    if (!sourceText) {
      setErrorAudio("Não há texto base para refinamento.");
      return;
    }

    setErrorAudio(null);
    setSuccessAudio(null);
    setRefiningAudio(true);

    try {
      const payload = await apiPost(`/memory/${memoryIdNum}/audio/${selectedAudio.media_id}/refine`, {
        source_text: sourceText,
      });

      const media = unwrapAudioItem(payload);
      syncAudioMediaState(media);

      setSuccessAudio("Retoque editorial gerado.");
      await loadAudio({
        silent: true,
        preserveSelectionId: selectedAudio.media_id,
      });
    } catch (e: any) {
      if (e?.status === 401) {
        setErrorAudio("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorAudio(e?.message ?? "Erro ao refinar o texto.");
      }
    } finally {
      setRefiningAudio(false);
    }
  }

  async function handleApplyAudio() {
    if (!memoryIdNum || !selectedAudio?.media_id) return;

    const ok = window.confirm(
      applyMode === "append_memory_content"
        ? "Aplicar o texto narrado como complemento da memória atual?"
        : "Aplicar o texto narrado substituindo o conteúdo atual da memória?"
    );
    if (!ok) return;

    setErrorAudio(null);
    setSuccessAudio(null);
    setApplyingAudio(true);

    try {
      const payload = await apiPost(`/memory/${memoryIdNum}/audio/${selectedAudio.media_id}/apply`, {
        mode: applyMode,
      });

      const appliedMemory = unwrapMemory(payload?.memory ?? payload);
      if (appliedMemory?.memory_id != null || appliedMemory?.id != null) {
        const nextTitle = String(appliedMemory?.title ?? "");
        const nextContent = String(appliedMemory?.content ?? "");

        setMemory({
          id: appliedMemory?.memory_id ?? appliedMemory?.id,
          authorId: appliedMemory?.author_id ?? appliedMemory?.authorId,
          chapterId: appliedMemory?.chapter_id ?? appliedMemory?.chapterId ?? null,
          phaseId: appliedMemory?.phase_id ?? appliedMemory?.phaseId ?? null,
          lifePhase: appliedMemory?.life_phase ?? appliedMemory?.lifePhase ?? null,
          phaseName: appliedMemory?.phase_name ?? appliedMemory?.phaseName ?? null,
          title: appliedMemory?.title ?? null,
          content: nextContent,
          createdAt: appliedMemory?.created_at ?? appliedMemory?.createdAt,
          versionNumber: appliedMemory?.version_number ?? appliedMemory?.versionNumber,
          isDeleted: appliedMemory?.is_deleted ?? appliedMemory?.isDeleted,
          photoUrl: appliedMemory?.photo_url ?? appliedMemory?.photoUrl ?? null,
          originType: appliedMemory?.origin_type ?? appliedMemory?.originType ?? null,
          publicationStatus: appliedMemory?.publication_status ?? appliedMemory?.publicationStatus ?? null,
          publishedAt: appliedMemory?.published_at ?? appliedMemory?.publishedAt ?? null,
          publishedVersionNumber:
            appliedMemory?.published_version_number ?? appliedMemory?.publishedVersionNumber ?? null,
          meta: appliedMemory?.meta,
          raw: appliedMemory,
        });

        // Se o autor aplicou o áudio enquanto a memória estava em modo de edição,
        // o formulário ainda continha o draft anterior. Sincronizamos os drafts
        // com a resposta autoritativa e encerramos a edição imediatamente.
        setDraftTitle(nextTitle);
        setDraftContent(nextContent);
      }

      const appliedMedia = unwrapAudioItem(payload);
      syncAudioMediaState(appliedMedia);

      // "Aplicar na memória" conclui o fluxo editorial. A tela precisa sair do
      // formulário de edição sem depender de F5 para revelar a memória atualizada.
      setEditing(false);
      setErrorEdit(null);
      setSuccessEdit("Memória atualizada a partir da sua narração.");
      emitFeedRefreshSignal();

      setSuccessAudio("Memória atualizada com sucesso.");
      await Promise.all([
        loadDetail(),
        loadVersions(),
        loadAudio({
          silent: true,
          preserveSelectionId: selectedAudio.media_id,
        }),
        loadPublication(),
      ]);

      // Ao finalizar, devolve o autor ao conteúdo já consolidado para que o
      // resultado da aplicação seja percebido imediatamente.
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    } catch (e: any) {
      if (e?.status === 401) {
        setErrorAudio("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setErrorAudio(e?.message ?? "Erro ao aplicar o texto narrado.");
      }
    } finally {
      setApplyingAudio(false);
    }
  }

  const canCompare = versions.length >= 1 && diffVA != null && diffVB != null;
  const diffRows: DiffRow[] =
    showDiff && canCompare ? diffLines(getVersionContent(diffVA), getVersionContent(diffVB)) : [];


  const editorialDiffRows: DiffRow[] =
    editorialSuggestion
      ? diffLines(
          String(editorialSuggestion.original?.content ?? memory?.content ?? ""),
          editorialDraftContent
        )
      : [];

  const editorialChangeCards = useMemo(() => {
    return buildEditorialChangeCards({
      explicit: editorialSuggestion?.editorial?.editorial_changes,
      summary: editorialSuggestion?.editorial?.changes_summary,
      rows: editorialDiffRows,
    });
  }, [editorialSuggestion, editorialDiffRows]);

  const editorialStats = useMemo(() => {
    return buildEditorialStats({
      cards: editorialChangeCards,
      rows: editorialDiffRows,
    });
  }, [editorialChangeCards, editorialDiffRows]);

  const visibleEditorialDiffRows = useMemo(() => {
    return editorialDiffRows
      .filter((row) => row?.t !== "eq" && String(row.v || "").trim())
      .slice(0, 36);
  }, [editorialDiffRows]);

  const originalContentPreview = String(editorialSuggestion?.original?.content || memory?.content || "").trim();
  const refinedContentPreview = String(editorialDraftContent || "").trim();

  const memoryImageVersionSeed = useMemo(() => {
    return (
      memory?.versionNumber ??
      memory?.raw?.meta?.current_version ??
      memory?.raw?.version_number ??
      memory?.publishedAt ??
      memory?.createdAt ??
      "1"
    );
  }, [
    memory?.createdAt,
    memory?.publishedAt,
    memory?.raw?.meta?.current_version,
    memory?.raw?.version_number,
    memory?.versionNumber,
  ]);

  const memoryPhotoBaseUrl = useMemo(() => {
    const explicit = memory?.photoUrl ?? memory?.raw?.photo_url ?? null;
    const explicitAbsolute = toAbsoluteAssetUrl(explicit);

    // Mesma regra do Feed: se a memória não trouxe imagem explícita,
    // não criamos placeholder nem buscamos fallback visual.
    // A página viva fica texto puro, sem coluna, sem cinza e sem moldura vazia.
    return explicitAbsolute || "";
  }, [memory]);

  /*
    HDUD MEDIA CONTRACT v4 — Memory Go Live
    - Memória aberta usa ORIGINAL: preserva a imagem completa do autor.
    - Zoom/modal usa ORIGINAL: preserva a imagem completa para inspeção.
    - Feed/Dashboard continuam usando a variante FEED oficial de distribuição.
  */
  const memoryPhotoSrc = useMemo(() => {
    return buildMemoryImageVariantUrl(memoryPhotoBaseUrl, "original", memoryImageVersionSeed);
  }, [memoryImageVersionSeed, memoryPhotoBaseUrl]);

  const memoryPhotoOriginalSrc = useMemo(() => {
    return buildMemoryImageVariantUrl(memoryPhotoBaseUrl, "original", memoryImageVersionSeed);
  }, [memoryImageVersionSeed, memoryPhotoBaseUrl]);

  useEffect(() => {
    setMemoryImageError(false);
  }, [memoryPhotoSrc]);

  const hasStoryImage = !!memoryPhotoSrc && !memoryImageError;

  // HDUD editorial layout: imagem + texto lateral permanece como identidade principal.
  // Para memórias curtas, evitamos a coluna lateral vazia usando imagem acima + texto abaixo,
  // em coerência com Feed/Dashboard.
  const isShortMemoryStackedLayout = useMemo(() => {
    const content = String(memory?.content || "").replace(/\s+/g, " ").trim();
    return hasStoryImage && !isMobileLayout && content.length > 0 && content.length <= 390;
  }, [hasStoryImage, isMobileLayout, memory?.content]);

  const storyParagraphs = useMemo(() => {
    const raw = String(memory?.content || "").trim();
    if (!raw) return [] as string[];

    return raw
      .replace(/\r\n/g, "\n")
      .split(/\n{2,}/g)
      .map((part) => part.trim())
      .filter(Boolean);
  }, [memory?.content]);

  useEffect(() => {
    if (!selectedAudio) {
      setTranscriptionRawDraft("");
      setTranscriptionValidatedDraft("");
      setTranscriptionRefinedDraft("");
      return;
    }

    setTranscriptionRawDraft(selectedAudio.transcription_raw ?? "");
    // Não promover automaticamente a transcrição bruta para os estágios
    // "validado" e "editorial". Esses campos só exibem o que foi realmente
    // persistido em cada etapa pelo autor/pipeline editorial.
    setTranscriptionValidatedDraft(selectedAudio.transcription_validated ?? "");
    setTranscriptionRefinedDraft(selectedAudio.transcription_refined ?? "");
  }, [
    selectedAudio?.media_id,
    selectedAudio?.updated_at,
    selectedAudio?.transcription_status,
    selectedAudio?.transcription_raw,
    selectedAudio?.transcription_validated,
    selectedAudio?.transcription_refined,
  ]);

  useEffect(() => {
    transcriptionPollRunRef.current += 1;

    try {
      detailAbortRef.current?.abort();
      publicationAbortRef.current?.abort();
      versionsAbortRef.current?.abort();
      putAbortRef.current?.abort();
      audioAbortRef.current?.abort();
    } catch {}

    if (!memoryIdNum) return;

    if (!token) {
      setErrorDetail("Sessão expirada. Faça login novamente.");
      hardLogout();
      return;
    }

    void loadDetail();
    void loadPublication();
    void loadVersions();
    void loadMemoryProvenance();
    void loadAudio();
    void loadNarrativeTaxonomy();
    void loadNarrativeIntelligence();

    return () => {
      transcriptionPollRunRef.current += 1;
      try {
        detailAbortRef.current?.abort();
        publicationAbortRef.current?.abort();
        versionsAbortRef.current?.abort();
        putAbortRef.current?.abort();
        audioAbortRef.current?.abort();
      } catch {}
    };
  }, [memoryIdNum, token, hardLogout, loadDetail, loadPublication, loadVersions, loadAudio, loadNarrativeIntelligence, loadNarrativeTaxonomy]);

  const breadcrumbLabel = ((memory?.title ?? "") as string).trim()
    ? (memory!.title as string)
    : memoryIdNum != null
      ? `#${memoryIdNum}`
      : id
        ? `#${id}`
        : "#";

  const heroSummary = useMemo(() => firstMeaningfulSentence(memory?.content), [memory?.content]);

  const metaBadges = useMemo(() => {
    return [
      `v${currentVersion}`,
      canEdit ? "Editável" : null,
      memory?.isDeleted ? "Apagada" : null,
      memory?.originType ? `Origem: ${memory.originType}` : null,
      memory?.authorId != null ? `Autor ${String(memory.authorId)}` : null,
      audioItems.length > 0 ? `${audioItems.length} áudio${audioItems.length > 1 ? "s" : ""}` : null,
    ].filter(Boolean) as string[];
  }, [
    audioItems.length,
    canEdit,
    currentVersion,
    memory?.authorId,
    memory?.isDeleted,
    memory?.originType,
  ]);

  const publicationBadgeStyle: CSSProperties = useMemo(() => {
    if (isPublished) {
      return {
        ...heroBadgeBase,
        background: t.okBg,
        border: `1px solid ${t.okBorder}`,
        color: t.okText,
      };
    }
    return {
      ...heroBadgeBase,
      background: t.surface2,
      border: `1px solid ${t.border}`,
      color: t.text,
    };
  }, [heroBadgeBase, isPublished, t.border, t.okBg, t.okBorder, t.okText, t.surface2, t.text]);

  async function deleteMemoryLifecycle() {
    if (!memoryIdNum || deletingMemory) return;
    const label = memory?.title || "esta memória";
    if (!window.confirm(`Excluir “${label}”? Ela será retirada de Histórias, Capítulos, Feed e Dashboard, preservando o histórico de versões.`)) return;
    setDeletingMemory(true);
    try {
      const tokenValue = token || getTokenFromStorage();
      const response = await fetch(`/api/memories/${memoryIdNum}`, { method: "DELETE", headers: tokenValue ? { Authorization: `Bearer ${tokenValue}` } : {} });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error || payload?.detail || "Não foi possível excluir a memória.");
      nav("/memories", { replace: true });
    } catch (error: any) {
      setErrorDetail(error?.message || "Não foi possível excluir a memória.");
    } finally { setDeletingMemory(false); }
  }

  return (
    <div style={{ minHeight: "100vh", background: t.pageBg, color: t.text }}>
      <EnforcementLimitModal
        open={quotaModalOpen}
        kind={quotaModalKind()}
        detail={quotaModalDetail}
        onAcknowledge={closeQuotaModal}
        onViewPlan={() => nav("/plans")}
      />

      {uploadLimitModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Limite de upload"
          onClick={() => setUploadLimitModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1200,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            background: "rgba(20, 18, 15, 0.56)",
            backdropFilter: "blur(3px)",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(730px, calc(100vw - 48px))",
              borderRadius: 28,
              padding: "38px 52px 36px",
              background: "#fbf8f2",
              border: "1px solid rgba(164, 112, 45, 0.24)",
              boxShadow: "0 28px 90px rgba(16, 20, 31, 0.28)",
              textAlign: "center",
            }}
          >
            <div style={{
              marginBottom: 14,
              color: "#a96516",
              fontSize: 13,
              fontWeight: 800,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}>
              Limite de upload
            </div>

            <div style={{
              color: "#0d1830",
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: "clamp(34px, 4vw, 52px)",
              lineHeight: 1.02,
              fontWeight: 700,
              letterSpacing: "-0.035em",
              margin: "0 auto 20px",
              maxWidth: 640,
            }}>
              Este arquivo ultrapassa o limite do seu plano
            </div>

            <div style={{
              color: "#667085",
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 19,
              lineHeight: 1.6,
              maxWidth: 590,
              margin: "0 auto 30px",
            }}>
              {uploadLimitBytes
                ? `Seu plano permite arquivos de até ${Math.round(uploadLimitBytes / (1024 * 1024))} MB. Escolha um arquivo menor ou consulte os outros planos da HDUD.`
                : "O arquivo escolhido é maior do que o permitido pelo seu plano. Escolha um arquivo menor ou consulte os outros planos da HDUD."}
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => { setUploadLimitModalOpen(false); nav("/plans"); }}
                style={{
                  minWidth: 156,
                  height: 48,
                  padding: "0 22px",
                  borderRadius: 999,
                  border: "1px solid rgba(13, 24, 48, 0.18)",
                  background: "transparent",
                  color: "#0d1830",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Ver Plano & Uso
              </button>
              <button
                type="button"
                onClick={() => setUploadLimitModalOpen(false)}
                style={{
                  minWidth: 92,
                  height: 48,
                  padding: "0 24px",
                  borderRadius: 999,
                  border: 0,
                  background: "#171816",
                  color: "#ffffff",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isImageModalOpen && hasStoryImage && memoryPhotoOriginalSrc ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada da imagem da memória"
          onClick={() => setIsImageModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 999,
            background: "rgba(8, 15, 30, 0.84)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            boxSizing: "border-box",
          }}
        >
          <button
            type="button"
            onClick={() => setIsImageModalOpen(false)}
            style={{
              position: "absolute",
              top: 18,
              right: 18,
              width: 44,
              height: 44,
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(255,255,255,0.08)",
              color: "#fff",
              cursor: "pointer",
              fontSize: 20,
              fontWeight: 900,
            }}
            aria-label="Fechar imagem ampliada"
            title="Fechar"
          >
            ×
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "fit-content",
              maxWidth: "calc(100vw - 48px)",
              maxHeight: "calc(100vh - 48px)",
              display: "grid",
              gap: 14,
            }}
          >
            <div
              style={{
                borderRadius: 24,
                overflow: "hidden",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                boxShadow: "0 30px 70px rgba(0,0,0,0.35)",
                width: "fit-content",
                maxWidth: "calc(100vw - 48px)",
              }}
            >
              <img
                src={memoryPhotoOriginalSrc}
                alt={memory?.title || `Memória ${String(memory?.id ?? "")}`}
                style={{
                  display: "block",
                  width: "auto",
                  height: "auto",
                  maxWidth: "100%",
                  maxHeight: "calc(100vh - 140px)",
                  margin: "0 auto",
                  objectFit: "contain",
                  background: "rgba(255,255,255,0.02)",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                color: "rgba(255,255,255,0.92)",
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              <span>{memory?.title || "Memória"}</span>
              <span>Clique fora da imagem ou pressione ESC para fechar</span>
            </div>
          </div>
        </div>
      ) : null}

      <div
        style={{
          width: "100%",
          maxWidth: 1480,
          margin: "0 auto",
          padding: isMobileLayout
            ? "16px 12px 24px"
            : isTabletLayout
              ? "18px 16px 28px"
              : "20px 18px 32px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 12,
            color: t.text2,
          }}
        >
          <button
            type="button"
            onClick={() => nav("/memories")}
            style={{
              border: "none",
              background: "transparent",
              padding: 0,
              color: t.text2,
              cursor: "pointer",
              fontWeight: 900,
            }}
            aria-label="Voltar para Memórias"
            title="Voltar para Memórias"
          >
            Memórias
          </button>

          <span style={{ opacity: 0.6 }}>/</span>

          <span
            style={{
              color: t.text,
              fontWeight: 900,
              maxWidth: 720,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={breadcrumbLabel}
          >
            {breadcrumbLabel}
          </span>
          {memory && canEdit ? <button type="button" onClick={deleteMemoryLifecycle} disabled={deletingMemory} style={{ marginLeft: "auto", border: "1px solid rgba(155,48,40,.24)", background: "transparent", color: "#9b3028", borderRadius: 999, padding: "8px 13px", fontWeight: 900, cursor: deletingMemory ? "wait" : "pointer" }}>{deletingMemory ? "Excluindo…" : "Excluir memória"}</button> : null}
        </div>

        {(loadingDetail || loadingVersions || loadingPublication) && <p style={{ color: t.text2, fontWeight: 800 }}>Preparando sua memória...</p>}
        {errorDetail && <p style={{ color: t.errText }}>{errorDetail}</p>}
        {!errorDetail && !loadingDetail && !memory && <p style={{ color: t.text2 }}>Memória não encontrada.</p>}

        {memory && (
          <>
            {!editing ? (
              <section
                style={{
                  ...card,
                  marginTop: 8,
                  border: "1px solid rgba(217, 188, 143, 0.28)",
                  background:
                    "linear-gradient(180deg, rgba(255,252,246,0.98), rgba(255,249,239,0.94))",
                  boxShadow: "0 34px 90px rgba(120, 88, 42, 0.10)",
                }}
              >
                <div
                  style={{
                    padding: isMobileLayout ? "20px 18px 20px" : "28px clamp(30px, 3.4vw, 46px) 24px",
                    display: "grid",
                    gap: isMobileLayout ? 14 : 18,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 18,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "grid", gap: 8, minWidth: 0, flex: "1 1 520px" }}>
                      <div
                        style={{
                          display: "flex",
                          gap: 10,
                          flexWrap: "wrap",
                          alignItems: "center",
                          color: t.text2,
                          fontSize: 13,
                          fontWeight: 850,
                        }}
                      >
                        <span>Criada em {fmtDateTimeCompactPtBR(memory.createdAt)}</span>
                        {memory?.phaseName || memory?.lifePhase ? (
                          <>
                            <span>•</span>
                            <span>
                              {memory?.phaseName
                                ? `${lifePhaseLabel(memory.lifePhase)} · ${memory.phaseName}`
                                : lifePhaseLabel(memory.lifePhase)}
                            </span>
                          </>
                        ) : null}
                        <span>•</span>
                        <span style={publicationBadgeStyle}>
                          {isPublished ? "🟢" : "🟡"} {publicationStatusLabel(publicationStatus)}
                        </span>
                        {effectivePublication?.published_at ? (
                          <>
                            <span>•</span>
                            <span>Publicada em {fmtDateTimeCompactPtBR(effectivePublication.published_at)}</span>
                          </>
                        ) : null}
                      </div>

                      <h1
                        style={{
                          margin: 0,
                          color: t.text,
                          fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
                          fontSize: isMobileLayout ? "clamp(26px, 7vw, 34px)" : "clamp(31px, 3.2vw, 44px)",
                          lineHeight: 1.08,
                          fontWeight: 860,
                          letterSpacing: "-0.036em",
                          maxWidth: 980,
                        }}
                      >
                        {memory.title || "(sem título)"}
                      </h1>
                    </div>

                    <span
                      style={{
                        ...heroBadgeBase,
                        background: "linear-gradient(180deg, rgba(255,250,242,0.95), rgba(253,244,230,0.92))",
                        border: "1px solid rgba(217,119,6,0.22)",
                        color: "#7c4a03",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.9)",
                      }}
                    >
                      <span style={{ color: "#d99b32" }}>●</span> MEMÓRIA
                    </span>
                  </div>


                  {canEdit && publicationError ? (
                    <div
                      style={{
                        border: `1px solid ${t.errBorder}`,
                        background: t.errBg,
                        color: t.errText,
                        borderRadius: 12,
                        padding: "10px 12px",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {publicationError}
                    </div>
                  ) : null}

                  {canEdit && isDraft && pendingRequirements.length > 0 ? (
                    <div
                      style={{
                        border: `1px solid ${t.border}`,
                        background: t.surface2,
                        borderRadius: 16,
                        padding: "14px 16px",
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: "0.08em", color: t.text2, textTransform: "uppercase" }}>
                        Pendências para publicar
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {pendingRequirements.map((code, idx) => (
                          <span
                            key={`${code}-${idx}`}
                            style={{
                              ...heroBadgeBase,
                              background: t.errBg,
                              border: `1px solid ${t.errBorder}`,
                              color: t.errText,
                            }}
                          >
                            {publicationRequirementLabel(code)}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div
                    style={{
                      borderTop: "1px solid rgba(120,88,42,0.11)",
                      paddingTop: isMobileLayout ? 18 : 22,
                      display: "grid",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 950,
                        letterSpacing: "0.16em",
                        color: t.text2,
                        textTransform: "uppercase",
                      }}
                    >
                      A memória
                    </div>

                    <article
                      style={{
                        display: "block",
                        width: "100%",
                        color: "color-mix(in srgb, var(--hdud-text, #0f172a) 90%, transparent)",
                        fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
                        fontSize: isMobileLayout ? 15 : 16,
                        lineHeight: isMobileLayout ? 1.68 : 1.82,
                        letterSpacing: "-0.008em",
                        fontWeight: 560,
                      }}
                    >
                      {hasStoryImage ? (
                        <button
                          type="button"
                          onMouseEnter={() => setHeroImageHover(true)}
                          onMouseLeave={() => setHeroImageHover(false)}
                          onFocus={() => setHeroImageHover(true)}
                          onBlur={() => setHeroImageHover(false)}
                          onClick={() => setIsImageModalOpen(true)}
                          style={{
                            float: isMobileLayout || isShortMemoryStackedLayout ? "none" : "left",
                            display: isShortMemoryStackedLayout ? "block" : undefined,
                            width: isMobileLayout ? "100%" : isShortMemoryStackedLayout ? "fit-content" : "38%",
                            maxWidth: isMobileLayout ? "100%" : 520,
                            minWidth: isMobileLayout || isShortMemoryStackedLayout ? 0 : 280,
                            margin: isMobileLayout
                              ? "0 0 14px"
                              : isShortMemoryStackedLayout
                                ? "0 auto 20px"
                                : "0 22px 14px 0",
                            border: "1px solid rgba(15,23,42,0.045)",
                            borderRadius: 22,
                            background: "var(--hdud-tone-page-bg, #fffaf2)",
                            padding: 0,
                            overflow: "hidden",
                            lineHeight: 0,
                            cursor: "zoom-in",
                            boxShadow: heroImageHover
                              ? "0 22px 46px rgba(120,88,42,0.16)"
                              : "0 14px 30px rgba(120,88,42,0.10)",
                            transform: heroImageHover ? "translateY(-1px)" : "translateY(0)",
                            transition: "transform 180ms ease, box-shadow 180ms ease",
                          }}
                          aria-label="Ampliar imagem da memória"
                          title="Clique para ampliar"
                        >
                          <img
                            src={memoryPhotoSrc}
                            alt={memory.title || `Memória ${String(memory.id ?? "")}`}
                            onError={() => setMemoryImageError(true)}
                            style={{
                              display: "block",
                              width: isShortMemoryStackedLayout && !isMobileLayout ? "auto" : "100%",
                              maxWidth: "100%",
                              height: "auto",
                              maxHeight: isMobileLayout ? 420 : 520,
                              objectFit: "contain",
                              objectPosition: "center center",
                              borderRadius: 20,
                              background: "var(--hdud-tone-page-bg, #fffaf2)",
                              verticalAlign: "middle",
                              filter: "saturate(1.08) contrast(1.02) brightness(1.01)",
                            }}
                          />
                        </button>
                      ) : null}

                      {storyParagraphs.length ? (
                        storyParagraphs.map((paragraph, idx) => (
                          <p
                            key={`memory-story-${idx}`}
                            style={{
                              margin: idx === 0 ? "0 0 12px" : "0 0 14px",
                              whiteSpace: "pre-wrap", textAlign:"justify", textJustify:"inter-word", hyphens:"auto", letterSpacing:".01em",
                            }}
                          >
                            {paragraph}
                          </p>
                        ))
                      ) : (
                        <p style={{ margin: 0, color: t.text2, fontWeight: 700 }}>
                          Esta memória ainda não possui conteúdo.
                        </p>
                      )}

                      <div aria-hidden style={{ clear: "both" }} />
                    </article>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      flexWrap: "wrap",
                      alignItems: "center",
                      paddingTop: 4,
                    }}
                  >
                    {canEdit && (
                      <button type="button" onClick={startEdit} style={primaryBtn}>
                        Editar memória
                      </button>
                    )}

                    {canPublishMemory && (
                      <button
                        type="button"
                        onClick={handlePublishMemory}
                        disabled={publishingMemory || unpublishingMemory}
                        style={{
                          ...primaryBtn,
                          background: "#14532d",
                          opacity: publishingMemory || unpublishingMemory ? 0.65 : 1,
                          cursor: publishingMemory || unpublishingMemory ? "not-allowed" : "pointer",
                        }}
                      >
                        {publishingMemory ? "Publicando..." : "Publicar na minha história"}
                      </button>
                    )}

                    {canUnpublishMemory && (
                      <button
                        type="button"
                        onClick={handleUnpublishMemory}
                        disabled={publishingMemory || unpublishingMemory}
                        style={{
                          ...ghostBtn,
                          border: `1px solid ${t.errBorder}`,
                          color: t.errText,
                          background: t.errBg,
                          opacity: publishingMemory || unpublishingMemory ? 0.65 : 1,
                          cursor: publishingMemory || unpublishingMemory ? "not-allowed" : "pointer",
                        }}
                      >
                        {unpublishingMemory ? "Despublicando..." : "Recolher para rascunho"}
                      </button>
                    )}

                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setShowVersions((v) => !v)}
                        style={ghostBtn}
                      >
                        {showVersions ? "Ocultar linha do tempo" : "Linha do tempo"}
                      </button>
                    )}

                    {canEdit && versions.length >= 2 && (
                      <button type="button" onClick={() => setShowDiff((v) => !v)} style={ghostBtn}>
                        {showDiff ? "Ocultar comparação" : "Comparar versões"}
                      </button>
                    )}
                  </div>

                  {isDraft && !effectivePublication?.is_publishable ? (
                    <div style={{ fontSize: 13, color: t.text2, fontWeight: 700 }}>
                      Esta memória ainda está em rascunho e não pode ser publicada enquanto houver pendências editoriais.
                    </div>
                  ) : null}
                </div>
              </section>
            ) : (
              <div style={{ ...card, marginTop: 8 }}>
                <div
                  style={{
                    padding: "20px 22px",
                    display: "grid",
                    gap: 14,
                    alignContent: "start",
                    minWidth: 0,
                  }}
                >
                  <div style={{ display: "grid", gap: 10 }}>
                    <h2 style={{ fontSize: 24, lineHeight: 1.16, fontWeight: 860, margin: 0 }}>
                      {memory.title || "(sem título)"}
                    </h2>

                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      {metaBadges.map((b, i) => (
                        <span
                          key={`${b}-${i}`}
                          style={{
                            border: `1px solid ${t.border}`,
                            borderRadius: 999,
                            padding: "5px 10px",
                            fontSize: 12,
                            background: t.surface2,
                            color: t.text,
                            fontWeight: 900,
                          }}
                        >
                          {b}
                        </span>
                      ))}

                      <span style={publicationBadgeStyle}>
                        {isPublished ? "🟢" : "🟡"} {publicationStatusLabel(publicationStatus)}
                      </span>
                    </div>

                    <div style={subtle}>
                      Criada em <strong>{fmtDateTimeCompactPtBR(memory.createdAt)}</strong>
                    </div>
                  </div>

                  {(transcribingAudio || normalizeAudioStatus(selectedAudio?.transcription_status) === "processing") && !isAudioProcessingStale(selectedAudio) && (
                    <div
                      aria-live="polite"
                      style={{
                        border: `1px solid ${t.border}`,
                        background: t.surface2,
                        borderRadius: 14,
                        padding: "12px 14px",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 999,
                          background: t.okText,
                          boxShadow: `0 0 0 5px ${t.okBg}`,
                          animation: "hdudAudioPulse 1.25s ease-in-out infinite",
                          flex: "0 0 auto",
                        }}
                      />
                      <div style={{ display: "grid", gap: 2 }}>
                        <strong style={{ fontSize: 13, color: t.text }}>Transcrevendo sua memória...</strong>
                        <span style={{ fontSize: 12, color: t.text2 }}>
                          {fmtSeconds(transcriptionElapsedSeconds)} transcorridos · o resultado aparecerá automaticamente
                        </span>
                      </div>
                    </div>
                  )}

                  {isAudioProcessingStale(selectedAudio) && !transcribingAudio && (
                    <div
                      style={{
                        border: `1px solid ${t.border}`,
                        background: t.surface2,
                        color: t.text2,
                        borderRadius: 12,
                        padding: "10px 12px",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      Esta tentativa não concluiu. Use “Transcrever novamente” para retomar.
                    </div>
                  )}

                  <div
                    style={{
                      border: `1px solid ${t.borderSoft}`,
                      borderRadius: 14,
                      background: t.surface2,
                      padding: 16,
                    }}
                  >
                    <div style={{ opacity: 0.65, fontSize: 12, marginBottom: 8, color: t.text2 }}>
                      Edição (salvar cria nova versão)
                    </div>

                    <div style={{ display: "grid", gap: 12 }}>

                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.75, marginBottom: 6, color: t.text2 }}>
                          Título
                        </div>
                        <input
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          placeholder="(opcional)"
                          style={input}
                          disabled={savingEdit || uploadingPhoto}
                        />
                      </div>

                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.75, marginBottom: 6, color: t.text2 }}>
                          Conteúdo
                        </div>
                        {(() => {
                          const persistedSegments = Array.isArray(memoryProvenance?.segments) ? memoryProvenance!.segments! : [];
                          const persistedText = persistedSegments.map((segment) => String(segment?.text ?? "")).join("");
                          const provenanceMatchesDraft = persistedText === draftContent;
                          const showGranularProvenance = provenanceMatchesDraft && !!memoryProvenance?.has_ai_provenance && persistedSegments.length > 0;

                          return (
                            <>
                              {showGranularProvenance ? (
                                <div style={{ marginBottom: 7, fontSize: 11, fontWeight: 800, color: t.text2, opacity: 0.78 }}>
                                  Proveniência editorial · <span style={{ color: t.text }}>Autor</span> · <span style={{ color: EDITORIAL_MARK_RED }}>IA</span>
                                </div>
                              ) : null}
                              <div style={{ position: "relative", display: "grid", width: "100%" }}>
                                {showGranularProvenance ? (
                                  <div
                                    aria-hidden="true"
                                    style={{
                                      ...textarea,
                                      gridArea: "1 / 1",
                                      position: "relative",
                                      zIndex: 1,
                                      height: "100%",
                                      minHeight: 180,
                                      whiteSpace: "pre-wrap",
                                      overflowWrap: "break-word",
                                      pointerEvents: "none",
                                    }}
                                  >
                                    {persistedSegments.map((segment, index) => (
                                      <span
                                        key={`${segment.segment_id ?? index}-${segment.origin ?? "AUTHOR"}`}
                                        style={{ color: segment.origin === "AI_GENERATED" ? EDITORIAL_MARK_RED : t.text }}
                                      >
                                        {String(segment.text ?? "")}
                                      </span>
                                    ))}
                                  </div>
                                ) : null}
                                <textarea
                                  data-hdud-autogrow="true"
                                  value={draftContent}
                                  onChange={(e) => {
                                    setDraftContent(e.target.value);
                                    autoGrowTextarea(e.currentTarget);
                                  }}
                                  ref={autoGrowTextarea}
                                  placeholder="Conte esta memória..."
                                  style={{
                                    ...textarea,
                                    gridArea: "1 / 1",
                                    position: "relative",
                                    zIndex: 2,
                                    background: showGranularProvenance ? "transparent" : textarea.background,
                                    color: showGranularProvenance ? "transparent" : t.text,
                                    caretColor: t.text,
                                    borderColor: showGranularProvenance ? "transparent" : undefined,
                                  }}
                                  disabled={savingEdit || uploadingPhoto}
                                />
                              </div>
                            </>
                          );
                        })()}
                      </div>

                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.75, marginBottom: 6, color: t.text2 }}>
                          Em que fase da vida aconteceu?
                        </div>
                        <select
                          value={draftLifePeriodCode}
                          onChange={(e) => setDraftLifePeriodCode(e.target.value)}
                          style={input}
                          disabled={savingEdit || uploadingPhoto || narrativeTaxonomyLoading}
                        >
                          <option value="">Selecione o período da vida (opcional)</option>
                          {(narrativeTaxonomy?.life_periods || []).map((item) => (
                            <option key={item.code} value={item.code}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                        <div style={{ marginTop: 6, fontSize: 12, color: t.text2 }}>
                          Opcional. Ajuda a HDUD a posicionar esta lembrança na sua trajetória.
                        </div>
                        {ntgTaxonomyError ? (
                          <div style={{ marginTop: 6, fontSize: 12, color: t.errText }}>
                            {ntgTaxonomyError}
                          </div>
                        ) : null}
                      </div>

                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.75, marginBottom: 6, color: t.text2 }}>
                          Trocar foto da memória (opcional)
                        </div>

                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          style={input}
                          disabled={savingEdit || uploadingPhoto}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            const mime = String(file.type || "").toLowerCase();
                            const isValidImage = ["image/png", "image/jpeg", "image/webp"].includes(mime);

                            if (!isValidImage) {
                              setErrorEdit("Formato inválido. Envie PNG, JPG ou WEBP.");
                              e.currentTarget.value = "";
                              return;
                            }

                            setErrorEdit(null);
                            setSuccessEdit(null);
                            setEditPhotoFile(file);

                            if (editPhotoPreviewUrl?.startsWith("blob:")) {
                              URL.revokeObjectURL(editPhotoPreviewUrl);
                            }

                            setEditPhotoPreviewUrl(URL.createObjectURL(file));
                          }}
                        />

                        {editPhotoPreviewUrl ? (
                          <div style={editPhotoPreviewWrap}>
                            <img
                              src={editPhotoPreviewUrl}
                              alt="Prévia da foto da memória"
                              style={editPhotoPreviewImage}
                            />
                          </div>
                        ) : null}
                      </div>

                      {errorEdit && (
                        <div
                          style={{
                            border: `1px solid ${t.errBorder}`,
                            background: t.errBg,
                            color: t.errText,
                            borderRadius: 12,
                            padding: "10px 12px",
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                        >
                          {errorEdit}
                        </div>
                      )}

                      {successEdit && (
                        <div
                          style={{
                            border: `1px solid ${t.okBorder}`,
                            background: t.okBg,
                            color: t.okText,
                            borderRadius: 12,
                            padding: "10px 12px",
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                        >
                          {successEdit}
                        </div>
                      )}

                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={saveEdit}
                          disabled={savingEdit || uploadingPhoto}
                          style={{
                            ...primaryBtn,
                            opacity: savingEdit || uploadingPhoto ? 0.65 : 1,
                            cursor: savingEdit || uploadingPhoto ? "not-allowed" : "pointer",
                          }}
                        >
                          {savingEdit || uploadingPhoto ? "Salvando..." : "Salvar alterações"}
                        </button>

                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={savingEdit || uploadingPhoto}
                          style={ghostBtn}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div style={{ marginTop: 22, display: "grid", gap: 20 }}>
              {successEdit && !editing && (
                <div
                  style={{
                    border: `1px solid ${t.okBorder}`,
                    background: t.okBg,
                    color: t.okText,
                    borderRadius: 12,
                    padding: "10px 12px",
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {successEdit}
                </div>
              )}

              {errorEdit && !editing && (
                <div
                  style={{
                    border: `1px solid ${t.errBorder}`,
                    background: t.errBg,
                    color: t.errText,
                    borderRadius: 12,
                    padding: "10px 12px",
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {errorEdit}
                </div>
              )}

              {canEdit && !editing && (
                <section style={{ display: "grid", gap: 14 }}>
                  <div style={{ padding: "0 4px", display: "grid", gap: 4 }}>
                    <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: "0.14em", color: t.text2, textTransform: "uppercase" }}>
                      Experiência Editorial
                    </div>
                    <div style={{ color: t.text2, fontSize: 14, fontWeight: 750 }}>
                      Preserve sua voz e refine a escrita quando desejar.
                    </div>
                  </div>

                  <MemoryEditorialReviewPanel
                    loading={editorialLoading}
                    applying={editorialApplying}
                    error={editorialError}
                    originalTitle={editorialSuggestion?.original?.title || memory?.title || ""}
                    originalContent={editorialSuggestion?.original?.content || memory?.content || ""}
                    refinedTitle={editorialSuggestion ? editorialDraftTitle : ""}
                    refinedContent={editorialSuggestion ? editorialDraftContent : ""}
                    refinedRows={editorialTextareaRows(editorialDraftContent)}
                    stats={editorialStats}
                    changes={editorialChangeCards}
                    sourcePolicy={editorialSuggestion?.editorial?.source_policy || null}
                    voicePreserved={editorialSuggestion?.editorial?.voice_preserved !== false}
                    preservationRatio={
                      originalContentPreview.length > 0 && refinedContentPreview.length > 0
                        ? Number(((refinedContentPreview.length / originalContentPreview.length) * 100).toFixed(1))
                        : null
                    }
                    originalChars={originalContentPreview.length || null}
                    refinedChars={refinedContentPreview.length || null}
                    canGenerate={!!String(memory?.content || "").trim()}
                    onGenerate={generateEditorialSuggestion}
                    onApply={applyEditorialSuggestion}
                    onReject={refuseEditorialSuggestion}
                    onRefinedTitleChange={setEditorialDraftTitle}
                    onRefinedContentChange={setEditorialDraftContent}
                  />
                </section>
              )}

              {canEdit && showVersions && (
                <section style={card}>
                  <div style={{ padding: 18 }}>
                    <div style={sectionHeader}>
                      <div>
                        <h2 style={{ margin: 0, fontSize: 18 }}>Linha do tempo da memória</h2>
                        <div style={subtle}>{loadingVersions ? "Preparando histórico..." : `${versions.length} versão(ões) preservada(s)`}</div>
                      </div>
                    </div>

                    {errorVersions ? (
                      <div style={{ color: t.errText }}>{errorVersions}</div>
                    ) : versions.length === 0 ? (
                      <div style={{ color: t.text2 }}>Nenhuma versão encontrada.</div>
                    ) : (
                      <div style={{ display: "grid", gap: 12 }}>
                        {versions
                          .slice()
                          .sort((a, b) => b.version_number - a.version_number)
                          .map((v) => {
                            const hoverKey = `v-${v.version_number}`;
                            const isHover = hoverVersionKey === hoverKey;

                            return (
                              <div
                                key={hoverKey}
                                style={{
                                  ...versionCard,
                                  ...(isHover ? versionCardHover : null),
                                  borderLeft: v.version_number === currentVersion ? "4px solid #14532d" : `4px solid ${t.borderSoft}`,
                                  boxShadow: isHover ? "0 16px 34px rgba(15,23,42,.10)" : "0 8px 20px rgba(15,23,42,.045)",
                                }}
                                onMouseEnter={() => setHoverVersionKey(hoverKey)}
                                onMouseLeave={() => setHoverVersionKey(null)}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    gap: 12,
                                    flexWrap: "wrap",
                                    marginBottom: 10,
                                  }}
                                >
                                  <div style={{ display: "grid", gap: 4 }}>
                                    <strong>{v.version_number === currentVersion ? `● v${v.version_number} · versão atual` : `● v${v.version_number}`}</strong>
                                    <div style={subtle}>
                                      {fmtDateTimeCompactPtBR(v.created_at)} {v.created_by ? `• ${v.created_by}` : ""}
                                    </div>
                                  </div>

                                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDiffVA(v.version_number);
                                        setDiffVB(currentVersion);
                                        setShowDiff(true);
                                      }}
                                      style={ghostBtn}
                                    >
                                      Comparar com atual
                                    </button>

                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => restoreVersion(v)}
                                        disabled={savingEdit}
                                        style={dangerBtn}
                                      >
                                        Restaurar esta versão
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div style={{ display: "grid", gap: 8 }}>
                                  <div>
                                    <div style={{ ...subtle, marginBottom: 4 }}>Título</div>
                                    <div>{v.title || "(sem título)"}</div>
                                  </div>

                                  <div>
                                    <div style={{ ...subtle, marginBottom: 4 }}>Conteúdo</div>
                                    <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.55 }}>{v.content || "(vazio)"}</div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {showDiff && (
                <section style={card}>
                  <div style={{ padding: 18 }}>
                    <div style={sectionHeader}>
                      <div>
                        <h2 style={{ margin: 0, fontSize: 18 }}>Comparação editorial</h2>
                        <div style={subtle}>
                          {canCompare ? `v${diffVA} × v${diffVB}` : "Selecione versões válidas para comparar"}
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <select
                          value={diffVA ?? ""}
                          onChange={(e) => setDiffVA(e.target.value ? Number(e.target.value) : null)}
                          style={{ ...input, width: 120 }}
                        >
                          <option value="">Versão A</option>
                          {versions.map((v) => (
                            <option key={`a-${v.version_number}`} value={v.version_number}>
                              v{v.version_number}
                            </option>
                          ))}
                        </select>

                        <select
                          value={diffVB ?? ""}
                          onChange={(e) => setDiffVB(e.target.value ? Number(e.target.value) : null)}
                          style={{ ...input, width: 120 }}
                        >
                          <option value="">Versão B</option>
                          {versions.map((v) => (
                            <option key={`b-${v.version_number}`} value={v.version_number}>
                              v{v.version_number}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {!canCompare ? (
                      <div style={{ color: t.text2 }}>Não há versões suficientes para comparação.</div>
                    ) : diffRows.length === 0 ? (
                      <div style={{ color: t.text2 }}>Sem diferenças relevantes entre as versões selecionadas.</div>
                    ) : (
                      <div
                        style={{
                          border: `1px solid ${t.borderSoft}`,
                          borderRadius: 14,
                          overflow: "hidden",
                          background: t.surface,
                        }}
                      >
                        {diffRows.map((row, idx) => {
                          const styleByType: CSSProperties =
                            row.t === "add"
                              ? { background: "rgba(34,197,94,0.08)", color: "#166534" }
                              : row.t === "del"
                                ? { background: "rgba(239,68,68,0.08)", color: "#991b1b" }
                                : { background: "transparent", color: t.text };

                          return (
                            <div
                              key={`${row.t}-${idx}`}
                              style={{
                                padding: "10px 12px",
                                borderTop: idx === 0 ? "none" : `1px solid ${t.borderSoft}`,
                                whiteSpace: "pre-wrap",
                                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                                fontSize: 13,
                                lineHeight: 1.6,
                                ...styleByType,
                              }}
                            >
                              {row.t === "add" ? "+ " : row.t === "del" ? "- " : "  "}
                              {row.v}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {canEdit ? (
                <section style={card}>
                  <div style={{ padding: 18, display: "grid", gap: 16 }}>
                    <div style={sectionHeader}>
                      <div>
                        <h2 style={{ margin: 0, fontSize: 18 }}>Voz preservada da memória</h2>
                      <div style={subtle}>
                        {loadingAudio ? "Carregando..." : `${audioItems.length} item(ns) de áudio`}
                      </div>
                    </div>
                  </div>

                  <style>{`
                    @keyframes hdudAudioPulse {
                      0%, 100% { opacity: .45; transform: scale(.88); }
                      50% { opacity: 1; transform: scale(1); }
                    }
                  `}</style>

                  {errorAudio && (
                    <div
                      style={{
                        border: `1px solid ${t.errBorder}`,
                        background: t.errBg,
                        color: t.errText,
                        borderRadius: 12,
                        padding: "10px 12px",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {errorAudio}
                    </div>
                  )}

                  {successAudio && (
                    <div
                      style={{
                        border: `1px solid ${t.okBorder}`,
                        background: t.okBg,
                        color: t.okText,
                        borderRadius: 12,
                        padding: "10px 12px",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      {successAudio}
                    </div>
                  )}

                  <div
                    style={{
                      border: `1px solid ${t.borderSoft}`,
                      borderRadius: 14,
                      background: t.surface2,
                      padding: 16,
                      display: "grid",
                      gap: 12,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 800, color: t.text2 }}>Gravar ou enviar novo áudio</div>

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      {!isRecording ? (
                        <button
                          type="button"
                          onClick={startRecording}
                          disabled={uploadingAudio || transcribingAudio}
                          style={{
                            ...primaryBtn,
                            opacity: uploadingAudio || transcribingAudio ? 0.65 : 1,
                            cursor: uploadingAudio || transcribingAudio ? "not-allowed" : "pointer",
                          }}
                        >
                          🎙️ Gravar áudio
                        </button>
                      ) : (
                        <button type="button" onClick={stopRecording} style={dangerBtn}>
                          ⏹️ Parar gravação
                        </button>
                      )}
                    </div>

                    {isRecording && (
                      <div style={{ fontSize: 13, fontWeight: 800, color: t.errText }}>
                        Gravando...
                      </div>
                    )}

                    {recordedUrl && (
                      <div style={{ display: "grid", gap: 8 }}>
                        <div style={{ fontSize: 12, fontWeight: 800, color: t.text2 }}>Prévia da gravação</div>
                        <audio key={recordedUrl} controls preload="metadata" style={{ width: "100%" }}>
                          <source src={recordedUrl} type={audioUploadFile?.type || recordedBlob?.type || "audio/webm"} />
                        </audio>
                        <div style={{ fontSize: 12, color: t.text2 }}>
                          {recordedBlob ? `Gravação pronta para envio (${fmtBytes(recordedBlob.size)}).` : "Gravação pronta."}
                        </div>
                      </div>
                    )}

                    <div style={{ display: "grid", gap: 10 }}>
                      <input
                        type="file"
                        accept="audio/*"
                        style={input}
                        onChange={async (e) => {
                          const f = e.target.files?.[0] || null;
                          setAudioUploadFile(f);
                          setErrorAudio(null);
                          setSuccessAudio(null);

                          if (recordedUrl.startsWith("blob:")) {
                            URL.revokeObjectURL(recordedUrl);
                          }
                          setRecordedUrl("");
                          setRecordedBlob(null);

                          if (f) {
                            const detected = await resolveAudioDurationSeconds(f, null);
                            setAudioDurationInput(
                              detected != null && Number.isFinite(detected) && detected > 0
                                ? String(detected)
                                : ""
                            );
                          } else {
                            setAudioDurationInput("");
                          }
                        }}
                        disabled={uploadingAudio || transcribingAudio || isRecording}
                      />

                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={audioDurationInput}
                        onChange={(e) => setAudioDurationInput(e.target.value)}
                        placeholder="Duração em segundos (opcional)"
                        style={input}
                        disabled={uploadingAudio || transcribingAudio}
                      />

                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={handleAudioUpload}
                          disabled={!audioUploadFile || uploadingAudio || transcribingAudio || isRecording}
                          style={{
                            ...primaryBtn,
                            opacity: !audioUploadFile || uploadingAudio || transcribingAudio || isRecording ? 0.65 : 1,
                            cursor: !audioUploadFile || uploadingAudio || transcribingAudio || isRecording ? "not-allowed" : "pointer",
                          }}
                        >
                          {uploadingAudio ? "Enviando..." : transcribingAudio ? "Transcrevendo..." : "Enviar áudio"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {audioItems.length > 0 ? (
                    <div style={{ display: "grid", gap: 16 }}>
                      <div style={{ display: "grid", gap: 10 }}>
                        {audioItems.map((item) => {
                          const isSelected = item.media_id === selectedAudio?.media_id;
                          const status = normalizeAudioStatus(item.transcription_status);

                          return (
                            <button
                              key={item.media_id}
                              type="button"
                              onClick={() => {
                                selectedAudioIdRef.current = item.media_id;
                                setSelectedAudioId(item.media_id);
                              }}
                              style={{
                                textAlign:"justify",
                                border: `1px solid ${isSelected ? t.border : t.borderSoft}`,
                                borderRadius: 14,
                                background: isSelected ? t.surface2 : t.surface,
                                padding: 14,
                                cursor: "pointer",
                                boxShadow: isSelected ? t.shadow : "none",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  gap: 12,
                                  flexWrap: "wrap",
                                  marginBottom: 8,
                                }}
                              >
                                <strong>{item.original_file_name || `Áudio ${item.media_id}`}</strong>
                                <span
                                  style={{
                                    border: `1px solid ${t.border}`,
                                    borderRadius: 999,
                                    padding: "4px 10px",
                                    fontSize: 12,
                                    background: t.surface,
                                    color: t.text,
                                    fontWeight: 900,
                                  }}
                                >
                                  {status === "processing" && isAudioProcessingStale(item)
                                    ? "Aguardando nova tentativa"
                                    : status === "processing" && isSelected && transcribingAudio
                                      ? "Transcrevendo..."
                                      : audioStatusLabel(status)}
                                </span>
                              </div>

                              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", color: t.text2, fontSize: 13 }}>
                                <span>{fmtBytes(item.file_size_bytes)}</span>
                                <span>{fmtSeconds(item.duration_seconds)}</span>
                                <span>{item.mime_type || "—"}</span>
                                <span>{fmtDateTimeCompactPtBR(item.created_at)}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {selectedAudio && (
                        <div style={{ display: "grid", gap: 16 }}>
                          <div
                            style={{
                              border: `1px solid ${t.borderSoft}`,
                              borderRadius: 14,
                              background: t.surface2,
                              padding: 16,
                              display: "grid",
                              gap: 12,
                            }}
                          >
                            <div style={{ fontSize: 12, fontWeight: 800, color: t.text2 }}>Player</div>

                            {selectedAudioAbsoluteUrl ? (
                              <audio controls preload="metadata" style={{ width: "100%" }} src={selectedAudioAbsoluteUrl} />
                            ) : (
                              <div style={{ color: t.text2 }}>Áudio indisponível para reprodução.</div>
                            )}

                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                              <button
                                type="button"
                                onClick={handleTranscribeAudio}
                                disabled={transcribingAudio}
                                style={{
                                  ...ghostBtn,
                                  opacity: transcribingAudio ? 0.65 : 1,
                                  cursor: transcribingAudio ? "not-allowed" : "pointer",
                                }}
                              >
                                {transcribingAudio ? `Transcrevendo... ${fmtSeconds(transcriptionElapsedSeconds)}` : "Transcrever novamente"}
                              </button>
                            </div>
                          </div>

                          <div style={{ display: "grid", gap: 16 }}>
                            <div>
                              <div style={{ ...subtle, marginBottom: 6 }}>Primeira transcrição da IA</div>
                              <textarea
                                data-hdud-autogrow="true"
                                value={transcriptionRawDraft}
                                onChange={(e) => {
                                  setTranscriptionRawDraft(e.target.value);
                                  autoGrowTextarea(e.currentTarget);
                                }}
                                ref={autoGrowTextarea}
                                style={smallTextarea}
                                placeholder={transcribingAudio ? "Nova transcrição em processamento..." : "A transcrição aparecerá aqui."}
                              />
                            </div>

                            {hasRawTranscription ? (
                              <div>
                                <div style={{ ...subtle, marginBottom: 6 }}>Revisão do autor</div>
                                {!hasPersistedValidation && !transcriptionValidatedDraft.trim() ? (
                                  <div style={{ marginBottom: 10, padding: "12px 14px", border: `1px solid ${t.borderSoft}`, borderRadius: 12, background: t.surfaceSoft }}>
                                    <strong>Próximo passo</strong>
                                    <div style={{ marginTop: 4, color: t.text2, fontSize: 13 }}>Revise a primeira transcrição. Use-a como base e ajuste somente o que precisar.</div>
                                    <button
                                      type="button"
                                      onClick={() => setTranscriptionValidatedDraft(transcriptionRawDraft)}
                                      style={{ ...ghostBtn, marginTop: 10 }}
                                    >
                                      Usar transcrição como base
                                    </button>
                                  </div>
                                ) : null}
                                <textarea
                                  data-hdud-autogrow="true"
                                  value={transcriptionValidatedDraft}
                                  onChange={(e) => {
                                    setTranscriptionValidatedDraft(e.target.value);
                                    autoGrowTextarea(e.currentTarget);
                                  }}
                                  ref={autoGrowTextarea}
                                  style={smallTextarea}
                                  placeholder="Sua revisão fica separada da transcrição original."
                                />
                                <div style={{ marginTop: 10 }}>
                                  <button
                                    type="button"
                                    onClick={handleValidateAudio}
                                    disabled={validatingAudio || !transcriptionValidatedDraft.trim()}
                                    style={{
                                      ...ghostBtn,
                                      opacity: validatingAudio || !transcriptionValidatedDraft.trim() ? 0.65 : 1,
                                      cursor: validatingAudio || !transcriptionValidatedDraft.trim() ? "not-allowed" : "pointer",
                                    }}
                                  >
                                    {validatingAudio ? "Validando..." : hasPersistedValidation ? "Salvar nova revisão" : "Validar texto"}
                                  </button>
                                </div>
                              </div>
                            ) : null}

                            {hasPersistedValidation ? (
                              <div>
                                <div style={{ ...subtle, marginBottom: 6 }}>Refino editorial</div>
                                {!hasPersistedRefinement ? (
                                  <div style={{ marginBottom: 10, padding: "12px 14px", border: `1px solid ${t.borderSoft}`, borderRadius: 12, background: t.surfaceSoft, color: t.text2, fontSize: 13 }}>
                                    Texto validado. Agora a IA pode lapidar a escrita sem substituir a voz do autor.
                                  </div>
                                ) : null}
                                <textarea
                                  data-hdud-autogrow="true"
                                  value={transcriptionRefinedDraft}
                                  onChange={(e) => {
                                    setTranscriptionRefinedDraft(e.target.value);
                                    autoGrowTextarea(e.currentTarget);
                                  }}
                                  ref={autoGrowTextarea}
                                  style={smallTextarea}
                                  placeholder="O refino editorial aparecerá aqui."
                                />

                                <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                                  <button
                                    type="button"
                                    onClick={handleRefineAudio}
                                    disabled={refiningAudio}
                                    style={{
                                      ...ghostBtn,
                                      opacity: refiningAudio ? 0.65 : 1,
                                      cursor: refiningAudio ? "not-allowed" : "pointer",
                                    }}
                                  >
                                    {refiningAudio ? "Refinando..." : hasPersistedRefinement ? "Gerar novo refino" : "Gerar refino"}
                                  </button>

                                  <select
                                    value={applyMode}
                                    onChange={(e) =>
                                      setApplyMode(e.target.value as "replace_memory_content" | "append_memory_content")
                                    }
                                    style={{ ...input, width: 280 }}
                                  >
                                    <option value="replace_memory_content">Substituir conteúdo atual</option>
                                    <option value="append_memory_content">Complementar conteúdo atual</option>
                                  </select>

                                  <button
                                    type="button"
                                    onClick={handleApplyAudio}
                                    disabled={applyingAudio || !transcriptionRefinedDraft.trim()}
                                    style={{
                                      ...primaryBtn,
                                      opacity: applyingAudio || !transcriptionRefinedDraft.trim() ? 0.65 : 1,
                                      cursor: applyingAudio || !transcriptionRefinedDraft.trim() ? "not-allowed" : "pointer",
                                    }}
                                  >
                                    {applyingAudio ? "Aplicando..." : "Aplicar na memória"}
                                  </button>
                                </div>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ color: t.text2 }}>Nenhum áudio vinculado a esta memória.</div>
                  )}
                </div>
              </section>
            ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
