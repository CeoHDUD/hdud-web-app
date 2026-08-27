// C:\HDUD_DATA\hdud-web-app\src\pages\chapters\components\ChapterEditorCard.tsx

import React from "react";
import ChapterTimeline from "../../../components/ChapterTimeline";
import { EditorialCanvas } from "../../../components/hes";
import type { ChaptersPageUI } from "../styles";
import type { ChapterMemoryItem, ChapterStatus, Toast } from "../types";
import { DEFAULT_NEW_TITLE } from "../utils";

type ChapterVersionItem = {
  chapter_version_id: number;
  chapter_id: number;
  author_id?: number | null;
  title_snapshot: string | null;
  body?: string | null;
  created_at: string | null;
  is_current_version?: boolean;
  is_published_version?: boolean;
};

type ChapterEvolutionItem = {
  chapter_evolution_id: number;
  chapter_id: number;
  event_type: string | null;
  source_version_id: number | null;
  target_version_id: number | null;
  memory_id: number | null;
  memory_title: string | null;
  metadata?: any;
  created_at: string | null;
};

type ChapterEditorialProfile = {
  chapter_id: number;
  theme: string | null;
  life_phase: string | null;
  period_start: string | null;
  period_end: string | null;
  memory_count: number;
  confidence_score: number | null;
  factual_score: number | null;
  updated_at: string | null;
  empty?: boolean;
};

type Props = {
  ui: ChaptersPageUI;
  token: string | null;
  authorId: number | null;
  openChapterId: number | null;
  isNewUnsaved: boolean;
  versionLabel: string;
  status: ChapterStatus;
  chapterMemories: ChapterMemoryItem[];
  loadingMemories: boolean;
  chapterVersions: ChapterVersionItem[];
  chapterTimeline: ChapterEvolutionItem[];
  chapterEditorialProfile: ChapterEditorialProfile | null;
  loadingLivingRuntime: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string;
  toast: Toast | null;
  showDiag: boolean;
  lastApiInfo: string;
  isDirty: boolean;
  dirtyInfo: string;
  loading: boolean;
  saving: boolean;
  title: string;
  description: string;
  body: string;
  didFocusTitle: React.MutableRefObject<boolean>;
  onTitleChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onBodyChange: (v: string) => void;
  onOpenPicker: () => void;
  onRefreshLinks: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
  onReloadSelected: () => void;
  onGoListMode: () => void;
  onOpenMemory: (memoryId: number) => void;
  onEditMemory: (memoryId: number) => void;
  onMoveMemory: (memoryId: number, dir: -1 | 1) => void;
  onRemoveMemory: (memoryId: number) => void;
};

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return "—";
  }
}

function formatShortDate(value: string | null | undefined) {
  if (!value) return "—";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return "—";
  }
}

function percent(value: number | null | undefined) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const n = Number(value);
  if (n <= 1) return `${Math.round(n * 100)}%`;
  return `${Math.round(n)}%`;
}

function normalizeTheme(theme: string | null | undefined) {
  const t = String(theme || "").trim().toLowerCase();
  if (!t) return "—";
  if (t === "school") return "Educação";
  if (t === "love") return "Afeto";
  if (t === "health") return "Saúde";
  if (t === "hdud") return "HDUD";
  if (t === "work") return "Trabalho";
  if (t === "generic") return "Geral";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function eventLabel(eventType: string | null | undefined) {
  const t = String(eventType || "").trim().toUpperCase();

  if (t === "CHAPTER_CREATED" || t === "chapter_created") return "Capítulo criado";
  if (t === "CHAPTER_EDITED") return "Edição manual";
  if (t === "CHAPTER_MEMORY_ADDED") return "Memória adicionada";
  if (t === "CHAPTER_MEMORY_REMOVED") return "Memória removida";
  if (t === "CHAPTER_REGENERATED") return "Capítulo regenerado";
  if (t === "CHAPTER_PUBLISHED") return "Capítulo publicado";
  if (t === "CHAPTER_UNPUBLISHED") return "Capítulo despublicado";
  if (t === "CHAPTER_ROLLBACK") return "Rollback";

  return t ? t.replace(/_/g, " ").toLowerCase() : "Evento do capítulo";
}

function resizeTextarea(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.max(el.scrollHeight, 240)}px`;
}

export default function ChapterEditorCard({
  ui,
  token,
  authorId,
  openChapterId,
  isNewUnsaved,
  versionLabel,
  status,
  chapterMemories,
  loadingMemories,
  chapterVersions,
  chapterTimeline,
  chapterEditorialProfile,
  loadingLivingRuntime,
  createdAt,
  updatedAt,
  publishedAt,
  toast,
  showDiag,
  lastApiInfo,
  isDirty,
  dirtyInfo,
  loading,
  saving,
  title,
  description,
  body,
  didFocusTitle,
  onTitleChange,
  onDescriptionChange,
  onBodyChange,
  onOpenPicker,
  onRefreshLinks,
  onSaveDraft,
  onPublish,
  onUnpublish,
  onReloadSelected,
  onGoListMode,
  onOpenMemory,
  onEditMemory,
  onMoveMemory,
  onRemoveMemory,
}: Props) {
  const [historyOpen, setHistoryOpen] = React.useState(false);

  const publishDisabledBecauseAlreadyPublic = !isNewUnsaved && status === "PUBLIC" && !isDirty;
  const canUnpublish = !isNewUnsaved && !!openChapterId && status === "PUBLIC";

  const publishBtnLabel =
    isNewUnsaved ? "Publicar" : status === "PUBLIC" ? (isDirty ? "Atualizar publicação" : "Publicado") : "Publicar";

  const latestTimelineByVersion = React.useMemo(() => {
    const map = new Map<number, ChapterEvolutionItem>();
    for (const item of chapterTimeline) {
      const versionId = item.target_version_id || item.source_version_id || null;
      if (!versionId || map.has(versionId)) continue;
      map.set(versionId, item);
    }
    return map;
  }, [chapterTimeline]);

  const editorialProfileItems = [
    { label: "Tema", value: normalizeTheme(chapterEditorialProfile?.theme) },
    { label: "Fase", value: chapterEditorialProfile?.life_phase || "—" },
    {
      label: "Período",
      value:
        chapterEditorialProfile?.period_start || chapterEditorialProfile?.period_end
          ? `${chapterEditorialProfile?.period_start ? formatShortDate(chapterEditorialProfile.period_start) : "—"} → ${chapterEditorialProfile?.period_end ? formatShortDate(chapterEditorialProfile.period_end) : "—"}`
          : "—",
    },
    {
      label: "Memórias",
      value:
        loadingLivingRuntime && !chapterEditorialProfile
          ? "…"
          : String(chapterEditorialProfile?.memory_count ?? chapterMemories.length ?? 0),
    },
    { label: "Confiança", value: percent(chapterEditorialProfile?.confidence_score) },
    { label: "Fidelidade", value: percent(chapterEditorialProfile?.factual_score) },
  ];

  return (
    <EditorialCanvas
      variant="manuscript"
      title={isNewUnsaved ? "Novo capítulo" : title?.trim() || `Capítulo #${openChapterId ?? "—"}`}
      subtitle="Editor vivo do capítulo: texto, memórias vinculadas, publicação, DNA editorial e histórico."
      bodyStyle={{ padding: 18 }}
    >
      <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <div style={ui.pill}>{isNewUnsaved ? "SEM ID" : `ID ${openChapterId ?? "—"}`}</div>
        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          disabled={isNewUnsaved || !openChapterId}
          style={{
            ...ui.pill,
            cursor: isNewUnsaved || !openChapterId ? "default" : "pointer",
            border: "1px solid rgba(15,23,42,0.14)",
          }}
          title="Abrir história do capítulo"
        >
          {versionLabel} ▼
        </button>
        <div style={ui.pill}>{status === "PUBLIC" ? "Público" : "Rascunho"}</div>
        <div style={ui.pill}>{loadingMemories ? "memórias: …" : `memórias: ${chapterMemories.length}`}</div>
        <div style={ui.pill}>{loadingLivingRuntime ? "eventos: …" : `eventos: ${chapterTimeline.length}`}</div>

        <div style={{ flex: "1 1 auto" }} />

        <button
          type="button"
          style={isNewUnsaved || !openChapterId ? { ...ui.btn, ...ui.btnDisabled } : ui.btnPrimary}
          disabled={saving || loading || isNewUnsaved || !openChapterId}
          onClick={onOpenPicker}
          title={isNewUnsaved ? "Salve o capítulo primeiro" : "Vincular uma memória"}
        >
          + Vincular memória
        </button>

        <button
          type="button"
          style={isNewUnsaved || !openChapterId ? { ...ui.btn, ...ui.btnDisabled } : ui.btn}
          disabled={saving || loading || isNewUnsaved || !openChapterId}
          onClick={onRefreshLinks}
          title="Atualizar vínculos"
        >
          Atualizar vínculos
        </button>
      </div>

      <div style={{ marginTop: 10, opacity: 0.75, fontSize: 12, fontWeight: 800 }}>
        Criado: {createdAt} • Última atualização: {updatedAt} • Publicado: {publishedAt}
      </div>

      {toast ? (
        <div
          style={{
            marginTop: 12,
            padding: 10,
            borderRadius: 12,
            border: "1px solid var(--hdud-border)",
            background:
              toast.kind === "ok"
                ? "rgba(52, 199, 89, 0.10)"
                : toast.kind === "warn"
                ? "rgba(255, 204, 0, 0.10)"
                : "rgba(255, 59, 48, 0.10)",
          }}
        >
          <b style={{ textTransform: "uppercase", fontSize: 11, opacity: 0.8 }}>{toast.kind}</b> — {toast.msg}
        </div>
      ) : null}

      {showDiag ? (
        <div style={{ marginTop: 12, padding: 12, borderRadius: 12, border: "1px solid var(--hdud-border)", background: "rgba(255,255,255,0.02)" }}>
          <div style={{ fontWeight: 950, marginBottom: 6 }}>Diagnóstico</div>
          <div style={{ fontSize: 12, opacity: 0.78, marginTop: 6 }}>token: {token ? "OK" : "—"}</div>
          <div style={{ fontSize: 12, opacity: 0.78, marginTop: 6 }}>authorId (JWT): {authorId ?? "—"}</div>
          <div style={{ fontSize: 12, opacity: 0.78, marginTop: 6 }}>API: {lastApiInfo || "—"}</div>
          <div style={{ fontSize: 12, opacity: 0.78, marginTop: 6 }}>isDirty: {String(isDirty)}</div>
          <div style={{ fontSize: 12, opacity: 0.78, marginTop: 6 }}>dirtyInfo: {dirtyInfo}</div>
          <div style={{ fontSize: 12, opacity: 0.78, marginTop: 6 }}>isNewUnsaved: {String(isNewUnsaved)}</div>
        </div>
      ) : null}

      <div style={{ marginTop: 14 }}>
        <div style={ui.label}>Título (livre)</div>
        <input
          style={ui.input}
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onFocus={() => {
            if (!didFocusTitle.current) {
              didFocusTitle.current = true;
              if (title === DEFAULT_NEW_TITLE) onTitleChange("");
            }
          }}
          placeholder="Ex.: Minha chegada ao mundo"
        />
        <div style={{ fontSize: 11, opacity: 0.7, marginTop: 6, fontWeight: 800 }}>
          {title.trim().length} / 120
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <div style={ui.label}>Descrição curta (opcional)</div>
        <textarea
          style={{ ...ui.textarea, overflow: "hidden", resize: "vertical" }}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Uma frase curta: sobre o que é essa fase da sua vida?"
          maxLength={220}
        />
        <div style={{ fontSize: 11, opacity: 0.7, marginTop: 6, fontWeight: 800 }}>
          {description.trim().length} / 220
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <div style={ui.label}>Texto do capítulo</div>
        <textarea
          ref={(el) => resizeTextarea(el)}
          style={{ ...ui.textarea, minHeight: 240, overflow: "hidden", resize: "vertical" }}
          value={body}
          onChange={(e) => {
            resizeTextarea(e.currentTarget);
            onBodyChange(e.target.value);
          }}
          placeholder="Escreva com calma. Isso é o mapa da sua vida."
        />
        <div style={{ fontSize: 11, opacity: 0.7, marginTop: 6, fontWeight: 800 }}>
          {body.trim().length} caracteres
        </div>
      </div>

      <ChapterTimeline
        chapterTitle={title}
        items={chapterMemories}
        loading={loadingMemories}
        busy={saving || loading || loadingMemories}
        onAddMemory={onOpenPicker}
        onOpenMemory={onOpenMemory}
        onEditMemory={onEditMemory}
        onMoveUp={(memoryId) => onMoveMemory(memoryId, -1)}
        onMoveDown={(memoryId) => onMoveMemory(memoryId, 1)}
        onRemoveMemory={(memoryId) => onRemoveMemory(memoryId)}
      />

      <div
        style={{
          marginTop: 16,
          borderRadius: 18,
          border: "1px solid rgba(15,23,42,0.08)",
          background: "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(250,248,242,0.98) 100%)",
          padding: 16,
          boxShadow: "0 10px 22px rgba(15,23,42,0.06)",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: 1.1,
                textTransform: "uppercase",
                color: "rgba(15,23,42,0.55)",
              }}
            >
              DNA Editorial
            </div>
            <div style={{ marginTop: 4, fontWeight: 950, color: "#0f172a", fontSize: 20 }}>
              A identidade narrativa deste capítulo
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            disabled={isNewUnsaved || !openChapterId}
            style={isNewUnsaved || !openChapterId ? { ...ui.btn, ...ui.btnDisabled } : ui.btn}
          >
            Ver história do capítulo
          </button>
        </div>

        <div
          style={{
            marginTop: 14,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(160px, 100%), 1fr))",
            gap: 10,
          }}
        >
          {editorialProfileItems.map((item) => (
            <div
              key={item.label}
              style={{
                borderRadius: 14,
                border: "1px solid rgba(15,23,42,0.08)",
                background: "#fffefb",
                padding: "12px 14px",
                minWidth: 0,
              }}
            >
              <div style={{ fontSize: 11, opacity: 0.62, fontWeight: 850, textTransform: "uppercase" }}>
                {item.label}
              </div>
              <div style={{ marginTop: 6, fontSize: 17, fontWeight: 950, color: "#0f172a", overflowWrap: "anywhere" }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {chapterEditorialProfile?.empty ? (
          <div style={{ marginTop: 12, fontSize: 13, color: "rgba(15,23,42,0.64)", fontWeight: 700 }}>
            O DNA editorial será preenchido após a próxima regeneração do capítulo.
          </div>
        ) : null}
      </div>

      <div style={ui.stickyActionsWrap}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" style={ui.btnPrimary} onClick={onSaveDraft} disabled={loading || saving}>
            {saving ? "Salvando…" : "Salvar"}
          </button>

          <button
            type="button"
            style={{ ...ui.btn, ...(publishDisabledBecauseAlreadyPublic ? ui.btnDisabled : null) }}
            onClick={onPublish}
            disabled={loading || saving || publishDisabledBecauseAlreadyPublic}
            title={
              publishDisabledBecauseAlreadyPublic
                ? "Já está publicado (sem mudanças). Edite algo para habilitar."
                : isNewUnsaved
                ? "Publicar e criar no banco"
                : "Publicar"
            }
          >
            {publishBtnLabel}
          </button>

          <button
            type="button"
            style={{ ...ui.btn, ...(!canUnpublish ? ui.btnDisabled : null) }}
            onClick={onUnpublish}
            disabled={loading || saving || !canUnpublish}
            title={isNewUnsaved ? "Crie/publicar primeiro" : status !== "PUBLIC" ? "Somente quando estiver público" : "Voltar para rascunho"}
          >
            Despublicar
          </button>

          <button type="button" style={ui.btn} onClick={onReloadSelected} disabled={loading || saving || isNewUnsaved || !openChapterId}>
            Recarregar
          </button>

          <div style={{ flex: "1 1 auto" }} />

          <button type="button" style={ui.btnGhost} onClick={onGoListMode} disabled={loading || saving}>
            Voltar
          </button>
        </div>
      </div>

      {historyOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15,23,42,0.48)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
          }}
          onClick={() => setHistoryOpen(false)}
        >
          <div
            style={{
              width: "min(860px, 100%)",
              maxHeight: "min(780px, 88vh)",
              overflow: "auto",
              borderRadius: 24,
              background: "#fffdf8",
              border: "1px solid rgba(15,23,42,0.12)",
              boxShadow: "0 30px 80px rgba(15,23,42,0.28)",
              padding: 24,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 14, justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", fontWeight: 900, color: "rgba(15,23,42,0.54)" }}>
                  Living Chapter Runtime
                </div>
                <div style={{ marginTop: 5, fontSize: 28, lineHeight: 1.1, fontWeight: 950, color: "#0f172a" }}>
                  História do Capítulo
                </div>
                <div style={{ marginTop: 8, fontSize: 13, color: "rgba(15,23,42,0.64)", fontWeight: 700 }}>
                  Versões, eventos e evolução editorial deste capítulo.
                </div>
              </div>
              <button type="button" style={ui.btn} onClick={() => setHistoryOpen(false)}>
                Fechar
              </button>
            </div>

            <div style={{ marginTop: 22, display: "grid", gap: 14 }}>
              {chapterVersions.length ? (
                chapterVersions.map((version) => {
                  const ev = latestTimelineByVersion.get(version.chapter_version_id);
                  return (
                    <div
                      key={`chapter-version-${version.chapter_version_id}`}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "92px 1fr",
                        gap: 14,
                        alignItems: "start",
                        padding: "16px 0",
                        borderTop: "1px solid rgba(15,23,42,0.08)",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 22, fontWeight: 950, color: "#0f172a" }}>
                          v{version.chapter_version_id}
                        </div>
                        {version.is_current_version ? (
                          <div style={{ marginTop: 4, fontSize: 11, fontWeight: 900, color: "#047857" }}>
                            atual
                          </div>
                        ) : null}
                      </div>
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 900, color: "#0f172a" }}>
                          {ev ? eventLabel(ev.event_type) : "Versão registrada"}
                        </div>
                        <div style={{ marginTop: 5, fontSize: 13, color: "rgba(15,23,42,0.64)", fontWeight: 700 }}>
                          {formatDate(version.created_at)}
                          {ev?.memory_title ? ` • ${ev.memory_title}` : ""}
                        </div>
                        <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.45, color: "rgba(15,23,42,0.76)" }}>
                          {version.title_snapshot || "Sem título capturado nesta versão."}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ padding: 18, borderRadius: 16, border: "1px dashed rgba(15,23,42,0.14)", color: "rgba(15,23,42,0.66)", fontWeight: 800 }}>
                  Nenhuma versão carregada ainda.
                </div>
              )}
            </div>

            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 18, fontWeight: 950, color: "#0f172a" }}>Eventos do capítulo</div>
              <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
                {chapterTimeline.length ? (
                  chapterTimeline.map((event) => (
                    <div
                      key={`chapter-evolution-${event.chapter_evolution_id}`}
                      style={{
                        borderRadius: 16,
                        border: "1px solid rgba(15,23,42,0.08)",
                        background: "#ffffff",
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontWeight: 950, color: "#0f172a" }}>{eventLabel(event.event_type)}</div>
                      <div style={{ marginTop: 5, fontSize: 13, color: "rgba(15,23,42,0.62)", fontWeight: 700 }}>
                        {formatDate(event.created_at)}
                        {event.target_version_id ? ` • v${event.target_version_id}` : ""}
                        {event.memory_title ? ` • ${event.memory_title}` : ""}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: 14, borderRadius: 14, border: "1px dashed rgba(15,23,42,0.14)", color: "rgba(15,23,42,0.66)", fontWeight: 800 }}>
                    Nenhum evento registrado ainda. O histórico começará a aparecer conforme o capítulo evoluir.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
      </div>
    </EditorialCanvas>
  );
}