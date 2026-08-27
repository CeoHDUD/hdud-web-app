// C:\HDUD_DATA\hdud-web-app\src\pages\chapters\components\ChapterEditorialRuntimeCard.tsx

import React, { useEffect, useMemo, useState } from "react";
import { EditorialCanvas } from "../../../components/hes";
import { apiRequest, tryMany } from "../api";
import { extractErrMsg, formatDateBR } from "../utils";
import type { Toast } from "../types";

type RuntimeMemory = {
  memory_id: number;
  title: string;
  content: string;
  created_at: string | null;
  published_at: string | null;
  publication_status: string | null;
  life_phase?: string | null;
  phase_name?: string | null;
};

type GenerationSnapshotItem = {
  order?: number;
  memory_id?: number;
  title?: string;
  content_preview?: string;
  created_at?: string | null;
  published_at?: string | null;
  publication_status?: string | null;
};

type EditorialGeneration = {
  ok: boolean;
  generation_id: number;
  generation_status: string;
  generation_type: string;
  generated_title: string;
  generated_description: string | null;
  generated_content: string;
  source_memory_count: number;
  source_memory_ids: number[];
  source_snapshot: GenerationSnapshotItem[];
  meta?: {
    provider?: string | null;
    model?: string | null;
    prompt_version?: string | null;
    generated_at?: string | null;
    rules?: string[];
  } | null;
};

type ApproveResponse = {
  ok: boolean;
  approved: boolean;
  generation_id: number;
  chapter_id: number;
  chapter_version_id: number;
  title: string;
  description: string | null;
  linked_memory_ids: number[];
};

type Props = {
  ui: any;
  disabled?: boolean;
  onToast: (toast: Toast | null, ms?: number) => void;
  onGenerated?: (generationId: number) => void;
  onApproved: (chapterId: number, response: ApproveResponse) => Promise<void> | void;
};

function asNumber(value: any): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function compactText(value: any, max = 180): string {
  const s = String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return "Sem prévia disponível.";
  return s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;
}

function normalizeMemories(raw: any): RuntimeMemory[] {
  const list = Array.isArray(raw?.memories)
    ? raw.memories
    : Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw)
        ? raw
        : [];

  return list
    .map((m: any) => {
      const id = asNumber(m?.memory_id ?? m?.id ?? m?.memoryId);
      if (!id) return null;

      return {
        memory_id: id,
        title: String(m?.title ?? "").trim() || `Memória #${id}`,
        content: String(m?.content ?? m?.body ?? m?.text ?? ""),
        created_at: m?.created_at != null ? String(m.created_at) : m?.createdAt != null ? String(m.createdAt) : null,
        published_at: m?.published_at != null ? String(m.published_at) : m?.publishedAt != null ? String(m.publishedAt) : null,
        publication_status:
          m?.publication_status != null
            ? String(m.publication_status)
            : m?.status != null
              ? String(m.status)
              : null,
        life_phase: m?.life_phase ?? m?.meta?.life_phase ?? null,
        phase_name: m?.phase_name ?? m?.meta?.phase_name ?? null,
      } as RuntimeMemory;
    })
    .filter(Boolean) as RuntimeMemory[];
}

function normalizeGeneration(raw: any): EditorialGeneration | null {
  if (!raw || typeof raw !== "object") return null;

  const gid = asNumber(raw.generation_id);
  if (!gid) return null;

  const ids = Array.isArray(raw.source_memory_ids)
    ? raw.source_memory_ids.map((x: any) => Number(x)).filter((x: number) => Number.isFinite(x) && x > 0)
    : [];

  return {
    ok: !!raw.ok,
    generation_id: gid,
    generation_status: String(raw.generation_status ?? "GENERATED"),
    generation_type: String(raw.generation_type ?? "EDITORIAL"),
    generated_title: String(raw.generated_title ?? "").trim(),
    generated_description:
      raw.generated_description != null ? String(raw.generated_description) : null,
    generated_content: String(raw.generated_content ?? ""),
    source_memory_count: Number(raw.source_memory_count ?? ids.length ?? 0),
    source_memory_ids: ids,
    source_snapshot: Array.isArray(raw.source_snapshot) ? raw.source_snapshot : [],
    meta: raw.meta && typeof raw.meta === "object" ? raw.meta : null,
  };
}

function sortMemoriesForRuntime(items: RuntimeMemory[]): RuntimeMemory[] {
  return items.slice().sort((a, b) => {
    const ad = new Date(a.published_at || a.created_at || 0).getTime();
    const bd = new Date(b.published_at || b.created_at || 0).getTime();
    if (ad !== bd) return ad - bd;
    return a.memory_id - b.memory_id;
  });
}

export default function ChapterEditorialRuntimeCard({
  ui,
  disabled = false,
  onToast,
  onGenerated,
  onApproved,
}: Props) {
  const [open, setOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<RuntimeMemory[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [generation, setGeneration] = useState<EditorialGeneration | null>(null);

  const busy = disabled || loading || generating || approving;

  async function loadMemories() {
    setLoading(true);
    try {
      const result = await tryMany<any>([
        () => apiRequest<any>("/api/memories", { method: "GET" }),
      ]);

      if (!result.ok || !result.data) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        onToast({
          kind: "err",
          msg: `Falha ao carregar memórias para o Chapter Runtime (${hint})${msg ? ` — ${msg}` : ""}.`,
        }, 5200);
        setItems([]);
        return;
      }

      setItems(sortMemoriesForRuntime(normalizeMemories(result.data)));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMemories();
  }, []);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filteredItems = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((m) => {
      const title = m.title.toLowerCase();
      const content = m.content.toLowerCase();
      return title.includes(needle) || content.includes(needle) || String(m.memory_id).includes(needle);
    });
  }, [items, q]);

  const selectedMemories = useMemo(() => {
    const map = new Map(items.map((m) => [m.memory_id, m]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean) as RuntimeMemory[];
  }, [items, selectedIds]);

  function toggleMemory(memoryId: number) {
    if (busy) return;
    setGeneration(null);
    setSelectedIds((prev) =>
      prev.includes(memoryId)
        ? prev.filter((id) => id !== memoryId)
        : [...prev, memoryId],
    );
  }

  function clearSelection() {
    if (busy) return;
    setSelectedIds([]);
    setGeneration(null);
  }

  async function generateEditorialChapter() {
    if (busy) return;
    if (selectedIds.length < 1) {
      onToast({ kind: "warn", msg: "Selecione ao menos uma memória para gerar um capítulo editorial." }, 3600);
      return;
    }

    setGenerating(true);
    setGeneration(null);
    try {
      const payload = { memory_ids: selectedIds };
      const result = await tryMany<any>([
        () =>
          apiRequest<any>("/api/chapters/editorial/generate", {
            method: "POST",
            body: JSON.stringify(payload),
          }),
      ]);

      if (!result.ok || !result.data) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        onToast({
          kind: "err",
          msg: `Falha ao gerar capítulo editorial (${hint})${msg ? ` — ${msg}` : ""}.`,
        }, 5600);
        return;
      }

      const normalized = normalizeGeneration(result.data);
      if (!normalized) {
        onToast({ kind: "err", msg: "A geração editorial retornou payload inválido." }, 5200);
        return;
      }

      setGeneration(normalized);
      onGenerated?.(normalized.generation_id);
      onToast({ kind: "ok", msg: `Capítulo editorial gerado. Geração #${normalized.generation_id}.` }, 4200);
    } finally {
      setGenerating(false);
    }
  }

  async function approveGeneration() {
    if (busy || !generation?.generation_id) return;

    const ok = window.confirm(
      "Aprovar esta geração editorial e criar o capítulo versionado?\n\nAs memórias selecionadas serão vinculadas ao novo capítulo.",
    );
    if (!ok) return;

    setApproving(true);
    try {
      const result = await tryMany<ApproveResponse | any>([
        () =>
          apiRequest<any>(`/api/chapters/editorial/generations/${generation.generation_id}/approve`, {
            method: "POST",
          }),
      ]);

      if (!result.ok || !result.data) {
        const hint = result.status ? `HTTP ${result.status}` : "erro";
        const msg = extractErrMsg(result.data);
        onToast({
          kind: "err",
          msg: `Falha ao aprovar capítulo editorial (${hint})${msg ? ` — ${msg}` : ""}.`,
        }, 5600);
        return;
      }

      const response = result.data as ApproveResponse;
      const chapterId = asNumber(response.chapter_id);
      if (!chapterId) {
        onToast({ kind: "err", msg: "Aprovação concluída, mas o backend não retornou chapter_id válido." }, 5600);
        return;
      }

      onToast({
        kind: "ok",
        msg: `Capítulo criado: #${chapterId}${response.chapter_version_id ? ` • versão #${response.chapter_version_id}` : ""}.`,
      }, 5200);

      setGeneration(null);
      setSelectedIds([]);
      await onApproved(chapterId, response);
    } finally {
      setApproving(false);
    }
  }

  const chipStyle: React.CSSProperties = {
    borderRadius: 999,
    padding: "7px 11px",
    background: "#fff7ed",
    border: "1px solid rgba(194,65,12,0.14)",
    color: "#9a3412",
    fontSize: 12,
    fontWeight: 850,
  };

  return (
    <EditorialCanvas
      title="Criar capítulo editorial a partir de memórias"
      subtitle="Runtime editorial de capítulos: seleção de memórias reais, geração, preview e aprovação."
      bodyStyle={{ padding: 18 }}
    >
      <div
        style={{
          marginTop: 0,
        marginBottom: 18,
        position: "relative",
        borderRadius: 24,
        border: "1px solid rgba(120,53,15,0.14)",
        background:
          "linear-gradient(180deg, rgba(255,253,248,0.99) 0%, rgba(250,246,236,0.99) 100%)",
        boxShadow: "0 18px 42px rgba(120,53,15,0.10)",
        padding: 22,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: -80,
          background:
            "radial-gradient(circle at top left, rgba(217,119,6,0.13), transparent 28%), radial-gradient(circle at bottom right, rgba(15,23,42,0.06), transparent 26%)",
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", zIndex: 1 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 14,
            alignItems: "flex-start",
            flexWrap: "wrap",
          }}
        >
          <div style={{ minWidth: 0, flex: "1 1 420px" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: 1.2,
                textTransform: "uppercase",
                color: "rgba(120,53,15,0.72)",
              }}
            >
              Memory → Chapter Runtime v1
            </div>

            <div
              style={{
                marginTop: 6,
                fontSize: 28,
                lineHeight: 1.08,
                fontWeight: 950,
                letterSpacing: "-0.025em",
                color: "#0f172a",
              }}
            >
              Criar capítulo editorial a partir de memórias
            </div>

            <div
              style={{
                marginTop: 9,
                color: "rgba(15,23,42,0.70)",
                fontSize: 14,
                lineHeight: 1.55,
                maxWidth: 880,
              }}
            >
              Selecione memórias reais do autor. A HDUD organiza o material em um capítulo editorial com preservação de fatos, personagens, cronologia e voz autobiográfica.
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              style={ui?.btn ?? {}}
              disabled={disabled}
            >
              {open ? "Recolher" : "Abrir runtime"}
            </button>

            <button
              type="button"
              onClick={() => void loadMemories()}
              style={ui?.btn ?? {}}
              disabled={busy}
            >
              {loading ? "Atualizando…" : "Atualizar memórias"}
            </button>
          </div>
        </div>

        <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <span style={chipStyle}>Nada fake</span>
          <span style={chipStyle}>Sem inventar diálogos</span>
          <span style={chipStyle}>Sem preencher lacunas</span>
          <span style={chipStyle}>{selectedIds.length} selecionada(s)</span>
        </div>

        {open ? (
          <div style={{ marginTop: 18, display: "grid", gap: 16 }}>
            <div
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar memória por título, texto ou #ID…"
                style={{
                  ...(ui?.input ?? {}),
                  flex: "1 1 280px",
                  minWidth: 0,
                }}
                disabled={busy}
              />

              <button
                type="button"
                onClick={clearSelection}
                style={ui?.btn ?? {}}
                disabled={busy || selectedIds.length === 0}
              >
                Limpar seleção
              </button>

              <button
                type="button"
                onClick={() => void generateEditorialChapter()}
                style={ui?.btnPrimary ?? {}}
                disabled={busy || selectedIds.length === 0}
              >
                {generating ? "Gerando capítulo…" : "Gerar Capítulo Editorial"}
              </button>
            </div>

            {selectedMemories.length ? (
              <div
                style={{
                  borderRadius: 16,
                  border: "1px solid rgba(15,23,42,0.08)",
                  background: "rgba(255,255,255,0.72)",
                  padding: 14,
                }}
              >
                <div style={{ fontWeight: 900, color: "#0f172a", marginBottom: 10 }}>
                  Ordem de entrada no capítulo
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {selectedMemories.map((m, idx) => (
                    <div
                      key={`selected-editorial-memory-${m.memory_id}`}
                      style={{
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                        minWidth: 0,
                        borderRadius: 13,
                        background: "#fffefb",
                        border: "1px solid rgba(15,23,42,0.07)",
                        padding: "10px 12px",
                      }}
                    >
                      <strong style={{ color: "#92400e" }}>{idx + 1}</strong>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 850, color: "#0f172a", overflowWrap: "anywhere" }}>
                          #{m.memory_id} — {m.title}
                        </div>
                        <div style={{ marginTop: 2, fontSize: 12, color: "rgba(15,23,42,0.56)" }}>
                          {formatDateBR(m.published_at || m.created_at || null)} • {m.publication_status || "status não informado"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleMemory(m.memory_id)}
                        style={{ ...(ui?.btn ?? {}), padding: "8px 10px" }}
                        disabled={busy}
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div
              style={{
                maxHeight: 340,
                overflow: "auto",
                borderRadius: 18,
                border: "1px solid rgba(15,23,42,0.08)",
                background: "rgba(255,255,255,0.66)",
              }}
            >
              {loading ? (
                <div style={{ padding: 18, color: "rgba(15,23,42,0.62)", fontWeight: 750 }}>
                  Carregando memórias…
                </div>
              ) : filteredItems.length ? (
                filteredItems.map((m) => {
                  const checked = selectedSet.has(m.memory_id);
                  return (
                    <button
                      key={`editorial-runtime-memory-${m.memory_id}`}
                      type="button"
                      onClick={() => toggleMemory(m.memory_id)}
                      disabled={busy}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        display: "grid",
                        gridTemplateColumns: "auto 1fr",
                        gap: 12,
                        padding: "14px 16px",
                        border: 0,
                        borderBottom: "1px solid rgba(15,23,42,0.06)",
                        background: checked ? "rgba(255,247,237,0.92)" : "transparent",
                        cursor: busy ? "not-allowed" : "pointer",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          marginTop: 2,
                          width: 22,
                          height: 22,
                          borderRadius: 8,
                          border: checked ? "1px solid rgba(194,65,12,0.42)" : "1px solid rgba(15,23,42,0.18)",
                          background: checked ? "#c2410c" : "#ffffff",
                          color: "white",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 13,
                          fontWeight: 900,
                        }}
                      >
                        {checked ? "✓" : ""}
                      </span>

                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: "block", fontWeight: 900, color: "#0f172a", overflowWrap: "anywhere" }}>
                          #{m.memory_id} — {m.title}
                        </span>
                        <span style={{ display: "block", marginTop: 5, fontSize: 13, lineHeight: 1.45, color: "rgba(15,23,42,0.66)" }}>
                          {compactText(m.content)}
                        </span>
                        <span style={{ display: "block", marginTop: 7, fontSize: 12, color: "rgba(15,23,42,0.52)", fontWeight: 750 }}>
                          {formatDateBR(m.published_at || m.created_at || null)} • {m.publication_status || "status não informado"}
                        </span>
                      </span>
                    </button>
                  );
                })
              ) : (
                <div style={{ padding: 18, color: "rgba(15,23,42,0.62)", fontWeight: 750 }}>
                  Nenhuma memória encontrada para este filtro.
                </div>
              )}
            </div>

            {generation ? (
              <div
                style={{
                  borderRadius: 20,
                  border: "1px solid rgba(22,101,52,0.16)",
                  background: "linear-gradient(180deg, rgba(240,253,244,0.96), rgba(255,255,255,0.96))",
                  padding: 20,
                  boxShadow: "0 14px 32px rgba(22,101,52,0.08)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    alignItems: "flex-start",
                  }}
                >
                  <div style={{ minWidth: 0, flex: "1 1 420px" }}>
                    <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.1, textTransform: "uppercase", color: "#166534" }}>
                      Preview editorial • geração #{generation.generation_id}
                    </div>
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: 30,
                        fontWeight: 950,
                        lineHeight: 1.08,
                        color: "#0f172a",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {generation.generated_title || "Capítulo sem título retornado"}
                    </div>
                    <div style={{ marginTop: 9, color: "rgba(15,23,42,0.68)", fontSize: 14, lineHeight: 1.5 }}>
                      {generation.generated_description || `Capítulo editorial gerado a partir de ${generation.source_memory_count} memória(s).`}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void approveGeneration()}
                    style={{
                      ...(ui?.btnPrimary ?? {}),
                      background: "#15803d",
                      boxShadow: "0 10px 22px rgba(21,128,61,0.18)",
                    }}
                    disabled={busy}
                  >
                    {approving ? "Aprovando…" : "Aprovar e criar capítulo"}
                  </button>
                </div>

                <div
                  style={{
                    marginTop: 16,
                    borderRadius: 16,
                    background: "#fffefb",
                    border: "1px solid rgba(15,23,42,0.08)",
                    padding: "18px 20px",
                    fontSize: 16,
                    lineHeight: 1.76,
                    color: "#1e293b",
                    whiteSpace: "pre-wrap",
                    maxHeight: 520,
                    overflow: "auto",
                  }}
                >
                  {generation.generated_content || "Sem conteúdo retornado."}
                </div>

                <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap", color: "rgba(15,23,42,0.58)", fontSize: 12, fontWeight: 750 }}>
                  <span>{generation.source_memory_count} memória(s) lida(s)</span>
                  <span>•</span>
                  <span>Modelo: {generation.meta?.model || "—"}</span>
                  <span>•</span>
                  <span>Prompt: {generation.meta?.prompt_version || "—"}</span>
                  {generation.meta?.generated_at ? (
                    <>
                      <span>•</span>
                      <span>Gerado em {formatDateBR(generation.meta.generated_at)}</span>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      </div>
    </EditorialCanvas>
  );
}