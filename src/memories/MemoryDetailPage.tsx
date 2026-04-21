// C:\HDUD_DATA\hdud-web-app\src\memories\MemoryDetailPage.tsx
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useUsage } from "../hooks/useUsage";
import QuotaModal from "../components/quota/QuotaModal";
import {
  handleQuotaIfAny,
  quotaErrorToModalPayload,
  quotaPayloadToUserMessage,
  validateQuotaBeforeUpload,
  type QuotaModalType,
} from "../lib/quotaInterceptor";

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

const API_BASE = "/api";
const REQ_TIMEOUT_MS = 20000;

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

export default function MemoryDetailPage(props: Props) {
  const { id } = useParams();
  const nav = useNavigate();
  const token = useMemo(() => props.token || getTokenFromStorage(), [props.token]);
  const { data: usage, reload: reloadUsage } = useUsage(token);

  const [loadingDetail, setLoadingDetail] = useState(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [memory, setMemory] = useState<MemoryDetail | null>(null);

  const [loadingPublication, setLoadingPublication] = useState(false);
  const [publicationError, setPublicationError] = useState<string | null>(null);
  const [publication, setPublication] = useState<MemoryPublication | null>(null);
  const [publishingMemory, setPublishingMemory] = useState(false);
  const [unpublishingMemory, setUnpublishingMemory] = useState(false);

  const [loadingVersions, setLoadingVersions] = useState(false);
  const [errorVersions, setErrorVersions] = useState<string | null>(null);
  const [versions, setVersions] = useState<MemoryVersion[]>([]);

  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftLifePhase, setDraftLifePhase] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorEdit, setErrorEdit] = useState<string | null>(null);
  const [successEdit, setSuccessEdit] = useState<string | null>(null);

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

  const [heroImageHover, setHeroImageHover] = useState(false);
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
    resize: "vertical",
    fontFamily: "inherit",
    lineHeight: 1.5,
  };

  const smallTextarea: CSSProperties = {
    ...textarea,
    minHeight: 120,
  };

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

  async function waitForTranscription(mediaId: number, attempts = 20, delayMs = 1500) {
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
      const nextValidated = item.transcription_validated ?? item.transcription_raw ?? "";
      const nextRefined =
        item.transcription_refined ??
        item.transcription_validated ??
        item.transcription_raw ??
        "";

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

    setSuccessAudio("Transcrição em processamento. Atualize em alguns instantes.");
    return false;
  }

  function startEdit() {
    if (!memory) return;
    setSuccessEdit(null);
    setErrorEdit(null);
    setDraftTitle((memory.title ?? "") as string);
    setDraftContent(memory.content ?? "");
    setDraftLifePhase((memory.lifePhase ?? "") as string);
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
    setDraftLifePhase("");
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

  const selectedAudioAbsoluteUrl = useMemo(() => {
    const raw = selectedAudio?.audio_url || selectedAudio?.storage_path || null;
    const abs = toAbsoluteAssetUrl(raw);
    if (!abs) return "";
    const seed = selectedAudio?.updated_at || selectedAudio?.created_at || String(selectedAudio?.media_id || "");
    return `${abs}${abs.includes("?") ? "&" : "?"}v=${encodeURIComponent(seed)}`;
  }, [selectedAudio]);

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
      setSuccessEdit("Memória publicada com sucesso. Ela já pode aparecer no Dashboard.");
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
      setSuccessEdit("Memória despublicada com sucesso. Ela voltou para rascunho.");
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
    const phaseTrim = (draftLifePhase ?? "").trim();
    const phaseValue = phaseTrim ? phaseTrim : null;

    const payload: any = {
      content: contentTrim,
      title: titleTrim ? titleTrim : null,
      life_phase: phaseValue,
    };

    try {
      putAbortRef.current?.abort();
    } catch {}
    const ctrl = new AbortController();
    putAbortRef.current = ctrl;

    setSavingEdit(true);
    try {
      await apiPut(`/memory/${memoryIdNum}`, payload, ctrl.signal);

      if (editPhotoFile) {
        setUploadingPhoto(true);
        await uploadMemoryPhoto(memoryIdNum, editPhotoFile);
      }

      await loadDetail();
      await loadVersions();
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
      if (e?.status === 401) {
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

      const validation = validateQuotaBeforeUpload(usage, duration);

      if (!validation.allowed) {
        const modalPayload = quotaErrorToModalPayload(validation);

        if (modalPayload.type) {
          showQuotaBlock(modalPayload.type, modalPayload.detail);
        } else {
          setErrorAudio(validation.detail || validation.message);
        }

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
        setSuccessAudio("Áudio enviado e vinculado à memória. Transcrição em processamento...");

        setTranscribingAudio(true);
        try {
          await apiPost(`/memory/${memoryIdNum}/audio/${mediaId}/transcribe`, {
            audio_seconds: duration,
          });
          await reloadUsage();
          setSuccessAudio("Transcrição em processamento...");
          await waitForTranscription(mediaId);
        } finally {
          setTranscribingAudio(false);
        }
      } else {
        setSuccessAudio("Áudio enviado e vinculado à memória.");
      }
    } catch (e: any) {
      if (e?.quotaHandled) {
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

      const validation = validateQuotaBeforeUpload(usage, audioSeconds);

      if (!validation.allowed) {
        const modalPayload = quotaErrorToModalPayload(validation);

        if (modalPayload.type) {
          showQuotaBlock(modalPayload.type, modalPayload.detail);
        } else {
          setErrorAudio(validation.detail || validation.message);
        }

        return;
      }

      await apiPost(`/memory/${memoryIdNum}/audio/${selectedAudio.media_id}/transcribe`, {
        audio_seconds: audioSeconds,
      });

      await reloadUsage();
      setSuccessAudio("Transcrição em processamento...");
      await waitForTranscription(selectedAudio.media_id);
    } catch (e: any) {
      if (e?.quotaHandled) {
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
      await apiPut(`/memory/${memoryIdNum}/audio/${selectedAudio.media_id}/validate`, {
        transcription_validated: validated,
      });

      setSuccessAudio("Texto validado pelo autor.");
      await loadAudio();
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
      if (media?.transcription_refined != null) {
        setTranscriptionRefinedDraft(String(media.transcription_refined));
      }

      setSuccessAudio("Retoque editorial gerado.");
      await loadAudio();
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
      await apiPost(`/memory/${memoryIdNum}/audio/${selectedAudio.media_id}/apply`, {
        mode: applyMode,
      });

      setSuccessAudio("Texto da memória narrada aprovado e aplicado.");
      await loadDetail();
      await loadVersions();
      await loadAudio();
      await loadPublication();
      await reloadUsage();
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

  const memoryPhotoSrc = useMemo(() => {
    const explicit = memory?.photoUrl ?? memory?.raw?.photo_url ?? null;
    const explicitAbsolute = toAbsoluteAssetUrl(explicit);

    if (explicitAbsolute) {
      const versionSeed =
        memory?.versionNumber ??
        memory?.raw?.meta?.current_version ??
        memory?.raw?.version_number ??
        memory?.createdAt ??
        "1";

      return `${explicitAbsolute}${explicitAbsolute.includes("?") ? "&" : "?"}v=${encodeURIComponent(
        String(versionSeed)
      )}`;
    }

    const authorId = memory?.authorId ?? memory?.raw?.author_id ?? null;
    const memoryId = memory?.id ?? memory?.raw?.memory_id ?? memoryIdNum ?? null;

    if (authorId != null && memoryId != null) {
      return `${getApiBaseUrlAbsolute()}/cdn/memories/${authorId}/${memoryId}?v=${encodeURIComponent(
        String(
          memory?.versionNumber ??
            memory?.raw?.meta?.current_version ??
            memory?.raw?.version_number ??
            memory?.createdAt ??
            "1"
        )
      )}`;
    }

    return "";
  }, [memory, memoryIdNum]);

  useEffect(() => {
    if (!selectedAudio) {
      setTranscriptionRawDraft("");
      setTranscriptionValidatedDraft("");
      setTranscriptionRefinedDraft("");
      return;
    }

    setTranscriptionRawDraft(selectedAudio.transcription_raw ?? "");
    setTranscriptionValidatedDraft(
      selectedAudio.transcription_validated ?? selectedAudio.transcription_raw ?? ""
    );
    setTranscriptionRefinedDraft(
      selectedAudio.transcription_refined ??
        selectedAudio.transcription_validated ??
        selectedAudio.transcription_raw ??
        ""
    );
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
    void loadAudio();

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
  }, [memoryIdNum, token, hardLogout, loadDetail, loadPublication, loadVersions, loadAudio]);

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

  return (
    <div style={{ minHeight: "100vh", background: t.pageBg, color: t.text }}>
      <QuotaModal
        open={quotaModalOpen}
        type={quotaModalType}
        detail={quotaModalDetail}
        onClose={closeQuotaModal}
      />

      {isImageModalOpen && memoryPhotoSrc ? (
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
              width: "min(1200px, 100%)",
              maxHeight: "calc(100vh - 48px)",
              display: "grid",
              gap: 14,
            }}
          >
            <div
              style={{
                borderRadius: 24,
                overflow: "hidden",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.12)",
                boxShadow: "0 30px 70px rgba(0,0,0,0.35)",
              }}
            >
              <img
                src={memoryPhotoSrc}
                alt={memory?.title || `Memória ${String(memory?.id ?? "")}`}
                style={{
                  display: "block",
                  width: "100%",
                  height: "auto",
                  maxHeight: "calc(100vh - 140px)",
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
          maxWidth: "none",
          margin: 0,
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
        </div>

        {(loadingDetail || loadingVersions || loadingPublication) && <p style={{ color: t.text2 }}>Carregando...</p>}
        {errorDetail && <p style={{ color: t.errText }}>{errorDetail}</p>}
        {!errorDetail && !loadingDetail && !memory && <p style={{ color: t.text2 }}>Memória não encontrada.</p>}

        {memory && (
          <>
            {!editing ? (
              <section
                style={{
                  ...card,
                  marginTop: 8,
                  border: `1px solid ${t.borderSoft}`,
                  background: t.surface,
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isMobileLayout
                      ? "1fr"
                      : isTabletLayout
                        ? "minmax(230px, 280px) minmax(0, 1fr)"
                        : "minmax(240px, 300px) minmax(0, 1fr)",
                    gap: 0,
                  }}
                >
                  <div
                    style={{
                      position: "relative",
                      minHeight: isMobileLayout ? "auto" : 420,
                      background: `${t.heroGlow}, ${t.imageBackdrop}`,
                      borderRight: isMobileLayout ? "none" : `1px solid ${t.borderSoft}`,
                      borderBottom: isMobileLayout ? `1px solid ${t.borderSoft}` : "none",
                      padding: isMobileLayout ? 12 : 14,
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "flex-start",
                    }}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setHeroImageHover(true)}
                      onMouseLeave={() => setHeroImageHover(false)}
                      onFocus={() => setHeroImageHover(true)}
                      onBlur={() => setHeroImageHover(false)}
                      onClick={() => memoryPhotoSrc && setIsImageModalOpen(true)}
                      disabled={!memoryPhotoSrc}
                      style={{
                        width: "100%",
                        maxWidth: isMobileLayout ? "100%" : 286,
                        minHeight: isMobileLayout ? 260 : 348,
                        maxHeight: isMobileLayout ? 300 : 404,
                        border: "none",
                        borderRadius: 20,
                        background: t.surface,
                        padding: 0,
                        overflow: "hidden",
                        position: "relative",
                        cursor: memoryPhotoSrc ? "zoom-in" : "default",
                        boxShadow: heroImageHover
                          ? "0 24px 48px rgba(15,23,42,0.12)"
                          : "0 14px 28px rgba(15,23,42,0.08)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transform: heroImageHover ? "translateY(-1px)" : "translateY(0)",
                        transition: "transform 180ms ease, box-shadow 180ms ease",
                      }}
                      aria-label="Ampliar imagem da memória"
                      title={memoryPhotoSrc ? "Clique para ampliar" : "Imagem indisponível"}
                    >
                      {memoryPhotoSrc ? (
                        <img
                          src={memoryPhotoSrc}
                          alt={memory.title || `Memória ${String(memory.id ?? "")}`}
                          style={{
                            display: "block",
                            width: "100%",
                            height: "100%",
                            minHeight: isMobileLayout ? 260 : 348,
                            maxHeight: isMobileLayout ? 300 : 404,
                            objectFit: "contain",
                            background: t.surface,
                            transform: heroImageHover ? "scale(1.02)" : "scale(1)",
                            transition: "transform 180ms ease",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            padding: 24,
                            textAlign: "center",
                            color: t.text2,
                            display: "grid",
                            gap: 8,
                          }}
                        >
                          <div style={{ fontSize: 42 }}>🖼️</div>
                          <strong style={{ color: t.text }}>Sem imagem</strong>
                          <span style={{ fontSize: 13 }}>Adicione uma foto para dar mais presença visual a esta memória.</span>
                        </div>
                      )}
                    </button>
                  </div>

                  <div
                    style={{
                      padding: isMobileLayout ? "18px 16px" : "24px 24px 20px",
                      display: "grid",
                      gap: 18,
                      alignContent: "start",
                      minWidth: 0,
                    }}
                  >
                    <div style={{ display: "grid", gap: 8 }}>
                      <h1
                        style={{
                          margin: 0,
                          fontSize: isMobileLayout ? "clamp(32px, 9vw, 42px)" : "clamp(44px, 4vw, 62px)",
                          lineHeight: 0.98,
                          fontWeight: 950,
                          letterSpacing: "-0.03em",
                          maxWidth: 860,
                        }}
                      >
                        {memory.title || "(sem título)"}
                      </h1>

                      <div
                        style={{
                          display: "flex",
                          gap: 10,
                          flexWrap: "wrap",
                          alignItems: "center",
                          color: t.text2,
                          fontSize: 13,
                          fontWeight: 800,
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
                        borderTop: `1px solid ${t.borderSoft}`,
                        paddingTop: 16,
                        display: "grid",
                        gap: 10,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 900,
                          letterSpacing: "0.14em",
                          color: t.text2,
                          textTransform: "uppercase",
                        }}
                      >
                        Conteúdo completo
                      </div>

                      <div
                        style={{
                          border: `1px solid ${t.borderSoft}`,
                          borderRadius: 22,
                          background: t.surface,
                          padding: isMobileLayout ? "16px 16px" : "18px 20px",
                          fontSize: 16,
                          lineHeight: 1.78,
                          whiteSpace: "pre-wrap",
                          color: t.text,
                        }}
                      >
                        {String(memory.content || "").trim() || "Esta memória ainda não possui conteúdo."}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: 10,
                        flexWrap: "wrap",
                        alignItems: "center",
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
                          {publishingMemory ? "Publicando..." : "Publicar memória"}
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
                          {unpublishingMemory ? "Despublicando..." : "Despublicar"}
                        </button>
                      )}

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setShowVersions((v) => !v)}
                          style={ghostBtn}
                        >
                          {showVersions ? "Ocultar versões" : "Exibir versões"}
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
                    <h2 style={{ fontSize: 30, lineHeight: 1.1, fontWeight: 900, margin: 0 }}>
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
                          Fase da vida (opcional)
                        </div>
                        <select
                          value={draftLifePhase}
                          onChange={(e) => setDraftLifePhase(e.target.value)}
                          disabled={savingEdit || uploadingPhoto}
                          style={{ ...input, cursor: savingEdit || uploadingPhoto ? "not-allowed" : "pointer" }}
                          aria-label="Selecionar fase da vida"
                        >
                          {LIFE_PHASES.map((p) => (
                            <option key={p.value} value={p.value}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>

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
                        <textarea
                          value={draftContent}
                          onChange={(e) => setDraftContent(e.target.value)}
                          placeholder="Conte esta memória..."
                          style={textarea}
                          disabled={savingEdit || uploadingPhoto}
                        />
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

                            try {
                              const img = new Image();
                              const reader = new FileReader();

                              reader.onload = () => {
                                img.src = reader.result as string;
                              };

                              img.onload = () => {
                                const targetW = 1200;
                                const targetH = 900;

                                const canvas = document.createElement("canvas");
                                const ctx = canvas.getContext("2d");
                                if (!ctx) {
                                  setErrorEdit("Não foi possível preparar a foto.");
                                  return;
                                }

                                canvas.width = targetW;
                                canvas.height = targetH;

                                ctx.fillStyle = "#f6f7fb";
                                ctx.fillRect(0, 0, targetW, targetH);

                                const imgRatio = img.width / img.height;
                                const mime = String(file.type || "").toLowerCase();
                                const fileName = String(file.name || "").toLowerCase();

                                const looksLikeLogo =
                                  mime.includes("png") ||
                                  fileName.endsWith(".png") ||
                                  imgRatio < 0.9 ||
                                  imgRatio > 1.8;

                                if (looksLikeLogo) {
                                  const ratio = Math.min(targetW / img.width, targetH / img.height) * 0.9;
                                  const newW = img.width * ratio;
                                  const newH = img.height * ratio;
                                  const x = (targetW - newW) / 2;
                                  const y = (targetH - newH) / 2;

                                  ctx.drawImage(img, x, y, newW, newH);
                                } else {
                                  const ratio = Math.max(targetW / img.width, targetH / img.height);
                                  const drawW = img.width * ratio;
                                  const drawH = img.height * ratio;
                                  const x = (targetW - drawW) / 2;
                                  const y = (targetH - drawH) / 2;

                                  ctx.drawImage(img, x, y, drawW, drawH);
                                }

                                canvas.toBlob(
                                  (blob) => {
                                    if (!blob) {
                                      setErrorEdit("Não foi possível gerar a foto tratada.");
                                      return;
                                    }

                                    const newFile = new File([blob], "memory.jpg", {
                                      type: "image/jpeg",
                                    });

                                    setEditPhotoFile(newFile);

                                    if (editPhotoPreviewUrl?.startsWith("blob:")) {
                                      URL.revokeObjectURL(editPhotoPreviewUrl);
                                    }

                                    setEditPhotoPreviewUrl(URL.createObjectURL(newFile));
                                  },
                                  "image/jpeg",
                                  0.9
                                );
                              };

                              img.onerror = () => {
                                setErrorEdit("Arquivo de imagem inválido ou corrompido.");
                              };

                              reader.onerror = () => {
                                setErrorEdit("Não foi possível ler o arquivo da imagem.");
                              };

                              reader.readAsDataURL(file);
                            } catch (err) {
                              console.error("Erro ao processar imagem", err);
                              setErrorEdit("Erro ao processar imagem.");
                            }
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

              {canEdit && showVersions && (
                <section style={card}>
                  <div style={{ padding: 18 }}>
                    <div style={sectionHeader}>
                      <div>
                        <h2 style={{ margin: 0, fontSize: 20 }}>Versões da memória</h2>
                        <div style={subtle}>{loadingVersions ? "Carregando..." : `${versions.length} versão(ões)`}</div>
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
                                style={{ ...versionCard, ...(isHover ? versionCardHover : null) }}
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
                                    <strong>v{v.version_number}</strong>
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
                        <h2 style={{ margin: 0, fontSize: 20 }}>Comparação entre versões</h2>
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
                        <h2 style={{ margin: 0, fontSize: 20 }}>Voz da memória</h2>
                      <div style={subtle}>
                        {loadingAudio ? "Carregando..." : `${audioItems.length} item(ns) de áudio`}
                      </div>
                    </div>
                  </div>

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
                                textAlign: "left",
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
                                  {audioStatusLabel(status)}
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
                                {transcribingAudio ? "Transcrevendo..." : "Transcrever novamente"}
                              </button>
                            </div>
                          </div>

                          <div style={{ display: "grid", gap: 16 }}>
                            <div>
                              <div style={{ ...subtle, marginBottom: 6 }}>Transcrição bruta</div>
                              <textarea
                                value={transcriptionRawDraft}
                                onChange={(e) => setTranscriptionRawDraft(e.target.value)}
                                style={smallTextarea}
                              />
                            </div>

                            <div>
                              <div style={{ ...subtle, marginBottom: 6 }}>Texto validado pelo autor</div>
                              <textarea
                                value={transcriptionValidatedDraft}
                                onChange={(e) => setTranscriptionValidatedDraft(e.target.value)}
                                style={smallTextarea}
                              />
                              <div style={{ marginTop: 10 }}>
                                <button
                                  type="button"
                                  onClick={handleValidateAudio}
                                  disabled={validatingAudio}
                                  style={{
                                    ...ghostBtn,
                                    opacity: validatingAudio ? 0.65 : 1,
                                    cursor: validatingAudio ? "not-allowed" : "pointer",
                                  }}
                                >
                                  {validatingAudio ? "Validando..." : "Salvar validação"}
                                </button>
                              </div>
                            </div>

                            <div>
                              <div style={{ ...subtle, marginBottom: 6 }}>Refino editorial</div>
                              <textarea
                                value={transcriptionRefinedDraft}
                                onChange={(e) => setTranscriptionRefinedDraft(e.target.value)}
                                style={smallTextarea}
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
                                  {refiningAudio ? "Refinando..." : "Gerar refino"}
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
                                  disabled={applyingAudio}
                                  style={{
                                    ...primaryBtn,
                                    opacity: applyingAudio ? 0.65 : 1,
                                    cursor: applyingAudio ? "not-allowed" : "pointer",
                                  }}
                                >
                                  {applyingAudio ? "Aplicando..." : "Aplicar na memória"}
                                </button>
                              </div>
                            </div>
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