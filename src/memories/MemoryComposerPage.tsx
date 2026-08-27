// C:\HDUD_DATA\hdud-web-app\src\memories\MemoryComposerPage.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import EnforcementLimitModal, { type EnforcementLimitKind } from "../components/quota/EnforcementLimitModal";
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


export default function MemoryComposerPage(props: {
  token?: string | null;
  onLogout?: () => void;
}) {
  const navigate = useNavigate();
  const token = useMemo(() => props.token || getTokenFromStorage(), [props.token]);

  const [authorId, setAuthorId] = useState<number | null>(() => getAuthorIdFromStorage());
  const [mode, setMode] = useState<"write" | "voice">("write");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [writtenRefinedTitle, setWrittenRefinedTitle] = useState("");
  const [writtenRefinedContent, setWrittenRefinedContent] = useState("");
  const [writtenRefineProposalId, setWrittenRefineProposalId] = useState<number | null>(null);
  const [writtenRefining, setWrittenRefining] = useState(false);
  const [writtenRefineStatus, setWrittenRefineStatus] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [selectedPhotoFile, setSelectedPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice creation flow
  const [draftMemoryId, setDraftMemoryId] = useState<number | null>(null);
  const [voiceMediaId, setVoiceMediaId] = useState<number | null>(null);
  const [audioUploadFile, setAudioUploadFile] = useState<File | null>(null);
  const [audioDurationInput, setAudioDurationInput] = useState("");
  const [recordedUrl, setRecordedUrl] = useState("");
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingElapsedSeconds, setRecordingElapsedSeconds] = useState(0);
  const [maxAudioSeconds, setMaxAudioSeconds] = useState<number | null>(null);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [enforcementBlock, setEnforcementBlock] = useState<{ kind: EnforcementLimitKind; detail?: string } | null>(null);
  const [transcriptionStatus, setTranscriptionStatus] = useState("pending");
  const [transcriptionRaw, setTranscriptionRaw] = useState("");
  const [transcriptionValidated, setTranscriptionValidated] = useState("");
  const [transcriptionRefined, setTranscriptionRefined] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingMimeTypeRef = useRef<string>("audio/webm");
  const pollRunRef = useRef(0);
  const finalizedVoiceRef = useRef(false);
  const draftMemoryIdRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingAutoStoppedRef = useRef(false);

  function formatRecordingTime(totalSeconds: number) {
    const safe = Math.max(0, Math.trunc(totalSeconds || 0));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function clearRecordingTimer() {
    if (recordingTimerRef.current != null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    recordingStartedAtRef.current = null;
  }

  async function loadAudioPlanLimit() {
    if (!token) return;
    try {
      const payload = await requestJson("GET", "/me/usage");
      const seconds = Number(payload?.plan?.max_audio_seconds);
      setMaxAudioSeconds(Number.isFinite(seconds) && seconds > 0 ? Math.trunc(seconds) : null);
    } catch {
      // O backend continua sendo a autoridade do enforcement.
      setMaxAudioSeconds(null);
    }
  }

  function quotaKindFromAudioError(err: any): EnforcementLimitKind | null {
    const payload: any = err?.payload || {};
    const raw = `${payload?.reason_code || ""} ${payload?.code || ""} ${payload?.error_code || ""} ${payload?.type || ""} ${err?.message || ""} ${payload?.detail || ""} ${payload?.error || ""}`.toUpperCase();

    if (
      raw.includes("PLAN_AUDIO_LIMIT_EXCEEDED") ||
      raw.includes("AUDIO_LIMIT") ||
      raw.includes("LIMITE POR ÁUDIO") ||
      raw.includes("LIMITE POR AUDIO") ||
      raw.includes("POR GRAVAÇÃO") ||
      raw.includes("POR GRAVACAO")
    ) return "AUDIO_PER_FILE";

    if (
      raw.includes("PLAN_MONTHLY_LIMIT_EXCEEDED") ||
      raw.includes("PLAN_MONTHLY_QUOTA_EXCEEDED") ||
      raw.includes("AUDIO_TRANSCRIPTION_SECONDS") ||
      raw.includes("FRANQUIA") ||
      raw.includes("SALDO")
    ) return "AUDIO_MONTHLY";

    return null;
  }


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

  useEffect(() => {
    if (token && mode === "voice") void loadAudioPlanLimit();
  }, [token, mode]);

  useEffect(() => {
    return () => {
      pollRunRef.current += 1;
      clearRecordingTimer();
      try {
        recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      } catch {}
      if (photoPreviewUrl.startsWith("blob:")) URL.revokeObjectURL(photoPreviewUrl);
      if (recordedUrl.startsWith("blob:")) URL.revokeObjectURL(recordedUrl);
    };
  }, [photoPreviewUrl, recordedUrl]);


  async function requestJson(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    body?: any
  ) {
    if (!token) throw new Error("Sessão expirada. Faça login novamente.");

    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });

    const raw = await res.text();
    let payload: any = null;
    try {
      payload = raw ? JSON.parse(raw) : null;
    } catch {
      payload = raw ? { raw } : null;
    }

    if (!res.ok) {
      const err: any = new Error(payload?.detail || payload?.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }

    return payload;
  }


  async function uploadMemoryPhoto(memoryId: number, file: File) {
    if (!token) throw new Error("Sessão expirada. Faça login novamente.");

    const fd = new FormData();
    fd.append("file", file);

    const res = await fetch(`${API_BASE}/memory/${memoryId}/photo`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });

    const raw = await res.text();
    let payload: any = null;
    try {
      payload = raw ? JSON.parse(raw) : null;
    } catch {
      payload = raw ? { raw } : null;
    }

    if (!res.ok) throw new Error(payload?.detail || payload?.error || `HTTP ${res.status}`);
    return payload;
  }

  async function uploadMemoryAudio(memoryId: number, file: File, durationSeconds: number) {
    if (!token) throw new Error("Sessão expirada. Faça login novamente.");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("is_primary", "true");
    fd.append("duration_seconds", String(Math.trunc(durationSeconds)));

    const res = await fetch(`${API_BASE}/memory/${memoryId}/audio`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });

    const raw = await res.text();
    let payload: any = null;
    try {
      payload = raw ? JSON.parse(raw) : null;
    } catch {
      payload = raw ? { raw } : null;
    }

    if (!res.ok) throw new Error(payload?.detail || payload?.error || `HTTP ${res.status}`);
    return payload;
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
          audio.removeAttribute("src");
          try { audio.load(); } catch {}
          URL.revokeObjectURL(url);
          resolve(value);
        };

        audio.preload = "metadata";
        audio.onloadedmetadata = () => {
          const duration = Number(audio.duration);
          finish(Number.isFinite(duration) && duration > 0 ? Math.round(duration) : null);
        };
        audio.onerror = () => finish(null);
        audio.src = url;
      } catch {
        resolve(null);
      }
    });
  }

  async function resolveAudioDurationSeconds(file: File | null): Promise<number | null> {
    const typed = Number(audioDurationInput);
    if (Number.isFinite(typed) && typed > 0) return Math.trunc(typed);
    if (!file) return null;
    return getAudioDurationFromFile(file);
  }

  function stopRecordingStream() {
    try {
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
    } catch {}
    recordingStreamRef.current = null;
  }

  async function startRecording() {
    try {
      setVoiceError(null);
      setVoiceStatus(null);
      setRecordingElapsedSeconds(0);
      recordingAutoStoppedRef.current = false;

      if (recordedUrl.startsWith("blob:")) URL.revokeObjectURL(recordedUrl);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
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
        mimeCandidates.find((mime) => {
          try {
            return typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime);
          } catch {
            return false;
          }
        }) || "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType: selectedMime });
      recordingMimeTypeRef.current = recorder.mimeType || selectedMime;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) recordingChunksRef.current.push(event.data);
      };

      recorder.onerror = () => {
        setVoiceError("Erro durante a gravação do áudio.");
        clearRecordingTimer();
        stopRecordingStream();
        setIsRecording(false);
      };

      recorder.onstop = () => {
        clearRecordingTimer();
        try {
          const chunks = recordingChunksRef.current.filter((chunk) => chunk && chunk.size > 0);
          if (!chunks.length) {
            setVoiceError("Gravação vazia. Tente novamente.");
            return;
          }

          const finalMime =
            chunks.find((chunk) => chunk.type)?.type ||
            recorder.mimeType ||
            recordingMimeTypeRef.current ||
            "audio/webm";

          const blob = new Blob(chunks, { type: finalMime });
          const extension = finalMime.includes("ogg")
            ? "ogg"
            : finalMime.includes("mp4")
              ? "mp4"
              : "webm";

          const file = new File([blob], `memoria-narrada.${extension}`, {
            type: finalMime,
            lastModified: Date.now(),
          });

          const url = URL.createObjectURL(blob);
          setRecordedBlob(blob);
          setRecordedUrl(url);
          setAudioUploadFile(file);

          void getAudioDurationFromFile(file).then((seconds) => {
            setAudioDurationInput(seconds && seconds > 0 ? String(seconds) : "");
          });

          setVoiceStatus(
            recordingAutoStoppedRef.current
              ? `Limite de ${formatRecordingTime(maxAudioSeconds || 0)} do seu plano atingido. O áudio foi encerrado automaticamente e está pronto para revisão.`
              : "Áudio gravado. Você pode ouvi-lo antes de iniciar a transcrição."
          );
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
      recordingStartedAtRef.current = Date.now();
      setIsRecording(true);

      recordingTimerRef.current = window.setInterval(() => {
        const startedAt = recordingStartedAtRef.current;
        if (!startedAt) return;

        const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
        setRecordingElapsedSeconds(elapsed);

        if (maxAudioSeconds && elapsed >= maxAudioSeconds) {
          recordingAutoStoppedRef.current = true;
          setRecordingElapsedSeconds(maxAudioSeconds);
          const activeRecorder = mediaRecorderRef.current;
          if (activeRecorder?.state === "recording") {
            try { activeRecorder.requestData(); } catch {}
            try { activeRecorder.stop(); } catch {}
          }
        }
      }, 250);
    } catch {
      setVoiceError("Não foi possível acessar o microfone.");
      clearRecordingTimer();
      stopRecordingStream();
      setIsRecording(false);
    }
  }

  function stopRecording() {
    const recorder = mediaRecorderRef.current;
    if (!recorder) {
      clearRecordingTimer();
      stopRecordingStream();
      setIsRecording(false);
      return;
    }

    try {
      if (recorder.state === "recording") {
        try { recorder.requestData(); } catch {}
        recorder.stop();
      }
    } catch {
      setVoiceError("Não foi possível finalizar a gravação.");
      stopRecordingStream();
      setIsRecording(false);
    }
  }

  async function ensureWrittenDraftMemory() {
    if (draftMemoryId) {
      await requestJson("PUT", `/memory/${draftMemoryId}`, {
        title: title.trim() ? title.trim() : null,
        content: content.trim(),
      });
      return draftMemoryId;
    }

    if (!authorId || !Number.isFinite(authorId)) throw new Error("author_id ausente.");
    if (!content.trim()) throw new Error("Conteúdo é obrigatório.");

    const created: any = await api("POST", `/memory`, token || "", {
      author_id: authorId,
      title: title.trim() ? title.trim() : null,
      content: content.trim(),
    });

    const memoryId =
      Number(created?.memory_id) ||
      Number(created?.memory?.memory_id) ||
      Number(created?.id);

    if (!Number.isFinite(memoryId) || memoryId <= 0) {
      throw new Error("Não foi possível preparar a memória para o refino editorial.");
    }

    setDraftMemoryId(memoryId);
    return memoryId;
  }

  async function refineWrittenMemory() {
    setError(null);
    setWrittenRefineStatus(null);

    if (!content.trim()) {
      setError("Escreva a memória antes de pedir o refino editorial.");
      return;
    }

    setWrittenRefining(true);
    try {
      const memoryId = await ensureWrittenDraftMemory();
      const payload = await requestJson("POST", `/memory/${memoryId}/editorial-suggestion`, {
        title: title.trim() ? title.trim() : null,
        content: content.trim(),
        language: "pt-BR",
        intensity: 7,
      });

      setWrittenRefinedTitle(String(payload?.suggestion?.title || title || ""));
      setWrittenRefinedContent(String(payload?.suggestion?.content || content || ""));
      setWrittenRefineProposalId(
        Number.isFinite(Number(payload?.proposal_id)) && Number(payload?.proposal_id) > 0
          ? Number(payload.proposal_id)
          : null
      );
      setWrittenRefineStatus("Refino editorial pronto. Você continua no controle: revise o resultado ou salve seu texto original.");
    } catch (e: any) {
      if (e?.status === 401) {
        setError("Sessão expirada. Faça login novamente.");
        hardLogout();
      } else {
        setError(e?.message || "Não foi possível gerar o refino editorial.");
      }
    } finally {
      setWrittenRefining(false);
    }
  }

  async function createWrittenMemory(useRefined = false) {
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

    const finalContent = useRefined && writtenRefinedContent.trim()
      ? writtenRefinedContent.trim()
      : content.trim();
    const finalTitle = useRefined && writtenRefinedTitle.trim()
      ? writtenRefinedTitle.trim()
      : title.trim();

    if (!finalContent) {
      setError("Conteúdo é obrigatório.");
      return;
    }

    setCreating(true);
    try {
      let memoryId = draftMemoryId;

      if (memoryId) {
        if (useRefined && writtenRefinedContent.trim()) {
          if (!writtenRefineProposalId) {
            throw new Error("Proposta editorial sem identificador de proveniência.");
          }
          await requestJson("POST", `/memory/${memoryId}/editorial-apply`, {
            proposal_id: writtenRefineProposalId,
            title: finalTitle || null,
            content: finalContent,
          });
        } else {
          await requestJson("PUT", `/memory/${memoryId}`, {
            title: finalTitle || null,
            content: finalContent,
          });
        }
      } else {
        const created: any = await api("POST", `/memory`, token, {
          author_id: authorId,
          title: finalTitle || null,
          content: finalContent,
        });

        memoryId =
          Number(created?.memory_id) ||
          Number(created?.memory?.memory_id) ||
          Number(created?.id);
      }

      if (!Number.isFinite(memoryId) || Number(memoryId) <= 0) {
        throw new Error("A memória foi criada sem identificador válido.");
      }

      if (selectedPhotoFile) {
        setUploadingPhoto(true);
        await uploadMemoryPhoto(Number(memoryId), selectedPhotoFile);
      }

      finalizedVoiceRef.current = true;
      navigate("/memories", { replace: true });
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

  async function ensureNarratedDraftMemory() {
    if (draftMemoryId) return draftMemoryId;
    if (!authorId || !Number.isFinite(authorId)) throw new Error("author_id ausente.");

    // O pipeline atual de mídia exige memory_id. Criamos um rascunho editorial
    // somente no momento em que o autor decide processar o áudio; se cancelar,
    // esse rascunho é removido logicamente.
    const created: any = await api("POST", `/memory`, token || "", {
      author_id: authorId,
      title: title.trim() ? title.trim() : "Memória narrada",
      content: "Memória narrada em construção.",
    });

    const memoryId =
      Number(created?.memory_id) ||
      Number(created?.memory?.memory_id) ||
      Number(created?.id);

    if (!Number.isFinite(memoryId) || memoryId <= 0) {
      throw new Error("Não foi possível preparar o rascunho da memória narrada.");
    }

    draftMemoryIdRef.current = memoryId;
    setDraftMemoryId(memoryId);
    return memoryId;
  }

  async function discardNarratedDraftMemory(memoryId?: number | null) {
    const id = Number(memoryId ?? draftMemoryIdRef.current ?? draftMemoryId);
    if (!Number.isFinite(id) || id <= 0 || finalizedVoiceRef.current) return;

    await requestJson("DELETE", `/memories/${id}`);

    if (draftMemoryIdRef.current === id) draftMemoryIdRef.current = null;
    setDraftMemoryId((current) => (current === id ? null : current));
    setVoiceMediaId(null);
    setTranscriptionRaw("");
    setTranscriptionValidated("");
    setTranscriptionRefined("");
    setTranscriptionStatus("pending");
  }

  async function waitForTranscription(memoryId: number, mediaId: number) {
    const run = ++pollRunRef.current;

    for (let i = 0; i < 240; i += 1) {
      if (pollRunRef.current !== run) return;

      await new Promise((resolve) => setTimeout(resolve, 2500));
      if (pollRunRef.current !== run) return;

      const payload = await requestJson("GET", `/memory/${memoryId}/audio/${mediaId}`);
      const media = payload?.media || payload;
      const status = String(media?.transcription_status || "").trim().toLowerCase();
      setTranscriptionStatus(status || "processing");
      setTranscriptionRaw(String(media?.transcription_raw || ""));
      setTranscriptionValidated(String(media?.transcription_validated || ""));
      setTranscriptionRefined(String(media?.transcription_refined || ""));

      if (["transcribed", "validated", "refined", "approved", "done"].includes(status)) {
        setVoiceStatus("Primeira transcrição pronta. Revise o texto antes de continuar.");
        return;
      }

      if (status === "failed") throw new Error("A transcrição falhou no processamento.");
    }

    setVoiceStatus("A transcrição continua em processamento. Permaneça nesta tela.");
  }

  async function processVoiceAudio() {
    setVoiceError(null);
    setVoiceStatus(null);

    if (!audioUploadFile) {
      setVoiceError("Grave um áudio ou selecione um arquivo antes de continuar.");
      return;
    }

    setVoiceBusy(true);
    let attemptMemoryId: number | null = null;
    try {
      const duration = await resolveAudioDurationSeconds(audioUploadFile);
      if (!duration || duration <= 0) {
        throw new Error("Não foi possível identificar a duração do áudio.");
      }

      const memoryId = await ensureNarratedDraftMemory();
      attemptMemoryId = memoryId;
      const uploadPayload = await uploadMemoryAudio(memoryId, audioUploadFile, duration);
      const mediaId = Number(uploadPayload?.media?.media_id || uploadPayload?.media_id);

      if (!Number.isFinite(mediaId) || mediaId <= 0) {
        throw new Error("O áudio foi enviado sem identificador de mídia válido.");
      }

      setVoiceMediaId(mediaId);
      setTranscriptionStatus("processing");
      setTranscriptionRaw("");
      setTranscriptionValidated("");
      setTranscriptionRefined("");
      setVoiceStatus("Áudio recebido. Transcrevendo sua memória...");

      await requestJson("POST", `/memory/${memoryId}/audio/${mediaId}/transcribe`, {
        audio_seconds: duration,
      });

      await waitForTranscription(memoryId, mediaId);
    } catch (e: any) {
      const kind = quotaKindFromAudioError(e);
      if (kind) {
        // Quota negada = tentativa abortada. O rascunho técnico criado apenas
        // para suportar o pipeline de mídia não pode virar uma memória do acervo.
        try {
          await discardNarratedDraftMemory(attemptMemoryId);
        } catch (cleanupError: any) {
          console.error("[memory/voice] Falha ao descartar rascunho após bloqueio de quota:", cleanupError);
          setVoiceError(
            cleanupError?.message ||
              "A operação foi bloqueada pela franquia, mas não foi possível remover o rascunho técnico. Tente cancelar novamente antes de sair."
          );
          return;
        }
        setVoiceError(null);
        setVoiceStatus(null);
        setEnforcementBlock({ kind });
      } else {
        setVoiceError(e?.message || "Não foi possível processar o áudio.");
      }
    } finally {
      setVoiceBusy(false);
    }
  }

  async function validateVoiceText() {
    if (!draftMemoryId || !voiceMediaId) return;
    if (!transcriptionValidated.trim()) {
      setVoiceError("Revise o texto antes de validar.");
      return;
    }

    setVoiceBusy(true);
    setVoiceError(null);
    try {
      const payload = await requestJson(
        "PUT",
        `/memory/${draftMemoryId}/audio/${voiceMediaId}/validate`,
        { transcription_validated: transcriptionValidated.trim() }
      );
      const media = payload?.media || payload;
      setTranscriptionValidated(String(media?.transcription_validated || transcriptionValidated));
      setTranscriptionStatus(String(media?.transcription_status || "validated"));
      setVoiceStatus("Revisão do autor salva.");
    } catch (e: any) {
      setVoiceError(e?.message || "Não foi possível validar a transcrição.");
    } finally {
      setVoiceBusy(false);
    }
  }

  async function refineVoiceText() {
    if (!draftMemoryId || !voiceMediaId) return;

    const source = transcriptionValidated.trim() || transcriptionRaw.trim();
    if (!source) {
      setVoiceError("Não há texto validado para refinar.");
      return;
    }

    setVoiceBusy(true);
    setVoiceError(null);
    try {
      const payload = await requestJson(
        "POST",
        `/memory/${draftMemoryId}/audio/${voiceMediaId}/refine`,
        { source_text: source, language: "pt-BR" }
      );
      const media = payload?.media || payload;
      setTranscriptionRefined(String(media?.transcription_refined || ""));
      setTranscriptionStatus(String(media?.transcription_status || "refined"));
      setVoiceStatus("Refino editorial pronto. Revise o resultado e salve a memória.");
    } catch (e: any) {
      setVoiceError(e?.message || "Não foi possível gerar o refino editorial.");
    } finally {
      setVoiceBusy(false);
    }
  }

  async function finalizeVoiceMemory() {
    if (!draftMemoryId || !voiceMediaId || !transcriptionRefined.trim()) return;

    setCreating(true);
    setVoiceBusy(true);
    setVoiceError(null);

    try {
      // Mantém o título escolhido no Composer antes da aplicação do conteúdo final.
      await requestJson("PUT", `/memory/${draftMemoryId}`, {
        title: title.trim() ? title.trim() : "Memória narrada",
        content: "Memória narrada em construção.",
      });

      await requestJson(
        "POST",
        `/memory/${draftMemoryId}/audio/${voiceMediaId}/apply`,
        { mode: "replace_memory_content" }
      );

      if (selectedPhotoFile) {
        setUploadingPhoto(true);
        await uploadMemoryPhoto(draftMemoryId, selectedPhotoFile);
      }

      finalizedVoiceRef.current = true;
      setVoiceStatus("Memória narrada salva com sucesso.");
      navigate("/memories", { replace: true });
    } catch (e: any) {
      setVoiceError(e?.message || "Não foi possível salvar a memória narrada.");
    } finally {
      setCreating(false);
      setVoiceBusy(false);
      setUploadingPhoto(false);
    }
  }

  async function cancelComposer() {
    pollRunRef.current += 1;
    stopRecording();
    setVoiceError(null);

    const pendingDraftId = draftMemoryIdRef.current ?? draftMemoryId;
    if (pendingDraftId && !finalizedVoiceRef.current) {
      try {
        await discardNarratedDraftMemory(pendingDraftId);
      } catch (e: any) {
        setVoiceError(
          e?.message ||
            "Não foi possível cancelar esta tentativa agora. A memória provisória foi mantida para evitar perda de controle do rascunho."
        );
        return;
      }
    }

    navigate("/memories", { replace: true });
  }

  async function changeMode(next: "write" | "voice") {
    if (next === mode) return;

    if (draftMemoryId && !finalizedVoiceRef.current) {
      const ok = window.confirm(
        "A tentativa narrada atual será descartada. Deseja continuar?"
      );
      if (!ok) return;

      try {
        await discardNarratedDraftMemory(draftMemoryIdRef.current ?? draftMemoryId);
      } catch (e: any) {
        setVoiceError(
          e?.message ||
            "Não foi possível descartar a tentativa narrada. O modo atual foi mantido para evitar deixar uma memória provisória no acervo."
        );
        return;
      }
    }

    setMode(next);
    setError(null);
    setVoiceError(null);
    setVoiceStatus(null);
  }

  function onPhotoChange(file: File | null) {
    setSelectedPhotoFile(file);
    if (photoPreviewUrl.startsWith("blob:")) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoPreviewUrl(file ? URL.createObjectURL(file) : "");
  }

  const hasRaw = !!transcriptionRaw.trim();
  const hasValidated =
    transcriptionStatus === "validated" ||
    transcriptionStatus === "refined" ||
    transcriptionStatus === "approved";
  const hasRefined =
    transcriptionStatus === "refined" ||
    transcriptionStatus === "approved";

  const disabledAll = creating || uploadingPhoto || voiceBusy || isRecording || writtenRefining;

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid var(--hdud-border)",
    borderRadius: 14,
    background: "var(--hdud-surface)",
    color: "var(--hdud-text)",
    padding: "13px 15px",
    font: "inherit",
  };

  const stepStyle = (active: boolean): React.CSSProperties => ({
    border: `1px solid ${active ? "var(--hdud-accent-border)" : "var(--hdud-border)"}`,
    borderRadius: 16,
    padding: 16,
    background: active
      ? "color-mix(in srgb, var(--hdud-accent-bg) 28%, var(--hdud-surface))"
      : "var(--hdud-surface)",
    display: "grid",
    gap: 10,
  });

  return (
    <EditorialWorkspace maxWidth={980}>
      <EditorialHero
        eyebrow="Memórias"
        title="Nova memória"
        subtitle="Uma lembrança pode nascer escrita ou falada. Escolha o jeito mais natural para você."
        actions={
          <EditorialToolbar align="right" style={{ width: "auto" }}>
            <EditorialButton onClick={() => void cancelComposer()} disabled={disabledAll}>
              Cancelar
            </EditorialButton>
            {mode === "write" ? (
              <EditorialButton
                variant="primary"
                onClick={() => void createWrittenMemory(false)}
                disabled={creating || uploadingPhoto || !content.trim()}
              >
                {creating || uploadingPhoto ? "Salvando..." : "Salvar memória"}
              </EditorialButton>
            ) : hasRefined ? (
              <EditorialButton
                variant="primary"
                onClick={() => void finalizeVoiceMemory()}
                disabled={disabledAll || !transcriptionRefined.trim()}
              >
                {creating || uploadingPhoto ? "Salvando..." : "Salvar memória"}
              </EditorialButton>
            ) : null}
          </EditorialToolbar>
        }
      />

      {error ? (
        <EditorialPanel variant="soft" style={{ borderColor: "var(--hdud-warn-border)" }}>
          <div style={{ color: "var(--hdud-text)", fontWeight: 850, whiteSpace: "pre-wrap" }}>
            {error}
          </div>
        </EditorialPanel>
      ) : null}

      <EditorialSection
        title="Como esta memória vai nascer?"
        subtitle="Você pode escrever normalmente ou narrar. O restante da experiência permanece editorial."
      >
        <EditorialPanel variant="soft">
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <EditorialButton
              variant={mode === "write" ? "primary" : undefined}
              onClick={() => void changeMode("write")}
              disabled={disabledAll}
            >
              ✍️ Escrever memória
            </EditorialButton>
            <EditorialButton
              variant={mode === "voice" ? "primary" : undefined}
              onClick={() => void changeMode("voice")}
              disabled={disabledAll}
            >
              🎙️ Gravar memória
            </EditorialButton>
          </div>
        </EditorialPanel>
      </EditorialSection>

      <EditorialSection
        title="A lembrança"
        subtitle={
          mode === "write"
            ? "Escreva como você se lembra. A forma pode ser lapidada depois."
            : "Fale primeiro. A HDUD transcreve, você revisa e a IA faz o refino editorial."
        }
      >
        <EditorialCanvas
          title={mode === "write" ? "Conte o que aconteceu" : "Conte com a sua voz"}
          subtitle="Não precisa estar perfeito. Precisa ser seu."
        >
      <EnforcementLimitModal open={!!enforcementBlock} kind={enforcementBlock?.kind} detail={enforcementBlock?.detail} onAcknowledge={() => navigate("/memories", { replace: true })} onViewPlan={() => navigate("/plans")} />
          <div style={{ display: "grid", gap: 16 }}>
            <label style={{ display: "grid", gap: 7, fontWeight: 850 }}>
              Título
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Dê um nome a esta lembrança"
                style={inputStyle}
                disabled={disabledAll}
              />
            </label>

            {mode === "write" ? (
              <div style={{ display: "grid", gap: 14 }}>
                <label style={{ display: "grid", gap: 7, fontWeight: 850 }}>
                  Conte sua lembrança
                  <textarea
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      setWrittenRefinedContent("");
                      setWrittenRefinedTitle("");
                      setWrittenRefineStatus(null);
                    }}
                    placeholder="Escreva como você se lembra..."
                    rows={12}
                    style={{ ...inputStyle, resize: "vertical", lineHeight: 1.65 }}
                    disabled={disabledAll || writtenRefining}
                  />
                </label>

                <div style={stepStyle(!!content.trim() && !writtenRefinedContent.trim())}>
                  <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: ".10em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>
                    Refino editorial · opcional
                  </div>
                  <div style={{ color: "var(--hdud-muted)", lineHeight: 1.55 }}>
                    A IA corrige português, pontuação, concordância, clareza e fluidez sem inventar fatos nem substituir sua voz.
                  </div>
                  <EditorialButton
                    onClick={() => void refineWrittenMemory()}
                    disabled={disabledAll || writtenRefining || !content.trim()}
                  >
                    {writtenRefining ? "Refinando..." : writtenRefinedContent.trim() ? "Gerar novo refino" : "Refinar texto"}
                  </EditorialButton>
                </div>

                {writtenRefinedContent.trim() ? (
                  <div style={stepStyle(true)}>
                    <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: ".10em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>
                      Sugestão editorial
                    </div>
                    {writtenRefineStatus ? (
                      <div style={{ color: "var(--hdud-muted)", lineHeight: 1.55 }}>{writtenRefineStatus}</div>
                    ) : null}
                    <label style={{ display: "grid", gap: 7, fontWeight: 850 }}>
                      Título sugerido
                      <input
                        value={writtenRefinedTitle}
                        onChange={(e) => setWrittenRefinedTitle(e.target.value)}
                        style={inputStyle}
                        disabled={disabledAll}
                      />
                    </label>
                    <label style={{ display: "grid", gap: 7, fontWeight: 850 }}>
                      Texto refinado
                      <textarea
                        value={writtenRefinedContent}
                        onChange={(e) => setWrittenRefinedContent(e.target.value)}
                        rows={12}
                        style={{ ...inputStyle, resize: "vertical", lineHeight: 1.65 }}
                        disabled={disabledAll}
                      />
                    </label>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <EditorialButton
                        onClick={() => void createWrittenMemory(false)}
                        disabled={disabledAll}
                      >
                        Salvar texto original
                      </EditorialButton>
                      <EditorialButton
                        variant="primary"
                        onClick={() => void createWrittenMemory(true)}
                        disabled={disabledAll || !writtenRefinedContent.trim()}
                      >
                        Salvar versão refinada
                      </EditorialButton>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div style={{ display: "grid", gap: 14 }}>
                {voiceError ? (
                  <div style={{ border: "1px solid var(--hdud-warn-border)", borderRadius: 14, padding: 12, fontWeight: 800 }}>
                    {voiceError}
                  </div>
                ) : null}

                {voiceStatus ? (
                  <div style={{ border: "1px solid var(--hdud-border)", borderRadius: 14, padding: 12, color: "var(--hdud-muted)", fontWeight: 800 }}>
                    {voiceStatus}
                  </div>
                ) : null}

                <div style={stepStyle(!voiceMediaId)}>
                  <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: ".10em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>
                    1 · Narração
                  </div>
                  <div style={{ fontWeight: 900 }}>Grave agora ou envie um áudio existente.</div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {!isRecording ? (
                      <EditorialButton onClick={() => void startRecording()} disabled={voiceBusy || !!voiceMediaId}>
                        🎙️ Gravar áudio
                      </EditorialButton>
                    ) : (
                      <EditorialButton onClick={stopRecording}>⏹️ Parar gravação</EditorialButton>
                    )}
                  </div>

                  {isRecording ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontWeight: 850 }}>
                      <span>Gravando...</span>
                      <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--hdud-text)", fontWeight: 950 }}>
                        {formatRecordingTime(recordingElapsedSeconds)}
                        {maxAudioSeconds ? ` / ${formatRecordingTime(maxAudioSeconds)}` : ""}
                      </span>
                    </div>
                  ) : null}

                  {recordedUrl ? (
                    <audio controls preload="metadata" style={{ width: "100%" }} src={recordedUrl} />
                  ) : null}

                  <input
                    type="file"
                    accept="audio/*"
                    style={inputStyle}
                    disabled={voiceBusy || isRecording || !!voiceMediaId}
                    onChange={async (e) => {
                      const file = e.target.files?.[0] || null;
                      setAudioUploadFile(file);
                      setVoiceError(null);
                      setVoiceStatus(null);

                      if (recordedUrl.startsWith("blob:")) URL.revokeObjectURL(recordedUrl);
                      setRecordedUrl("");
                      setRecordedBlob(null);

                      if (file) {
                        const seconds = await getAudioDurationFromFile(file);
                        setAudioDurationInput(seconds && seconds > 0 ? String(seconds) : "");
                      } else {
                        setAudioDurationInput("");
                      }
                    }}
                  />

                  {audioUploadFile && !voiceMediaId ? (
                    <EditorialButton
                      variant="primary"
                      onClick={() => void processVoiceAudio()}
                      disabled={voiceBusy || isRecording}
                    >
                      {voiceBusy ? "Processando..." : "Transcrever memória"}
                    </EditorialButton>
                  ) : null}
                </div>

                {voiceMediaId ? (
                  <div style={stepStyle(hasRaw && !hasValidated)}>
                    <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: ".10em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>
                      2 · Primeira transcrição da IA
                    </div>
                    <textarea
                      value={transcriptionRaw}
                      readOnly
                      rows={8}
                      placeholder={voiceBusy ? "Transcrevendo..." : "A transcrição aparecerá aqui."}
                      style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                    />
                  </div>
                ) : null}

                {hasRaw ? (
                  <div style={stepStyle(!hasValidated)}>
                    <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: ".10em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>
                      3 · Revisão do autor
                    </div>
                    {!transcriptionValidated.trim() ? (
                      <EditorialButton
                        onClick={() => setTranscriptionValidated(transcriptionRaw)}
                        disabled={voiceBusy}
                      >
                        Usar transcrição como base
                      </EditorialButton>
                    ) : null}
                    <textarea
                      value={transcriptionValidated}
                      onChange={(e) => setTranscriptionValidated(e.target.value)}
                      rows={8}
                      placeholder="Revise o que a IA ouviu. Aqui a palavra final é sua."
                      style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                      disabled={voiceBusy}
                    />
                    <EditorialButton
                      onClick={() => void validateVoiceText()}
                      disabled={voiceBusy || !transcriptionValidated.trim()}
                    >
                      {voiceBusy ? "Salvando revisão..." : hasValidated ? "Salvar nova revisão" : "Validar texto"}
                    </EditorialButton>
                  </div>
                ) : null}

                {hasValidated ? (
                  <div style={stepStyle(!hasRefined)}>
                    <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: ".10em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>
                      4 · Refino editorial
                    </div>
                    <div style={{ color: "var(--hdud-muted)", lineHeight: 1.55 }}>
                      A IA corrige português, clareza e fluidez sem substituir sua voz.
                    </div>
                    <textarea
                      value={transcriptionRefined}
                      readOnly
                      rows={9}
                      placeholder="O refino editorial aparecerá aqui."
                      style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                    />
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <EditorialButton
                        onClick={() => void refineVoiceText()}
                        disabled={voiceBusy}
                      >
                        {voiceBusy ? "Refinando..." : hasRefined ? "Gerar novo refino" : "Gerar refino"}
                      </EditorialButton>
                      {hasRefined ? (
                        <EditorialButton
                          variant="primary"
                          onClick={() => void finalizeVoiceMemory()}
                          disabled={disabledAll || !transcriptionRefined.trim()}
                        >
                          {creating || uploadingPhoto ? "Salvando..." : "Salvar memória"}
                        </EditorialButton>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            <EditorialPanel variant="soft">
              <div style={{ display: "grid", gap: 5 }}>
                <div style={{ fontWeight: 900 }}>A HDUD cuida da organização editorial</div>
                <div style={{ color: "var(--hdud-muted)", lineHeight: 1.55 }}>
                  Conte a lembrança do seu jeito. Contexto, papel narrativo e demais sinais editoriais são tratados pela inteligência da HDUD depois que a memória nasce.
                </div>
              </div>
            </EditorialPanel>

            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ fontWeight: 850 }}>Foto</div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onPhotoChange(e.target.files?.[0] || null)}
                disabled={disabledAll}
              />
              {photoPreviewUrl ? (
                <img
                  src={photoPreviewUrl}
                  alt="Prévia da foto"
                  style={{
                    width: "100%",
                    maxHeight: 420,
                    objectFit: "contain",
                    borderRadius: 18,
                    border: "1px solid var(--hdud-border)",
                    background: "var(--hdud-tone-page-bg)",
                  }}
                />
              ) : null}
            </div>

            <EditorialToolbar align="right">
              <EditorialButton onClick={() => void cancelComposer()} disabled={disabledAll}>
                Cancelar
              </EditorialButton>
              {mode === "write" ? (
                <EditorialButton
                  variant="primary"
                  onClick={() => void createWrittenMemory(false)}
                  disabled={creating || uploadingPhoto || !content.trim()}
                >
                  {creating || uploadingPhoto ? "Salvando..." : "Salvar memória"}
                </EditorialButton>
              ) : hasRefined ? (
                <EditorialButton
                  variant="primary"
                  onClick={() => void finalizeVoiceMemory()}
                  disabled={disabledAll || !transcriptionRefined.trim()}
                >
                  {creating || uploadingPhoto ? "Salvando..." : "Salvar memória"}
                </EditorialButton>
              ) : null}
            </EditorialToolbar>
          </div>
        </EditorialCanvas>
      </EditorialSection>
    </EditorialWorkspace>
  );
}
