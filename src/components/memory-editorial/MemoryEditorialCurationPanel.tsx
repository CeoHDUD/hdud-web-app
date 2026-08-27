// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryEditorialCurationPanel.tsx

import type { CSSProperties } from "react";

type Editorial = Record<string, any>;
type TaxonomyItem = { code: string; label: string; description?: string | null; sort_order?: number | null };
type MeiTaxonomy = { life_periods?: TaxonomyItem[]; editorial_contexts?: TaxonomyItem[]; narrative_roles?: TaxonomyItem[] };

type Props = {
  editorial?: Editorial | null;
  taxonomy?: MeiTaxonomy | null;
  taxonomyLoading?: boolean;
  contextsLoading?: boolean;
  rolesLoading?: boolean;
  pathLoading?: boolean;
  pathStatus?: "idle" | "valid" | "invalid";
  loading?: boolean;
  saving?: boolean;
  error?: string | null;
  success?: string | null;
  canEdit?: boolean;
  embedded?: boolean;
  onChange?: (next: Editorial) => void;
  onLifePeriodChange?: (value: string) => void | Promise<void>;
  onContextChange?: (value: string) => void | Promise<void>;
  onNarrativeRoleChange?: (value: string) => void | Promise<void>;
  onRetryLifePeriods?: () => void;
  onRetryContexts?: () => void;
  onRetryRoles?: () => void;
  onSave?: () => void;
};

function normalizeItems(items?: TaxonomyItem[] | null) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && String(item.code || "").trim())
    .map((item) => ({ ...item, code: String(item.code).trim(), label: String(item.label || item.code).trim(), sort_order: Number(item.sort_order ?? 999) }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }) || a.code.localeCompare(b.code, "pt-BR", { sensitivity: "base" }));
}

function getValue(editorial: Editorial, keys: string[]) {
  for (const key of keys) {
    const value = editorial?.[key];
    if (value != null && String(value).trim()) return String(value).trim();
  }
  return "";
}

function SelectField(props: {
  step: number;
  label: string;
  help: string;
  value: string;
  items: TaxonomyItem[];
  loading?: boolean;
  disabled?: boolean;
  placeholder: string;
  emptyText: string;
  onRetry?: () => void;
  onChange: (value: string) => void;
}) {
  const hasItems = props.items.length > 0;
  const disabled = Boolean(props.disabled || props.loading || !hasItems);
  const selectStyle: CSSProperties = {
    width: "100%", boxSizing: "border-box", border: "1px solid var(--hdud-border, #d7dbe7)",
    borderRadius: 16, padding: "12px 13px", background: disabled ? "var(--hdud-surface-2, #fafafa)" : "var(--hdud-surface, #fff)",
    color: "var(--hdud-text, #0f172a)", fontSize: 14, fontWeight: 800, cursor: disabled ? "not-allowed" : "pointer",
  };

  return (
    <label style={{ display: "grid", gap: 8, minWidth: 0 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 900, color: "var(--hdud-text, #0f172a)" }}>
        <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", width: 24, height: 24, borderRadius: 999, border: "1px solid var(--hdud-border-soft, #eee)", background: "var(--hdud-surface-2, #fafafa)", fontSize: 11 }}>{props.step}</span>
        {props.label}
      </span>
      <select aria-label={props.label} aria-busy={props.loading || undefined} value={props.value} disabled={disabled} style={selectStyle} onChange={(e) => props.onChange(e.target.value)}>
        <option value="">{props.loading ? "Carregando..." : hasItems ? props.placeholder : props.emptyText}</option>
        {props.items.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>
      <span style={{ color: "var(--hdud-text-2, #666)", fontSize: 12, fontWeight: 650, lineHeight: 1.45 }}>
        {props.loading ? "Consultando o Narrative Taxonomy Graph..." : props.help}
      </span>
      {!props.loading && !hasItems && !props.disabled && props.onRetry ? (
        <button type="button" onClick={props.onRetry} style={{ justifySelf: "start", border: "1px solid var(--hdud-border, #d7dbe7)", borderRadius: 10, padding: "7px 10px", background: "var(--hdud-surface, #fff)", color: "var(--hdud-text, #0f172a)", cursor: "pointer", fontSize: 12, fontWeight: 850 }}>Tentar novamente</button>
      ) : null}
    </label>
  );
}

export default function MemoryEditorialCurationPanel({
  editorial, taxonomy = null, taxonomyLoading = false, contextsLoading = false, rolesLoading = false,
  pathLoading = false, pathStatus = "idle", loading = false, saving = false, error = null, success = null,
  canEdit = true, embedded = false, onChange, onLifePeriodChange, onContextChange, onNarrativeRoleChange,
  onRetryLifePeriods, onRetryContexts, onRetryRoles, onSave,
}: Props) {
  const value = editorial || {};
  const lifePeriods = normalizeItems(taxonomy?.life_periods);
  const contexts = normalizeItems(taxonomy?.editorial_contexts);
  const roles = normalizeItems(taxonomy?.narrative_roles);
  const life = getValue(value, ["life_period_code", "life_period"]);
  const context = getValue(value, ["context_code", "editorial_context", "context"]);
  const role = getValue(value, ["narrative_role_code", "narrative_role"]);
  const disabled = !canEdit || loading || saving;

  const update = (field: string, nextValue: string) => {
    const next = { ...value, [field]: nextValue || null };
    if (field === "life_period_code") Object.assign(next, { life_period: nextValue || null, context_code: null, editorial_context: null, narrative_role_code: null, narrative_role: null });
    if (field === "context_code") Object.assign(next, { editorial_context: nextValue || null, narrative_role_code: null, narrative_role: null });
    if (field === "narrative_role_code") next.narrative_role = nextValue || null;
    onChange?.(next);
  };

  const card: CSSProperties = {
    border: "1px solid var(--hdud-border-soft, #eee)", borderRadius: embedded ? 18 : 24,
    background: embedded ? "var(--hdud-surface-2, #fafafa)" : "var(--hdud-surface, #fff)",
    boxShadow: embedded ? "none" : "var(--hdud-shadow, 0 14px 30px rgba(20,20,40,.08))",
    padding: embedded ? 14 : 18, display: "grid", gap: 16,
  };

  return (
    <section style={card} data-hdud-eme-panel="author-curation-ntg-v1">
      <header style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 5 }}>
          <strong style={{ color: "var(--hdud-text, #0f172a)", fontSize: embedded ? 14 : 20 }}>{embedded ? "Caminho narrativo da memória" : "Como esta memória deve entrar na sua história?"}</strong>
          <span style={{ color: "var(--hdud-text-2, #666)", fontSize: 12, lineHeight: 1.45 }}>Cada escolha libera somente opções compatíveis no NTG.</span>
        </div>
        {!embedded && onSave ? <button type="button" onClick={onSave} disabled={disabled} style={{ border: 0, borderRadius: 14, padding: "11px 15px", background: "var(--hdud-btn-primary-bg, #0f172a)", color: "var(--hdud-btn-primary-text, #fff)", fontWeight: 950, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? .58 : 1 }}>{saving ? "Salvando..." : "Salvar curadoria"}</button> : null}
      </header>

      {error ? <div role="alert" style={{ border: "1px solid var(--hdud-err-border, #f3bcbc)", background: "var(--hdud-err-bg, #fff5f5)", color: "var(--hdud-err-text, #a31212)", borderRadius: 14, padding: "10px 12px", fontSize: 13, fontWeight: 800 }}>{error}</div> : null}
      {success ? <div role="status" style={{ border: "1px solid var(--hdud-ok-border, #cce6d0)", background: "var(--hdud-ok-bg, #f3fff5)", color: "var(--hdud-ok-text, #145a20)", borderRadius: 14, padding: "10px 12px", fontSize: 13, fontWeight: 800 }}>{success}</div> : null}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        <SelectField step={1} label="Em que fase da vida aconteceu?" help="Escolha o período da vida desta lembrança." value={life} items={lifePeriods} loading={taxonomyLoading || loading} disabled={disabled} placeholder="Selecione o período da vida" emptyText="Nenhum período disponível" onRetry={onRetryLifePeriods} onChange={(next) => { update("life_period_code", next); void onLifePeriodChange?.(next); }} />
        <SelectField step={2} label="Sobre qual aspecto dessa fase?" help={life ? "Somente contextos ligados ao período selecionado." : "Selecione primeiro o período da vida."} value={context} items={contexts} loading={contextsLoading} disabled={disabled || !life} placeholder="Selecione o contexto editorial" emptyText={life ? "Nenhum contexto compatível" : "Aguardando período"} onRetry={life ? onRetryContexts : undefined} onChange={(next) => { update("context_code", next); void onContextChange?.(next); }} />
        <SelectField step={3} label="Qual o papel dessa memória?" help={context ? "Somente papéis compatíveis com o caminho escolhido." : "Selecione primeiro o contexto editorial."} value={role} items={roles} loading={rolesLoading} disabled={disabled || !life || !context} placeholder="Selecione o papel narrativo" emptyText={context ? "Nenhum papel compatível" : "Aguardando contexto"} onRetry={life && context ? onRetryRoles : undefined} onChange={(next) => { update("narrative_role_code", next); void onNarrativeRoleChange?.(next); }} />
      </div>

      {pathLoading ? <div role="status" style={{ color: "var(--hdud-text-2, #666)", fontSize: 12, fontWeight: 750 }}>Validando o caminho narrativo...</div> : null}
      {!pathLoading && pathStatus === "valid" ? <div role="status" style={{ border: "1px solid var(--hdud-ok-border, #cce6d0)", background: "var(--hdud-ok-bg, #f3fff5)", color: "var(--hdud-ok-text, #145a20)", borderRadius: 12, padding: "9px 11px", fontSize: 12, fontWeight: 800 }}>Caminho narrativo validado pelo NTG.</div> : null}
      {!pathLoading && pathStatus === "invalid" ? <div role="alert" style={{ border: "1px solid var(--hdud-err-border, #f3bcbc)", background: "var(--hdud-err-bg, #fff5f5)", color: "var(--hdud-err-text, #a31212)", borderRadius: 12, padding: "9px 11px", fontSize: 12, fontWeight: 800 }}>Esta combinação não pertence a um caminho válido do NTG.</div> : null}
    </section>
  );
}
