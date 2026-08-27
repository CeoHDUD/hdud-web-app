// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryEditorialDiffModal.tsx

import { useMemo, useState, type CSSProperties } from "react";

export type MemoryEditorialDiffRow = {
  t: "eq" | "add" | "del";
  v: string;
};

export type MemoryEditorialChange = {
  type?: string | null;
  category?: string | null;
  title?: string | null;
  before?: string | null;
  after?: string | null;
  rationale?: string | null;
  impact?: string | null;
  confidence?: number | null;
};

export type MemoryEditorialDiffModalProps = {
  open: boolean;
  title?: string;
  subtitle?: string;
  rows: MemoryEditorialDiffRow[];
  editorialChanges?: MemoryEditorialChange[];
  changesSummary?: string[];
  originalTitle?: string | null;
  originalContent?: string | null;
  refinedTitle?: string | null;
  refinedContent?: string | null;
  voicePreserved?: boolean | null;
  sourcePolicy?: string | null;
  onClose: () => void;
};

function normalizeText(v?: string | null) {
  return String(v || "").trim();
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
  if (s.includes("reescr")) return "Reescrita";

  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Curadoria";
}

function buildFallbackCards(rows: MemoryEditorialDiffRow[], changesSummary?: string[]) {
  const summary = Array.isArray(changesSummary) ? changesSummary.filter(Boolean) : [];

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

  const cards: MemoryEditorialChange[] = [];

  for (let i = 0; i < rows.length && cards.length < 8; i++) {
    const row = rows[i];
    const next = rows[i + 1];

    if (row?.t === "del" && next?.t === "add") {
      cards.push({
        type: "reescrita",
        category: "reescrita",
        title: "Trecho refinado",
        before: row.v,
        after: next.v,
        rationale: "Reescrita leve para melhorar leitura sem alterar o acontecimento narrado.",
      });
    }
  }

  return cards;
}

function legacyRowStyle(kind: MemoryEditorialDiffRow["t"]): CSSProperties {
  if (kind === "add") {
    return {
      borderLeft: "4px solid rgba(22,101,52,0.45)",
      background: "rgba(240,253,244,0.72)",
      color: "#14532d",
    };
  }

  if (kind === "del") {
    return {
      borderLeft: "4px solid rgba(185,28,28,0.38)",
      background: "rgba(254,242,242,0.76)",
      color: "#7f1d1d",
    };
  }

  return {
    borderLeft: "4px solid rgba(100,116,139,0.18)",
    background: "rgba(248,250,252,0.78)",
    color: "#334155",
  };
}

const fullTextBox: CSSProperties = {
  color: "#64748b",
  fontSize: 14,
  lineHeight: 1.72,
  maxHeight: 340,
  overflowY: "auto",
  whiteSpace: "pre-wrap",
  paddingRight: 8,
};

const manuscriptBox: CSSProperties = {
  border: "1px solid rgba(22,101,52,0.16)",
  borderRadius: 16,
  background: "rgba(255,255,255,0.88)",
  padding: 18,
  color: "#0f172a",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: 18,
  lineHeight: 1.9,
  whiteSpace: "pre-wrap",
  maxHeight: 460,
  overflowY: "auto",
};

export default function MemoryEditorialDiffModal(props: MemoryEditorialDiffModalProps) {
  const [showOriginalMemory, setShowOriginalMemory] = useState(false);
  const [showRefinedMemory, setShowRefinedMemory] = useState(true);
  const [showTechnicalDiff, setShowTechnicalDiff] = useState(false);

  const cards = useMemo(() => {
    const explicit = Array.isArray(props.editorialChanges)
      ? props.editorialChanges.filter((x) => x && typeof x === "object")
      : [];

    if (explicit.length) {
      return explicit.slice(0, 12).map((x) => ({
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

    return buildFallbackCards(props.rows || [], props.changesSummary);
  }, [props.changesSummary, props.editorialChanges, props.rows]);

  if (!props.open) return null;

  const originalFull = normalizeText(props.originalContent);
  const refinedFull = normalizeText(props.refinedContent);

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "rgba(15,23,42,0.62)",
        backdropFilter: "blur(18px)",
      }}
    >
      <section
        style={{
          width: "min(1120px, 100%)",
          maxHeight: "min(900px, 92vh)",
          overflow: "hidden",
          borderRadius: 32,
          border: "1px solid rgba(255,255,255,0.34)",
          background: "rgba(255,255,255,0.94)",
          boxShadow: "0 34px 120px rgba(15,23,42,0.34)",
          display: "grid",
          gridTemplateRows: "auto 1fr",
          backdropFilter: "blur(18px)",
        }}
      >
        <header
          style={{
            padding: 24,
            borderBottom: "1px solid rgba(15,23,42,0.08)",
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            alignItems: "flex-start",
          }}
        >
          <div>
            <div
              style={{
                color: "#166534",
                fontSize: 12,
                fontWeight: 950,
                textTransform: "uppercase",
                letterSpacing: ".14em",
              }}
            >
              Curadoria editorial
            </div>
            <h2 style={{ margin: "8px 0 0", color: "#0f172a", fontSize: 25, fontWeight: 950 }}>
              {props.title || "Revisão literária da memória"}
            </h2>
            <div style={{ marginTop: 6, color: "#64748b", fontSize: 13, fontWeight: 750 }}>
              {props.subtitle ||
                "Memória original e memória refinada completas, sem corte, sem resumo e sem truncamento."}
            </div>
          </div>

          <button
            type="button"
            onClick={props.onClose}
            style={{
              border: "1px solid rgba(15,23,42,0.12)",
              borderRadius: 14,
              padding: "10px 12px",
              background: "#ffffff",
              color: "#0f172a",
              cursor: "pointer",
              fontWeight: 950,
            }}
          >
            Fechar
          </button>
        </header>

        <div style={{ overflow: "auto", padding: 24, display: "grid", gap: 16 }}>
          <section
            style={{
              border: "1px solid rgba(22,101,52,0.18)",
              borderRadius: 22,
              background: "linear-gradient(135deg, rgba(240,253,244,0.90), rgba(255,255,255,0.96))",
              padding: 18,
              display: "grid",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
              <div style={{ display: "grid", gap: 5 }}>
                <strong style={{ color: "#0f172a", fontSize: 18 }}>Resumo editorial</strong>
                <span style={{ color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>
                  A memória foi tratada como material autobiográfico real: melhora de leitura sem invenção de fatos.
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
                <span
                  style={{
                    border: "1px solid rgba(22,101,52,0.22)",
                    borderRadius: 999,
                    padding: "7px 10px",
                    background: "rgba(240,253,244,0.92)",
                    color: "#14532d",
                    fontSize: 12,
                    fontWeight: 950,
                  }}
                >
                  Voz preservada: {props.voicePreserved === false ? "não" : "sim"}
                </span>
                <span
                  style={{
                    border: "1px solid rgba(22,101,52,0.22)",
                    borderRadius: 999,
                    padding: "7px 10px",
                    background: "rgba(240,253,244,0.92)",
                    color: "#14532d",
                    fontSize: 12,
                    fontWeight: 950,
                  }}
                >
                  Sem conteúdo inventado
                </span>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                gap: 12,
              }}
            >
              <div
                style={{
                  border: "1px solid rgba(15,23,42,0.08)",
                  borderRadius: 16,
                  background: "rgba(255,255,255,0.80)",
                  padding: 14,
                  display: "grid",
                  gap: 10,
                }}
              >
                <span style={{ color: "#64748b", fontSize: 12, fontWeight: 950 }}>Original preservado</span>
                <strong style={{ color: "#0f172a" }}>{props.originalTitle || props.title || "Memória sem título"}</strong>
                <div style={fullTextBox}>{originalFull || "—"}</div>

                <button
                  type="button"
                  onClick={() => setShowOriginalMemory((v) => !v)}
                  style={{
                    justifySelf: "start",
                    border: "1px solid rgba(15,23,42,0.12)",
                    borderRadius: 12,
                    padding: "9px 11px",
                    background: "#ffffff",
                    color: "#0f172a",
                    cursor: "pointer",
                    fontWeight: 900,
                  }}
                >
                  {showOriginalMemory ? "Recolher original completo" : "Abrir original completo"}
                </button>
              </div>

              <div
                style={{
                  border: "1px solid rgba(22,101,52,0.20)",
                  borderRadius: 16,
                  background: "rgba(255,255,255,0.90)",
                  padding: 14,
                  display: "grid",
                  gap: 10,
                }}
              >
                <span style={{ color: "#166534", fontSize: 12, fontWeight: 950 }}>Memória refinada</span>
                <strong style={{ color: "#0f172a" }}>{props.refinedTitle || props.originalTitle || "Memória refinada"}</strong>
                <div style={fullTextBox}>{refinedFull || "—"}</div>

                <button
                  type="button"
                  onClick={() => setShowRefinedMemory((v) => !v)}
                  style={{
                    justifySelf: "start",
                    border: "1px solid rgba(15,23,42,0.12)",
                    borderRadius: 12,
                    padding: "9px 11px",
                    background: "#ffffff",
                    color: "#0f172a",
                    cursor: "pointer",
                    fontWeight: 900,
                  }}
                >
                  {showRefinedMemory ? "Recolher memória refinada completa" : "Abrir memória refinada completa"}
                </button>
              </div>
            </div>

            {showOriginalMemory ? (
              <div style={manuscriptBox}>
                {originalFull || "—"}
              </div>
            ) : null}

            {showRefinedMemory ? (
              <div style={manuscriptBox}>
                {refinedFull || "—"}
              </div>
            ) : null}
          </section>

          <section style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <strong style={{ color: "#0f172a", fontSize: 17 }}>Cards de alterações</strong>
                <div style={{ color: "#64748b", fontSize: 13, marginTop: 3 }}>
                  Cada card explica a intervenção editorial sem obrigar o autor a ler um diff técnico gigante.
                </div>
              </div>
            </div>

            {!cards.length ? (
              <div style={{ color: "#64748b", fontWeight: 700 }}>Nenhuma alteração editorial estruturada para exibir.</div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 12,
                }}
              >
                {cards.map((change, idx) => (
                  <article
                    key={`editorial-change-card-${idx}`}
                    style={{
                      border: "1px solid rgba(15,23,42,0.08)",
                      borderRadius: 18,
                      background: "#ffffff",
                      padding: 15,
                      display: "grid",
                      gap: 10,
                      boxShadow: "0 10px 26px rgba(15,23,42,0.05)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                      <div style={{ display: "grid", gap: 4 }}>
                        <span
                          style={{
                            color: "#64748b",
                            fontSize: 11,
                            fontWeight: 950,
                            letterSpacing: ".12em",
                            textTransform: "uppercase",
                          }}
                        >
                          {normalizeEditorialChangeType(change.category || change.type)}
                        </span>
                        <strong style={{ color: "#0f172a", fontSize: 15 }}>{change.title || "Ajuste editorial"}</strong>
                      </div>
                    </div>

                    {change.before || change.after ? (
                      <div style={{ display: "grid", gap: 8 }}>
                        {change.before ? (
                          <div
                            style={{
                              borderRadius: 12,
                              background: "rgba(254,242,242,0.76)",
                              color: "#7f1d1d",
                              padding: "9px 10px",
                              fontSize: 13,
                              lineHeight: 1.55,
                              whiteSpace: "pre-wrap",
                              maxHeight: 180,
                              overflowY: "auto",
                            }}
                          >
                            <strong>Antes: </strong>
                            {change.before}
                          </div>
                        ) : null}
                        {change.after ? (
                          <div
                            style={{
                              borderRadius: 12,
                              background: "rgba(240,253,244,0.82)",
                              color: "#14532d",
                              padding: "9px 10px",
                              fontSize: 13,
                              lineHeight: 1.55,
                              whiteSpace: "pre-wrap",
                              maxHeight: 180,
                              overflowY: "auto",
                            }}
                          >
                            <strong>Depois: </strong>
                            {change.after}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    <div style={{ color: "#64748b", fontSize: 13, lineHeight: 1.55 }}>
                      {change.rationale || change.impact || "Ajuste leve para melhorar leitura sem alterar os fatos narrados."}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section
            style={{
              borderTop: "1px solid rgba(15,23,42,0.08)",
              paddingTop: 4,
              display: "grid",
              gap: 10,
            }}
          >
            <button
              type="button"
              onClick={() => setShowTechnicalDiff((v) => !v)}
              style={{
                justifySelf: "start",
                border: "1px solid rgba(15,23,42,0.12)",
                borderRadius: 12,
                padding: "9px 11px",
                background: "#ffffff",
                color: "#0f172a",
                cursor: "pointer",
                fontWeight: 900,
              }}
            >
              {showTechnicalDiff ? "Ocultar diff técnico" : "Ver diff técnico preservado"}
            </button>

            {showTechnicalDiff ? (
              !props.rows?.length ? (
                <div style={{ color: "#64748b", fontWeight: 700 }}>Nenhuma diferença para exibir.</div>
              ) : (
                <div style={{ display: "grid", gap: 9 }}>
                  {props.rows.map((row, idx) => (
                    <div
                      key={`${row.t}-${idx}`}
                      style={{
                        ...legacyRowStyle(row.t),
                        borderRadius: 16,
                        padding: "12px 14px",
                        whiteSpace: "pre-wrap",
                        fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
                        fontSize: 18,
                        lineHeight: 1.8,
                      }}
                    >
                      {row.t === "add" ? "+ " : row.t === "del" ? "− " : "  "}
                      {row.v}
                    </div>
                  ))}
                </div>
              )
            ) : null}
          </section>
        </div>
      </section>
    </div>
  );
}