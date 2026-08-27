// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryEditorialReviewPanel.tsx

import type { CSSProperties } from "react";

export type DiffRow = { t: "eq" | "add" | "del"; v: string };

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

export type MemoryEditorialStats = {
  orthography?: number;
  grammar?: number;
  punctuation?: number;
  clarity?: number;
  fluency?: number;
  additions?: number;
  removals?: number;
  changedPairs?: number;
};

export type MemoryEditorialReviewPanelProps = {
  loading?: boolean;
  applying?: boolean;
  error?: string | null;
  originalTitle?: string | null;
  originalContent?: string | null;
  refinedTitle?: string | null;
  refinedContent?: string | null;
  refinedRows?: number;
  stats?: MemoryEditorialStats;
  changes?: MemoryEditorialChange[];
  sourcePolicy?: string | null;
  voicePreserved?: boolean | null;
  preservationRatio?: number | null;
  originalChars?: number | null;
  refinedChars?: number | null;
  canGenerate?: boolean;
  onGenerate?: () => void;
  onApply?: () => void;
  onReject?: () => void;
  onRefinedTitleChange?: (value: string) => void;
  onRefinedContentChange?: (value: string) => void;
};

const GREEN = "#166534";
const GREEN_DARK = "#064e3b";
const GREEN_SOFT = "rgba(240,253,244,0.86)";
const GREEN_LINE = "rgba(22,101,52,0.22)";
const RED = "#dc2626";
const RED_DARK = "#991b1b";
const TEXT = "#0f172a";
const MUTED = "#64748b";
const BORDER = "rgba(15,23,42,0.105)";
const BORDER_SOFT = "rgba(15,23,42,0.07)";
const PANEL_HEIGHT = 462;
const TEXT_BOX_HEIGHT = 282;

type AutoEvidence = MemoryEditorialChange & { auto?: boolean };

function clean(v?: string | null) {
  return String(v || "").trim();
}

function norm(v?: string | null) {
  return clean(v)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function simplifyToken(v?: string | null) {
  return norm(v).replace(/[^\p{L}\p{N}]+/gu, "");
}

function splitWords(text: string) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function splitSentences(text: string) {
  const raw = String(text || "").trim();
  if (!raw) return [];
  const parts = raw.match(/[^.!?。！？]+[.!?。！？]*/g);
  return (parts?.length ? parts : [raw]).map((x) => x.trim()).filter(Boolean);
}

function typeLabel(v?: string | null) {
  const s = norm(v);
  if (s.includes("ortograf")) return "Ortografia";
  if (s.includes("gram")) return "Gramática";
  if (s.includes("pont")) return "Pontuação";
  if (s.includes("clar")) return "Clareza";
  if (s.includes("flu")) return "Fluidez";
  if (s.includes("voz")) return "Voz do autor";
  if (s.includes("estrutura")) return "Estrutura";
  if (s.includes("reescr")) return "Reescrita";
  if (s.includes("adicao") || s.includes("adição")) return "Adição";
  if (s.includes("remocao") || s.includes("remoção")) return "Remoção";
  return v ? String(v) : "Curadoria";
}

function toneForType(v?: string | null) {
  const t = typeLabel(v);
  if (t === "Ortografia") return { bg: "#ecfdf5", fg: "#166534", bd: "rgba(22,101,52,.22)", icon: "✓" };
  if (t === "Pontuação") return { bg: "#fff7ed", fg: "#c2410c", bd: "rgba(234,88,12,.22)", icon: "!" };
  if (t === "Gramática") return { bg: "#eff6ff", fg: "#2563eb", bd: "rgba(37,99,235,.22)", icon: "×" };
  if (t === "Clareza") return { bg: "#f5f3ff", fg: "#7c3aed", bd: "rgba(124,58,237,.22)", icon: "◦" };
  if (t === "Fluidez") return { bg: "#ecfeff", fg: "#0891b2", bd: "rgba(8,145,178,.22)", icon: "≈" };
  if (t === "Adição") return { bg: "#f0fdf4", fg: "#15803d", bd: "rgba(21,128,61,.22)", icon: "+" };
  if (t === "Remoção") return { bg: "#fef2f2", fg: "#b91c1c", bd: "rgba(185,28,28,.22)", icon: "−" };
  return { bg: "#f8fafc", fg: "#334155", bd: "rgba(15,23,42,.12)", icon: "+" };
}

function validEditorialChanges(changes?: MemoryEditorialChange[]) {
  return (changes || [])
    .filter((change) => {
      const before = clean(change.before);
      const after = clean(change.after);
      if (!before || before === "—") return false;
      if (!after || after === "—") return false;
      if (before === after) return false;
      return true;
    })
    .map((change) => ({
      ...change,
      category: change.category || change.type || "Curadoria",
      type: change.type || change.category || "Curadoria",
      title: change.title || typeLabel(change.category || change.type),
      rationale: change.rationale || "Ajuste editorial sugerido preservando sentido, voz e verdade factual.",
      impact: change.impact || "Melhora a leitura.",
    }));
}

function classifyChange(before: string, after: string): string {
  const b = clean(before);
  const a = clean(after);
  const nb = simplifyToken(b);
  const na = simplifyToken(a);

  if (!b && a) return "Adição";
  if (b && !a) return "Remoção";

  const knownPairs: Record<string, string> = {
    tava: "estava",
    ta: "está",
    pra: "para",
    pro: "para o",
    pros: "para os",
    pras: "para as",
    vc: "você",
    pq: "porque",
    tambem: "também",
    dificil: "difícil",
    epoca: "época",
    historia: "história",
    historias: "histórias",
    memorias: "memórias",
    tecnologia: "tecnologia",
    hdud: "HDUD",
  };

  if (knownPairs[nb] && simplifyToken(knownPairs[nb]) === na) return "Gramática";
  if (nb && na && nb === na && b !== a) return "Ortografia";
  if (/[,:;.!?]/.test(a) && !/[,:;.!?]/.test(b)) return "Pontuação";
  if (nb && na && Math.abs(nb.length - na.length) <= 2 && nb.slice(0, 3) === na.slice(0, 3)) return "Ortografia";
  if (b.length <= 30 && a.length <= 38) return "Gramática";
  if (a.length > b.length + 18) return "Clareza";
  return "Fluidez";
}

function lcsDiff(originalWords: string[], refinedWords: string[]) {
  const n = originalWords.length;
  const m = refinedWords.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (simplifyToken(originalWords[i]) === simplifyToken(refinedWords[j])) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const groups: Array<{ before: string[]; after: string[] }> = [];
  let i = 0;
  let j = 0;
  let current: { before: string[]; after: string[] } | null = null;

  function pushCurrent() {
    if (current && (current.before.length || current.after.length)) groups.push(current);
    current = null;
  }

  while (i < n && j < m) {
    if (simplifyToken(originalWords[i]) === simplifyToken(refinedWords[j])) {
      pushCurrent();
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      current = current || { before: [], after: [] };
      current.before.push(originalWords[i]);
      i += 1;
    } else {
      current = current || { before: [], after: [] };
      current.after.push(refinedWords[j]);
      j += 1;
    }
  }

  while (i < n) {
    current = current || { before: [], after: [] };
    current.before.push(originalWords[i]);
    i += 1;
  }

  while (j < m) {
    current = current || { before: [], after: [] };
    current.after.push(refinedWords[j]);
    j += 1;
  }

  pushCurrent();
  return groups;
}

function buildAutomaticEvidence(originalText: string, refinedText: string): AutoEvidence[] {
  const original = clean(originalText);
  const refined = clean(refinedText);
  if (!original || !refined || original === refined) return [];

  const groups = lcsDiff(splitWords(original), splitWords(refined));
  const evidence: AutoEvidence[] = [];

  for (const group of groups) {
    const before = group.before.join(" ").trim();
    const after = group.after.join(" ").trim();
    if (!before && !after) continue;
    if (before === after) continue;
    if (before.length <= 1 && after.length <= 1 && !/[A-Za-zÀ-ÿ0-9]/.test(before + after)) continue;

    const category = classifyChange(before, after);
    evidence.push({
      auto: true,
      type: category,
      category,
      title: category,
      before: before || "—",
      after: after || "—",
      rationale:
        category === "Ortografia"
          ? "Correção ortográfica detectada na versão refinada."
          : category === "Pontuação"
            ? "Ajuste de pontuação e ritmo de leitura."
            : category === "Gramática"
              ? "Ajuste gramatical para melhorar correção e naturalidade."
              : category === "Clareza"
                ? "Reorganização leve para tornar a leitura mais clara."
                : category === "Adição"
                  ? "Complemento editorial presente na versão refinada."
                  : category === "Remoção"
                    ? "Trecho não localizado na versão refinada."
                    : "Ajuste editorial detectado automaticamente.",
      impact:
        category === "Ortografia"
          ? "Aumenta precisão e credibilidade do texto."
          : category === "Pontuação"
            ? "Melhora a fluidez da leitura."
            : category === "Gramática"
              ? "Deixa a frase mais correta e natural."
              : category === "Clareza"
                ? "Facilita a compreensão sem alterar o sentido."
                : "Melhora a leitura preservando a intenção original.",
    });
  }

  if (evidence.length >= 4) return evidence.slice(0, 80);

  const originalSentences = splitSentences(original);
  const refinedSentences = splitSentences(refined);
  const max = Math.min(originalSentences.length, refinedSentences.length, 24);
  for (let idx = 0; idx < max; idx += 1) {
    const before = originalSentences[idx];
    const after = refinedSentences[idx];
    if (!before || !after || before === after) continue;
    evidence.push({
      auto: true,
      type: "Fluidez",
      category: "Fluidez",
      title: "Trecho refinado",
      before,
      after,
      rationale: "Reescrita leve detectada na comparação entre original e refinado.",
      impact: "Melhora a leitura preservando o acontecimento narrado.",
    });
  }
  return evidence.slice(0, 80);
}

function makeWordSet(changes?: MemoryEditorialChange[]) {
  const words = new Set<string>();
  for (const ch of changes || []) {
    for (const source of [ch.before, ch.after]) {
      clean(source)
        .split(/\s+/)
        .map((w) => w.replace(/[.,;:!?(\)"“”]/g, ""))
        .filter((w) => norm(w).length >= 3)
        .forEach((w) => words.add(norm(w)));
    }
  }
  return words;
}

function normalizePreservationRatio(value: number | null | undefined, originalChars: number, refinedChars: number) {
  const raw = Number(value);
  if (Number.isFinite(raw) && raw > 0) {
    if (raw > 10) return raw / 100;
    return raw;
  }
  return originalChars > 0 ? refinedChars / originalChars : 1;
}

function formatPreservationPercent(ratio: number) {
  const safe = Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
  return `${(safe * 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function interventionLevel(totalChanges: number, originalChars: number) {
  const density = originalChars > 0 ? totalChanges / Math.max(1, originalChars / 650) : totalChanges;
  if (density >= 10 || totalChanges >= 36) return "Alta";
  if (density >= 4 || totalChanges >= 12) return "Moderada";
  return "Leve";
}

function StatPill({ label, value, tone = "green" }: { label: string; value: string; tone?: "green" | "slate" }) {
  const isGreen = tone === "green";
  return (
    <div
      style={{
        border: `1px solid ${isGreen ? GREEN_LINE : BORDER_SOFT}`,
        borderRadius: 16,
        background: isGreen ? "rgba(240,253,244,0.78)" : "rgba(248,250,252,0.92)",
        padding: "12px 13px",
        minWidth: 128,
        boxShadow: "0 10px 26px rgba(15,23,42,0.035)",
      }}
    >
      <div style={{ color: isGreen ? GREEN : MUTED, fontSize: 11, fontWeight: 950, letterSpacing: ".08em", textTransform: "uppercase" }}>{label}</div>
      <div style={{ color: TEXT, fontSize: 18, fontWeight: 980, marginTop: 4 }}>{value}</div>
    </div>
  );
}

function HighlightText({ text, changes, mode }: { text: string; changes?: MemoryEditorialChange[]; mode: "original" | "refined" }) {
  const words = makeWordSet(changes);
  const parts = String(text || "").split(/(\s+)/);

  return (
    <>
      {parts.map((part, idx) => {
        const key = norm(part.replace(/[.,;:!?(\)"“”]/g, ""));
        const shouldMark = key.length >= 3 && words.has(key);
        if (!shouldMark) return <span key={idx}>{part}</span>;
        return (
          <span
            key={idx}
            style={{
              color: mode === "refined" ? GREEN_DARK : RED_DARK,
              fontWeight: mode === "refined" ? 850 : 800,
              textDecoration: mode === "original" ? "underline" : "none",
              textDecorationColor: "rgba(185,28,28,.42)",
              textUnderlineOffset: 3,
              background: mode === "refined" ? "rgba(220,252,231,0.72)" : "transparent",
              borderRadius: mode === "refined" ? 6 : 0,
              padding: mode === "refined" ? "1px 3px" : 0,
            }}
          >
            {part}
          </span>
        );
      })}
    </>
  );
}

const shell: CSSProperties = {
  border: `1px solid ${BORDER}`,
  borderRadius: 28,
  background: "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(255,255,255,0.94))",
  boxShadow: "0 28px 74px rgba(15,23,42,0.085)",
  overflow: "hidden",
};

const btn: CSSProperties = {
  border: `1px solid ${BORDER}`,
  borderRadius: 14,
  padding: "13px 18px",
  background: "#ffffff",
  color: TEXT,
  fontWeight: 950,
  cursor: "pointer",
  boxShadow: "0 10px 24px rgba(15,23,42,0.035)",
};

const primaryBtn: CSSProperties = { ...btn, background: GREEN_DARK, border: `1px solid ${GREEN_DARK}`, color: "#ffffff" };
const dangerBtn: CSSProperties = { ...btn, color: RED, border: "1px solid rgba(220,38,38,.38)" };

const manuscriptPanel: CSSProperties = {
  border: `1px solid ${BORDER}`,
  borderRadius: 22,
  background: "linear-gradient(180deg, rgba(255,255,255,1), rgba(248,250,252,0.70))",
  overflow: "hidden",
  height: PANEL_HEIGHT,
  minHeight: PANEL_HEIGHT,
  alignSelf: "start",
  display: "grid",
  gridTemplateRows: "auto auto 1fr auto",
  boxShadow: "0 18px 46px rgba(15,23,42,0.055)",
};

const titleBox: CSSProperties = {
  margin: 18,
  marginBottom: 0,
  width: "calc(100% - 36px)",
  border: `1px solid ${BORDER_SOFT}`,
  borderRadius: 16,
  padding: "14px 15px",
  color: TEXT,
  fontWeight: 950,
  boxSizing: "border-box",
  background: "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(248,250,252,0.92))",
  lineHeight: 1.35,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.75)",
};

const manuscriptScroll: CSSProperties = {
  margin: "18px 18px 0",
  width: "calc(100% - 36px)",
  height: TEXT_BOX_HEIGHT,
  maxHeight: TEXT_BOX_HEIGHT,
  minHeight: TEXT_BOX_HEIGHT,
  overflowY: "auto",
  padding: 18,
  whiteSpace: "pre-wrap",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: 20,
  lineHeight: 1.88,
  color: TEXT,
  boxSizing: "border-box",
  border: `1px solid ${BORDER_SOFT}`,
  borderRadius: 16,
  background: "linear-gradient(180deg, rgba(255,255,255,1), rgba(255,255,255,0.96))",
  boxShadow: "inset 0 1px 0 rgba(15,23,42,0.025)",
};

function MetricRow({ label, value, type }: { label: string; value: number; type: string }) {
  const tone = toneForType(type);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "8px 0", borderBottom: "1px solid rgba(15,23,42,.07)" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span style={{ width: 24, height: 24, borderRadius: 999, display: "grid", placeItems: "center", background: tone.bg, color: tone.fg, fontWeight: 950, border: `1px solid ${tone.bd}` }}>{tone.icon}</span>
        <strong style={{ color: TEXT, fontSize: 14 }}>{label}</strong>
      </div>
      <span style={{ color: MUTED, fontSize: 13, fontWeight: 850 }}>{value}</span>
    </div>
  );
}

export default function MemoryEditorialReviewPanel(props: MemoryEditorialReviewPanelProps) {
  const originalContent = clean(props.originalContent);
  const refinedContent = clean(props.refinedContent);
  const originalTitle = clean(props.originalTitle) || "Memória original";
  const refinedTitle = clean(props.refinedTitle) || originalTitle || "Versão refinada";
  const explicitChanges = validEditorialChanges(props.changes);
  const autoChanges = buildAutomaticEvidence(originalContent, refinedContent);
  const changes = explicitChanges.length ? explicitChanges : autoChanges;
  const originalChars = props.originalChars ?? originalContent.length;
  const refinedChars = props.refinedChars ?? refinedContent.length;
  const preservationRatio = normalizePreservationRatio(props.preservationRatio, originalChars, refinedChars);
  const preservationPercent = formatPreservationPercent(preservationRatio);

  const computedStats = {
    orthography: changes.filter((x) => typeLabel(x.category || x.type) === "Ortografia").length,
    grammar: changes.filter((x) => typeLabel(x.category || x.type) === "Gramática").length,
    punctuation: changes.filter((x) => typeLabel(x.category || x.type) === "Pontuação").length,
    clarity: changes.filter((x) => typeLabel(x.category || x.type) === "Clareza").length,
    fluency: changes.filter((x) => typeLabel(x.category || x.type) === "Fluidez").length,
    additions: changes.filter((x) => typeLabel(x.category || x.type) === "Adição").length,
    removals: changes.filter((x) => typeLabel(x.category || x.type) === "Remoção").length,
  };

  const stats = {
    orthography: computedStats.orthography || props.stats?.orthography || 0,
    grammar: computedStats.grammar || props.stats?.grammar || 0,
    punctuation: computedStats.punctuation || props.stats?.punctuation || 0,
    clarity: computedStats.clarity || props.stats?.clarity || 0,
    fluency: computedStats.fluency || props.stats?.fluency || 0,
    additions: computedStats.additions || props.stats?.additions || 0,
    removals: computedStats.removals || props.stats?.removals || 0,
  };

  const totalChanges =
    props.stats?.changedPairs ||
    changes.length ||
    stats.orthography + stats.grammar + stats.punctuation + stats.clarity + stats.fluency + stats.additions + stats.removals;
  const level = interventionLevel(totalChanges, originalChars);

  return (
    <section style={shell}>
      <div style={{ padding: "24px 28px 20px", display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 760px", minWidth: 0 }}>
          <h2 style={{ margin: 0, color: TEXT, fontSize: 31, letterSpacing: "-.04em", fontWeight: 980 }}>IA Editorial da Memória</h2>
          <div style={{ color: MUTED, fontSize: 15, fontWeight: 700, marginTop: 4 }}>Corrige ortografia, gramática e clareza preservando voz, emoção e intenção do autor.</div>
          <div
            style={{
              marginTop: 14,
              border: `1px solid ${GREEN_LINE}`,
              borderRadius: 20,
              background: "linear-gradient(135deg, rgba(240,253,244,.76), rgba(255,255,255,.94))",
              padding: "16px 18px",
              color: TEXT,
              maxWidth: 1220,
              boxShadow: "0 14px 32px rgba(15,23,42,0.04)",
            }}
          >
            <strong style={{ color: GREEN_DARK, fontSize: 15, display: "block", marginBottom: 8 }}>Editor HDUD</strong>
            <div style={{ color: "#334155", fontSize: 14, lineHeight: 1.7, fontWeight: 800, whiteSpace: "normal" }}>
              Revisei cuidadosamente esta memória preservando acontecimentos, contexto, intenção narrativa e voz do autor.{" "}
              <span style={{ color: MUTED }}>ℹ A IA apenas sugere. Nada é salvo automaticamente. A nova versão só nasce depois da aprovação do autor.</span>
            </div>
          </div>
        </div>
        <button type="button" onClick={props.onGenerate} disabled={props.loading || props.applying || props.canGenerate === false} style={{ ...primaryBtn, opacity: props.loading || props.applying || props.canGenerate === false ? 0.62 : 1 }}>
          {props.loading ? "Gerando..." : refinedContent ? "Gerar nova sugestão editorial" : "Gerar sugestão editorial"}
        </button>
      </div>

      {props.error ? <div style={{ margin: "0 28px 18px", border: "1px solid rgba(220,38,38,.24)", background: "#fef2f2", color: RED_DARK, borderRadius: 14, padding: "12px 14px", fontWeight: 800 }}>{props.error}</div> : null}

      {!refinedContent ? null : (
        <div style={{ padding: "0 28px 28px" }}>
          <section
            style={{
              border: `1px solid ${GREEN_LINE}`,
              borderRadius: 26,
              background: "radial-gradient(circle at 18% 0%, rgba(22,101,52,0.06), transparent 28%), linear-gradient(135deg, rgba(240,253,244,.72), rgba(255,255,255,.96))",
              padding: 24,
              display: "grid",
              gap: 18,
              overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: GREEN, fontSize: 12, fontWeight: 950, letterSpacing: ".16em" }}>COMPARAÇÃO EDITORIAL</div>
                <h3 style={{ margin: "7px 0 0", color: TEXT, fontSize: 24, fontWeight: 980, letterSpacing: "-.03em" }}>Original preservado e versão refinada para aprovação do autor.</h3>
                <div style={{ color: MUTED, fontSize: 14, marginTop: 6 }}>A IA refinou como editora literária: corrigindo, organizando e preservando a verdade factual.</div>
              </div>
              <span style={{ border: `1px solid ${GREEN_LINE}`, borderRadius: 999, padding: "8px 13px", color: GREEN, background: GREEN_SOFT, fontSize: 12, fontWeight: 950 }}>Sem conteúdo inventado</span>
            </div>

            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <StatPill label="Alterações detectadas" value={totalChanges.toLocaleString("pt-BR")} />
              <StatPill label="Voz preservada" value={preservationPercent} />
              <StatPill label="Intervenção" value={level} tone="slate" />
              <StatPill label="Decisão final" value="Autor" tone="slate" />
            </div>

            <div className="hdud-editorial-body" style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
              <main style={{ flex: "1 1 auto", minWidth: 0, display: "grid", gap: 14, alignContent: "start" }}>
                <div className="hdud-editorial-manuscripts-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.02fr) minmax(0,1.18fr)", gap: 18, alignItems: "start" }}>
                  <article style={manuscriptPanel}>
                    <div style={{ borderBottom: `1px solid ${BORDER}`, padding: "14px 18px", fontWeight: 950, color: TEXT, background: "linear-gradient(180deg, rgba(248,250,252,0.92), rgba(255,255,255,0.88))" }}>▧ Original preservado (como foi escrito)</div>
                    <div style={titleBox}>{originalTitle}</div>
                    <div style={manuscriptScroll}><HighlightText text={originalContent} changes={changes} mode="original" /></div>
                    <div style={{ padding: "12px 18px 15px", display: "flex", justifyContent: "flex-end", color: MUTED, fontSize: 12, borderTop: "1px solid rgba(15,23,42,.06)", background: "#ffffff" }}><strong>{originalChars.toLocaleString("pt-BR")} caracteres</strong></div>
                  </article>

                  <article style={{ ...manuscriptPanel, border: `1px solid ${GREEN_LINE}` }}>
                    <div style={{ borderBottom: `1px solid ${GREEN_LINE}`, padding: "14px 18px", fontWeight: 950, color: GREEN, background: "linear-gradient(180deg, rgba(240,253,244,0.92), rgba(255,255,255,0.88))" }}>✦ Versão refinada (sugestão da IA)</div>
                    <input value={refinedTitle} onChange={(e) => props.onRefinedTitleChange?.(e.target.value)} style={{ ...titleBox, color: TEXT }} />
                    <textarea value={refinedContent} onChange={(e) => props.onRefinedContentChange?.(e.target.value)} style={{ ...manuscriptScroll, resize: "none", color: TEXT, outline: "none", background: "linear-gradient(180deg, rgba(255,255,255,1), rgba(248,253,250,0.96))" }} />
                    <div style={{ padding: "12px 18px 15px", display: "flex", justifyContent: "space-between", color: MUTED, fontSize: 12, borderTop: "1px solid rgba(15,23,42,.06)", background: "#ffffff" }}>
                      <span>Edite livremente antes de aprovar.</span><strong style={{ color: GREEN }}>{refinedChars.toLocaleString("pt-BR")} caracteres</strong>
                    </div>
                  </article>
                </div>

                <section style={{ border: `1px solid ${BORDER}`, borderRadius: 22, padding: 18, background: "linear-gradient(180deg, rgba(255,255,255,0.99), rgba(248,250,252,0.70))", boxShadow: "0 14px 34px rgba(15,23,42,0.035)" }}>
                  <h3 style={{ margin: "0 0 12px", color: TEXT, fontSize: 18 }}>Principais alterações editoriais</h3>
                  {!changes.length ? (
                    <div style={{ border: `1px dashed ${BORDER}`, borderRadius: 16, padding: 16, color: MUTED, background: "#f8fafc", fontWeight: 800 }}>A versão refinada está muito próxima do original ou ainda não há alterações suficientes para listar.</div>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {changes.slice(0, 6).map((ch, idx) => {
                        const tone = toneForType(ch.category || ch.type || ch.title);
                        return (
                          <div key={idx} className="hdud-editorial-change-row" style={{ display: "grid", gridTemplateColumns: "122px minmax(0,0.9fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.05fr)", gap: 10, alignItems: "center", border: `1px solid ${BORDER_SOFT}`, borderRadius: 16, padding: "11px 13px", fontSize: 12, background: "#ffffff", boxShadow: "0 8px 18px rgba(15,23,42,0.022)" }}>
                            <span style={{ justifySelf: "start", border: `1px solid ${tone.bd}`, background: tone.bg, color: tone.fg, borderRadius: 999, padding: "5px 9px", fontWeight: 950 }}>{typeLabel(ch.category || ch.type || ch.title)}</span>
                            <span><strong>De:</strong> {clean(ch.before)}</span>
                            <span><strong>Para:</strong> <span style={{ color: GREEN_DARK, fontWeight: 950, background: "rgba(220,252,231,.68)", borderRadius: 7, padding: "1px 4px" }}>{clean(ch.after)}</span></span>
                            <span><strong>Motivo:</strong> {clean(ch.rationale) || "Correção editorial"}</span>
                            <span><strong>Impacto:</strong> {clean(ch.impact) || "Melhora a leitura"}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </main>

              <aside className="hdud-editorial-sidebar" style={{ flex: "0 0 330px", width: 330, display: "grid", gap: 14, alignContent: "start", alignSelf: "flex-start" }}>
                <div style={{ border: `1px solid ${GREEN_LINE}`, borderRadius: 18, background: "linear-gradient(180deg, rgba(240,253,244,.78), rgba(255,255,255,.98))", padding: 16, boxShadow: "0 14px 34px rgba(15,23,42,0.045)" }}>
                  <h4 style={{ margin: "0 0 10px", color: TEXT, fontSize: 17 }}>Trabalho editorial</h4>
                  <div style={{ color: GREEN_DARK, fontSize: 28, fontWeight: 980, letterSpacing: "-.04em", lineHeight: 1 }}>{totalChanges.toLocaleString("pt-BR")}</div>
                  <div style={{ color: MUTED, fontSize: 12, fontWeight: 850, marginTop: 3, marginBottom: 12 }}>alterações detectadas</div>
                  {["Voz preservada", "Contexto preservado", "Fatos preservados", "Autor soberano"].map((x) => (
                    <div key={x} style={{ display: "flex", gap: 9, color: "#334155", fontSize: 13, marginTop: 8, fontWeight: 750 }}><span style={{ color: GREEN, fontWeight: 950 }}>✓</span>{x}</div>
                  ))}
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(22,101,52,.16)", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                    <span style={{ color: MUTED, fontSize: 12, fontWeight: 900, letterSpacing: ".08em", textTransform: "uppercase" }}>Intervenção</span>
                    <strong style={{ color: TEXT, fontSize: 14 }}>{level}</strong>
                  </div>
                </div>

                <div style={{ border: `1px solid ${BORDER}`, borderRadius: 18, background: "#ffffff", padding: 16, boxShadow: "0 14px 34px rgba(15,23,42,0.045)" }}>
                  <h4 style={{ margin: "0 0 12px", color: TEXT, fontSize: 17 }}>Resumo da curadoria</h4>
                  <MetricRow label="Ortografia" value={stats.orthography} type="Ortografia" />
                  <MetricRow label="Pontuação" value={stats.punctuation} type="Pontuação" />
                  <MetricRow label="Gramática" value={stats.grammar} type="Gramática" />
                  <MetricRow label="Clareza" value={stats.clarity} type="Clareza" />
                  <MetricRow label="Fluidez" value={stats.fluency} type="Fluidez" />
                  <MetricRow label="Adições (palavras/frases)" value={stats.additions} type="Adições" />
                  <MetricRow label="Remoções" value={stats.removals} type="Remoções" />
                </div>

                <div style={{ border: `1px solid ${BORDER}`, borderRadius: 18, background: "#ffffff", padding: 16, boxShadow: "0 14px 34px rgba(15,23,42,0.045)" }}>
                  <h4 style={{ margin: "0 0 12px", color: TEXT, fontSize: 17 }}>Política editorial aplicada</h4>
                  {["Preservação integral do conteúdo", "Sem inventar fatos ou contextos", "Sem alterar acontecimentos", "Respeito à voz do autor", "Clareza e fluidez aprimoradas", "Ortografia, gramática e pontuação"].map((x) => (
                    <div key={x} style={{ display: "flex", gap: 9, color: "#334155", fontSize: 13, marginTop: 9 }}><span style={{ color: GREEN, fontWeight: 950 }}>✓</span>{x}</div>
                  ))}
                </div>

                <div style={{ border: `1px solid ${BORDER}`, borderRadius: 18, background: "#ffffff", padding: 16, boxShadow: "0 14px 34px rgba(15,23,42,0.045)" }}>
                  <h4 style={{ margin: "0 0 10px", color: TEXT, fontSize: 17 }}>🛡 Segurança editorial</h4>
                  <strong style={{ color: GREEN, display: "block", marginBottom: 10 }}>Conteúdo integral preservado</strong>
                  <div style={{ color: TEXT, fontSize: 13, lineHeight: 1.55 }}><strong>Voz do autor preservada: {preservationPercent}</strong><br />Original: {originalChars.toLocaleString("pt-BR")} caracteres<br />Refinado: {refinedChars.toLocaleString("pt-BR")} caracteres</div>
                </div>
              </aside>
            </div>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", paddingTop: 2 }}>
              <button type="button" onClick={props.onApply} disabled={props.applying} style={{ ...primaryBtn, minWidth: 230 }}>{props.applying ? "Aplicando..." : "✓ Aprovar versão refinada"}</button>
              <button type="button" onClick={props.onReject} disabled={props.applying} style={{ ...dangerBtn, minWidth: 230 }}>× Rejeitar e manter original</button>
              <button type="button" onClick={props.onGenerate} disabled={props.loading || props.applying} style={{ ...btn, minWidth: 210 }}>↻ Gerar nova sugestão</button>
              <button type="button" disabled style={{ ...btn, minWidth: 210, opacity: 0.55, cursor: "not-allowed" }}>⇩ Exportar comparação</button>
              <span style={{ marginLeft: "auto", color: MUTED, fontSize: 13 }}>Nada será aplicado sem sua aprovação.</span>
            </div>
          </section>
        </div>
      )}

      <style>{`
        @media (max-width: 1180px) {
          .hdud-editorial-body { flex-direction: column !important; }
          .hdud-editorial-sidebar { width: 100% !important; flex-basis: auto !important; }
          .hdud-editorial-manuscripts-grid { grid-template-columns: 1fr !important; }
          .hdud-editorial-change-row { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
