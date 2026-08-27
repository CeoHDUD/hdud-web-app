// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryNarrativeIntelligencePanel.tsx

import type { CSSProperties } from "react";

type Editorial = Record<string, any>;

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

type Props = {
  editorial?: Editorial | null;
  history?: Editorial[];
  taxonomy?: MeiTaxonomy | null;
  taxonomyLoading?: boolean;
  loading?: boolean;
  saving?: boolean;
  regenerating?: boolean;
  error?: string | null;
  success?: string | null;
  canEdit?: boolean;
  onChange?: (next: Editorial) => void;
  onSave?: () => void;
  onRegenerate?: () => void;
};

const FALLBACK_TAXONOMY: Required<Pick<MeiTaxonomy, "life_periods" | "editorial_contexts" | "narrative_roles" | "editorial_certainty">> = {
  life_periods: [
    { code: "", label: "—" },
    { code: "BIRTH", label: "Nascimento" },
    { code: "EARLY_CHILDHOOD", label: "Primeira infância" },
    { code: "CHILDHOOD", label: "Infância" },
    { code: "ADOLESCENCE", label: "Adolescência" },
    { code: "YOUNG_ADULT", label: "Jovem adulto" },
    { code: "EARLY_CAREER", label: "Início de carreira" },
    { code: "ADULT_LIFE", label: "Vida adulta" },
    { code: "MARRIAGE", label: "Casamento" },
    { code: "FATHERHOOD", label: "Paternidade" },
    { code: "HEALTH_CRISIS", label: "Crise de saúde" },
    { code: "HDUD_ERA", label: "Era HDUD" },
    { code: "PRESENT", label: "Presente" },
  ],
  editorial_contexts: [
    { code: "LIFE", label: "Vida" },
    { code: "LOVE", label: "Amor" },
    { code: "FAMILY", label: "Família" },
    { code: "SPORT", label: "Esporte" },
    { code: "WORK", label: "Trabalho" },
    { code: "HDUD", label: "HDUD" },
    { code: "TRAVEL", label: "Viagem" },
    { code: "DAILY", label: "Cotidiano" },
    { code: "HEALTH", label: "Saúde" },
    { code: "IDENTITY", label: "Identidade" },
    { code: "CHILDHOOD", label: "Infância" },
    { code: "FRIENDSHIP", label: "Amizade" },
    { code: "EDUCATION", label: "Educação" },
    { code: "PURPOSE", label: "Propósito" },
    { code: "SPIRITUALITY", label: "Espiritualidade" },
    { code: "FINANCIAL", label: "Financeiro" },
    { code: "LOSS", label: "Perda" },
    { code: "ACHIEVEMENT", label: "Conquista" },
  ],
  narrative_roles: [
    { code: "ORIGIN", label: "Origem" },
    { code: "BACKGROUND", label: "Contexto de fundo" },
    { code: "CONTEXT", label: "Contexto" },
    { code: "INCITING_EVENT", label: "Evento inicial" },
    { code: "DISCOVERY", label: "Descoberta" },
    { code: "DECISION", label: "Decisão" },
    { code: "FIRST_STEP", label: "Primeiro passo" },
    { code: "OBSTACLE", label: "Obstáculo" },
    { code: "CONFLICT", label: "Conflito" },
    { code: "CRISIS", label: "Crise" },
    { code: "SACRIFICE", label: "Sacrifício" },
    { code: "TRANSFORMATION", label: "Transformação" },
    { code: "CLIMAX", label: "Clímax" },
    { code: "CONSEQUENCE", label: "Consequência" },
    { code: "AFTERMATH", label: "Desdobramento" },
    { code: "REFLECTION", label: "Reflexão" },
    { code: "LESSON", label: "Aprendizado" },
    { code: "LEGACY", label: "Legado" },
    { code: "EPILOGUE", label: "Epílogo" },
    { code: "EVIDENCE", label: "Evidência" },
  ],
  editorial_certainty: [
    { code: "LOW", label: "Baixa" },
    { code: "MEDIUM", label: "Média" },
    { code: "HIGH", label: "Alta" },
  ],
};

function normalizeItems(items?: TaxonomyItem[] | null, fallback: TaxonomyItem[] = []) {
  const base = Array.isArray(items) && items.length ? items : fallback;
  return base
    .filter((item) => item && String(item.code ?? "").trim() !== undefined)
    .map((item) => ({
      ...item,
      code: String(item.code ?? "").trim(),
      label: String(item.label || item.code || "—").trim(),
      sort_order: Number(item.sort_order ?? 999),
    }))
    .sort((a, b) => Number(a.sort_order ?? 999) - Number(b.sort_order ?? 999) || a.label.localeCompare(b.label));
}

function num(v: any, fallback = 0) {
  const normalized = typeof v === "string" ? v.replace(",", ".") : v;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : fallback;
}

function fieldValue(editorial: Editorial, key: string, fallback = "") {
  const v = editorial?.[key];
  if (v === null || v === undefined) return fallback;
  return String(v);
}

function optionLabel(items: TaxonomyItem[], code?: string | null) {
  const s = String(code || "").trim();
  if (!s) return "—";
  return items.find((x) => x.code === s)?.label || s;
}

export default function MemoryNarrativeIntelligencePanel({
  editorial,
  history = [],
  taxonomy = null,
  taxonomyLoading = false,
  loading = false,
  saving = false,
  regenerating = false,
  error = null,
  success = null,
  canEdit = true,
  onChange,
  onSave,
  onRegenerate,
}: Props) {
  const value = editorial || {};

  const lifePeriods = normalizeItems(taxonomy?.life_periods, FALLBACK_TAXONOMY.life_periods);
  const contexts = normalizeItems(taxonomy?.editorial_contexts, FALLBACK_TAXONOMY.editorial_contexts);
  const roles = normalizeItems(taxonomy?.narrative_roles, FALLBACK_TAXONOMY.narrative_roles);
  const certainty = normalizeItems(taxonomy?.editorial_certainty, FALLBACK_TAXONOMY.editorial_certainty);

  const update = (field: string, nextValue: any) => {
    onChange?.({
      ...value,
      [field]: nextValue,
    });
  };

  const card: CSSProperties = {
    border: "1px solid var(--hdud-border-soft, #eeeeee)",
    borderRadius: 24,
    background: "var(--hdud-surface, #ffffff)",
    boxShadow: "var(--hdud-shadow, 0 14px 30px rgba(20,20,40,.08))",
    padding: 18,
    display: "grid",
    gap: 16,
  };

  const label: CSSProperties = {
    display: "grid",
    gap: 7,
    fontSize: 12,
    fontWeight: 950,
    letterSpacing: "0.08em",
    color: "var(--hdud-text-2, #666666)",
    textTransform: "uppercase",
  };

  const input: CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    border: "1px solid var(--hdud-border, #d7dbe7)",
    borderRadius: 14,
    padding: "11px 12px",
    background: canEdit ? "var(--hdud-surface, #ffffff)" : "var(--hdud-surface-2, #fafafa)",
    color: "var(--hdud-text, #0f172a)",
    outline: "none",
    fontSize: 14,
    fontWeight: 750,
  };

  const btn: CSSProperties = {
    border: "1px solid var(--hdud-border, #d7dbe7)",
    borderRadius: 12,
    padding: "10px 13px",
    background: "var(--hdud-surface, #ffffff)",
    color: "var(--hdud-text, #0f172a)",
    cursor: canEdit ? "pointer" : "not-allowed",
    fontWeight: 900,
    fontSize: 13,
    opacity: canEdit ? 1 : 0.55,
  };

  const primaryBtn: CSSProperties = {
    ...btn,
    border: "none",
    background: "var(--hdud-btn-primary-bg, #0f172a)",
    color: "var(--hdud-btn-primary-text, #ffffff)",
  };

  const disabled = !canEdit || loading || saving || regenerating;
  const source = value?.interpretation_source || "—";
  const meiVersion = value?.classification_version || "—";

  return (
    <section style={card} data-hdud-mei-panel="taxonomy-db-v2">
      <header style={{ display: "flex", justifyContent: "space-between", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 5 }}>
          <div style={{ fontSize: 12, fontWeight: 950, letterSpacing: "0.14em", color: "var(--hdud-text-2, #666666)", textTransform: "uppercase" }}>
            Narrative Intelligence
          </div>
          <h2 style={{ margin: 0, fontSize: 20, color: "var(--hdud-text, #0f172a)" }}>
            Interpretação editorial da memória
          </h2>
          <div style={{ color: "var(--hdud-text-2, #666666)", fontSize: 13, fontWeight: 750 }}>
            MEI • versão {value?.version_number ?? "—"} • confiança IA {Math.round(num(value?.ai_confidence, 0) * 100)}%
            {taxonomyLoading ? " • carregando taxonomia..." : ""}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" style={btn} disabled={disabled} onClick={onRegenerate}>
            {regenerating ? "Regenerando..." : "Regenerar IA"}
          </button>
          <button type="button" style={primaryBtn} disabled={disabled} onClick={onSave}>
            {saving ? "Salvando..." : "Salvar interpretação"}
          </button>
        </div>
      </header>

      {loading ? <div style={{ color: "var(--hdud-text-2, #666666)", fontWeight: 750 }}>Carregando inteligência narrativa...</div> : null}

      {error ? (
        <div style={{ border: "1px solid var(--hdud-err-border, #f3bcbc)", background: "var(--hdud-err-bg, #fff5f5)", color: "var(--hdud-err-text, #a31212)", borderRadius: 12, padding: "10px 12px", fontSize: 13, fontWeight: 800 }}>
          {error}
        </div>
      ) : null}

      {success ? (
        <div style={{ border: "1px solid var(--hdud-ok-border, #cce6d0)", background: "var(--hdud-ok-bg, #f3fff5)", color: "var(--hdud-ok-text, #145a20)", borderRadius: 12, padding: "10px 12px", fontSize: 13, fontWeight: 800 }}>
          {success}
        </div>
      ) : null}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        <label style={label}>
          Período da Vida
          <select style={input} disabled={!canEdit} value={fieldValue(value, "life_period_code")} onChange={(e) => update("life_period_code", e.target.value || null)}>
            <option value="">—</option>
            {lifePeriods.filter((x) => x.code).map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
          </select>
        </label>

        <label style={label}>
          Arco Narrativo
          <input style={input} disabled={!canEdit} value={fieldValue(value, "narrative_arc_code")} onChange={(e) => update("narrative_arc_code", e.target.value)} placeholder="HDUD_FOUNDATION" />
        </label>

        <label style={label}>
          Contexto Editorial
          <select style={input} disabled={!canEdit} value={fieldValue(value, "context_code", "LIFE")} onChange={(e) => update("context_code", e.target.value)} title={fieldValue(value, "context_code", "LIFE")}>
            {contexts.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
          </select>
        </label>

        <label style={label}>
          Papel Narrativo
          <select style={input} disabled={!canEdit} value={fieldValue(value, "narrative_role_code", "CONTEXT")} onChange={(e) => update("narrative_role_code", e.target.value)} title={fieldValue(value, "narrative_role_code", "CONTEXT")}>
            {roles.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
          </select>
        </label>

        <label style={label}>
          Importância Histórica
          <input style={input} disabled={!canEdit} type="number" min={1} max={5} value={fieldValue(value, "historical_importance", "3")} onChange={(e) => update("historical_importance", Number(e.target.value))} />
        </label>

        <label style={label}>
          Importância Narrativa
          <input style={input} disabled={!canEdit} type="number" min={1} max={5} value={fieldValue(value, "narrative_importance", "3")} onChange={(e) => update("narrative_importance", Number(e.target.value))} />
        </label>

        <label style={label}>
          Peso Emocional
          <input style={input} disabled={!canEdit} type="number" min={1} max={5} value={fieldValue(value, "emotional_intensity", "3")} onChange={(e) => update("emotional_intensity", Number(e.target.value))} />
        </label>

        <label style={label}>
          Valência Emocional
          <input style={input} disabled={!canEdit} type="number" min={-2} max={2} value={fieldValue(value, "emotional_valence", "0")} onChange={(e) => update("emotional_valence", Number(e.target.value))} />
        </label>

        <label style={label}>
          Canonical Story Key
          <input style={input} disabled={!canEdit} value={fieldValue(value, "canonical_story_key")} onChange={(e) => update("canonical_story_key", e.target.value)} placeholder="STORY_HDUD" />
        </label>

        <label style={label}>
          Canonical Story Title
          <input style={input} disabled={!canEdit} value={fieldValue(value, "canonical_story_title")} onChange={(e) => update("canonical_story_title", e.target.value)} placeholder="A construção da HDUD" />
        </label>

        <label style={label}>
          Confiança da IA
          <input style={input} disabled={!canEdit} type="number" min={0} max={1} step={0.01} value={fieldValue(value, "ai_confidence", "0.75")} onChange={(e) => update("ai_confidence", Number(String(e.target.value).replace(",", ".")))} />
        </label>

        <label style={label}>
          Certeza Editorial
          <select style={input} disabled={!canEdit} value={fieldValue(value, "editorial_certainty", "MEDIUM")} onChange={(e) => update("editorial_certainty", e.target.value)} title={fieldValue(value, "editorial_certainty", "MEDIUM")}>
            {certainty.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
          </select>
        </label>
      </div>

      <label style={label}>
        Notas Editoriais
        <textarea
          style={{ ...input, minHeight: 120, resize: "vertical", lineHeight: 1.5, fontWeight: 650 }}
          disabled={!canEdit}
          value={fieldValue(value, "editorial_notes")}
          onChange={(e) => update("editorial_notes", e.target.value)}
          placeholder="Síntese editorial da IA sobre o papel desta memória."
        />
      </label>

      <div style={{ borderTop: "1px solid var(--hdud-border-soft, #eeeeee)", paddingTop: 12, display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", color: "var(--hdud-text-2, #666666)", fontSize: 12, fontWeight: 800 }}>
        <span>Fonte: {source}</span>
        <span>Versão MEI: {meiVersion}</span>
        <span>Histórico: {history.length} versão(ões)</span>
      </div>

      <div style={{ color: "var(--hdud-text-2, #666666)", fontSize: 11, fontWeight: 700 }}>
        Códigos preservados: contexto {fieldValue(value, "context_code", "—")} ({optionLabel(contexts, value?.context_code)}), papel {fieldValue(value, "narrative_role_code", "—")} ({optionLabel(roles, value?.narrative_role_code)}).
      </div>
    </section>
  );
}
