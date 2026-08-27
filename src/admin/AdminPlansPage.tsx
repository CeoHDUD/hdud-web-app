import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";

type Plan = Record<string, any>;

function brl(cents: number | null | undefined) {
  if (cents == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(cents) / 100);
}

export default function AdminPlansPage() {
  const { token, profile } = useAuth();
  const permissions = useMemo(() => new Set<string>((profile?.permissions || []).map((v: any) => String(v))), [profile]);
  const canWrite = permissions.has("PLAN_WRITE");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Plan | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);

  async function loadPlans() {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/plans", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Falha ao consultar planos.");
      const rows = Array.isArray(json?.plans) ? json.plans : [];
      setPlans(rows);
      const nextId = selectedId && rows.some((p: Plan) => Number(p.plan_id) === selectedId) ? selectedId : Number(rows.find((p: Plan) => p.code !== "INTERNAL")?.plan_id || rows[0]?.plan_id || 0) || null;
      setSelectedId(nextId);
      setDraft(rows.find((p: Plan) => Number(p.plan_id) === nextId) || null);
    } catch (e: any) {
      setMessage(e?.message || "Falha ao consultar planos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadPlans(); }, [token]);
  useEffect(() => { setDraft(plans.find((p) => Number(p.plan_id) === selectedId) || null); setReason(""); setReasonError(null); setMessage(null); }, [selectedId]);

  function updateFeature(featureCode: string, patch: Record<string, any>) {
    if (!draft) return;
    setDraft({
      ...draft,
      features: (draft.features || []).map((f: any) =>
        f.feature_code === featureCode ? { ...f, ...patch } : f
      ),
    });
  }

  async function save() {
    if (!token || !draft || !canWrite || draft.code === "INTERNAL") return;
    if (!reason.trim()) { setReasonError("Informe o motivo da alteração para registrar o Audit."); setMessage(null); return; }
    setReasonError(null);

    const original = plans.find((p) => Number(p.plan_id) === Number(draft.plan_id));
    if (!original) { setMessage("Plano original não encontrado para comparação."); return; }

    const planShape = (p: Plan) => ({
      name: p.name,
      is_active: Boolean(p.is_active),
      sort_order: Number(p.sort_order),
      price_cents: Number(p.price_cents),
      currency_code: p.currency_code,
      marketing_label: p.marketing_label || null,
      is_featured: Boolean(p.is_featured),
      description_short: p.description_short || null,
      is_public: Boolean(p.is_public),
    });

    const planChanged = JSON.stringify(planShape(draft)) !== JSON.stringify(planShape(original));
    const originalFeatures = new Map<string, any>((original.features || []).map((f: any) => [String(f.feature_code), f]));
    const changedFeatures = (draft.features || []).filter((f: any) => {
      const before = originalFeatures.get(String(f.feature_code));
      if (!before) return false;
      if (Boolean(f.is_enabled) !== Boolean(before.is_enabled)) return true;
      if (f.value_type === "BOOLEAN") return Boolean(f.bool_value) !== Boolean(before.bool_value);
      if (f.value_type === "INTEGER") return Number(f.int_value ?? 0) !== Number(before.int_value ?? 0);
      if (f.value_type === "STRING") return String(f.string_value ?? "") !== String(before.string_value ?? "");
      return false;
    });

    if (!planChanged && changedFeatures.length === 0) {
      setMessage("Nenhuma alteração para salvar.");
      return;
    }

    setSaving(true); setMessage(null);
    try {
      if (planChanged) {
        const body = { ...planShape(draft), reason: reason.trim() };
        const res = await fetch(`/api/admin/plans/${draft.plan_id}`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || "Falha ao salvar plano.");
      }

      for (const feature of changedFeatures) {
        const body: Record<string, any> = {
          is_enabled: Boolean(feature.is_enabled),
          reason: reason.trim(),
        };
        if (feature.value_type === "BOOLEAN") body.bool_value = Boolean(feature.bool_value);
        else if (feature.value_type === "INTEGER") body.int_value = Number(feature.int_value);
        else if (feature.value_type === "STRING") body.string_value = String(feature.string_value ?? "");

        const res = await fetch(`/api/admin/plans/${draft.plan_id}/features/${encodeURIComponent(feature.feature_code)}`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || `Falha ao salvar ${feature.feature_name}.`);
      }

      const parts = [];
      if (planChanged) parts.push("dados do plano");
      if (changedFeatures.length) parts.push(`${changedFeatures.length} feature(s)`);
      setMessage(`Alterações salvas com sucesso: ${parts.join(" + ")}.`);
      setReason("");
      setReasonError(null);
      await loadPlans();
    } catch (e: any) {
      setMessage(e?.message || "Falha ao salvar alterações do plano.");
    } finally { setSaving(false); }
  }

  const fieldStyle: React.CSSProperties = { width: "100%", minHeight: 38, borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", color: "var(--hdud-text)", padding: "8px 10px", boxSizing: "border-box" };
  const card: React.CSSProperties = { border: "1px solid var(--hdud-border)", borderRadius: 20, background: "var(--hdud-surface)", boxShadow: "0 16px 40px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent)" };

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto" }}>
      <div style={{ marginBottom: 18 }}><div style={{ fontSize: 12, opacity: .58, fontWeight: 900, textTransform: "uppercase", letterSpacing: ".08em" }}>Administração</div><h1 style={{ margin: "5px 0 4px", fontSize: 28 }}>Planos</h1><div style={{ opacity: .66 }}>Catálogo comercial e operacional da HDUD.</div></div>
      {message ? <div style={{ ...card, padding: 12, marginBottom: 14 }}>{message}</div> : null}
      <div style={{ display: "grid", gridTemplateColumns: "300px minmax(0,1fr)", gap: 16, alignItems: "start" }}>
        <div style={{ ...card, padding: 10 }}>
          {loading ? <div style={{ padding: 12 }}>Carregando…</div> : plans.map((plan) => (
            <button key={plan.plan_id} onClick={() => setSelectedId(Number(plan.plan_id))} style={{ width: "100%", border: Number(plan.plan_id) === selectedId ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: Number(plan.plan_id) === selectedId ? "var(--hdud-accent-bg)" : "transparent", borderRadius: 14, padding: "11px 12px", textAlign: "left", color: "var(--hdud-text)", cursor: "pointer", marginBottom: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><strong>{plan.name}</strong><span style={{ fontSize: 11, opacity: .6 }}>{plan.code}</span></div>
              <div style={{ marginTop: 4, fontWeight: 900 }}>{brl(plan.price_cents)}</div>
            </button>
          ))}
        </div>
        {draft ? <div style={{ ...card, padding: 18 }}>
          {!canWrite ? <div style={{ marginBottom: 14, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", fontSize: 12, fontWeight: 800 }}>Somente leitura — sua sessão possui PLAN_READ, mas não PLAN_WRITE.</div> : null}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 16 }}><div><h2 style={{ margin: 0 }}>{draft.name}</h2><div style={{ opacity: .55, marginTop: 3 }}>{draft.code} · plan_id {draft.plan_id}</div></div><div style={{ fontSize: 22, fontWeight: 900 }}>{brl(draft.price_cents)}</div></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label>Nome<input disabled={!canWrite || draft.code === "INTERNAL"} style={fieldStyle} value={draft.name || ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>Preço em centavos<input disabled={!canWrite || draft.code === "INTERNAL"} style={fieldStyle} type="number" min={0} value={draft.price_cents ?? 0} onChange={(e) => setDraft({ ...draft, price_cents: Number(e.target.value) })} /></label>
            <label>Rótulo comercial<input disabled={!canWrite || draft.code === "INTERNAL"} style={fieldStyle} value={draft.marketing_label || ""} onChange={(e) => setDraft({ ...draft, marketing_label: e.target.value })} /></label>
            <label>Ordem<input disabled={!canWrite || draft.code === "INTERNAL"} style={fieldStyle} type="number" min={0} value={draft.sort_order ?? 0} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} /></label>
          </div>
          <label style={{ display: "block", marginTop: 12 }}>Descrição<textarea disabled={!canWrite || draft.code === "INTERNAL"} style={{ ...fieldStyle, minHeight: 72, resize: "vertical" }} value={draft.description_short || ""} onChange={(e) => setDraft({ ...draft, description_short: e.target.value })} /></label>
          <div style={{ display: "flex", gap: 18, marginTop: 14, flexWrap: "wrap" }}>
            {[['is_active','Ativo'],['is_public','Público'],['is_featured','Destaque']].map(([key,label]) => <label key={key} style={{ display: "flex", gap: 7, alignItems: "center" }}><input disabled={!canWrite || draft.code === "INTERNAL"} type="checkbox" checked={Boolean(draft[key])} onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })} />{label}</label>)}
          </div>
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--hdud-border)" }}>
            <h3 style={{ margin: "0 0 10px" }}>Features do plano</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
              {(draft.features || []).map((f: any) => {
                const featureReadOnly = !canWrite || draft.code === "INTERNAL";
                const uploadMb = f.feature_code === "UPLOAD_MAX_BYTES" && f.int_value != null ? Number(f.int_value) / 1024 / 1024 : null;
                return <div key={f.feature_code} style={{ border: "1px solid var(--hdud-border)", borderRadius: 12, padding: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "start" }}>
                    <div><strong style={{ fontSize: 12 }}>{f.feature_name}</strong><div style={{ fontSize: 11, opacity: .58, marginTop: 2 }}>{f.feature_code}</div></div>
                    <label style={{ display: "flex", gap: 5, alignItems: "center", fontSize: 11 }}><input disabled={featureReadOnly} type="checkbox" checked={Boolean(f.is_enabled)} onChange={(e) => updateFeature(f.feature_code, { is_enabled: e.target.checked })} />Ativa</label>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    {f.value_type === "BOOLEAN" ? <label style={{ display: "flex", gap: 7, alignItems: "center" }}><input disabled={featureReadOnly} type="checkbox" checked={Boolean(f.bool_value)} onChange={(e) => updateFeature(f.feature_code, { bool_value: e.target.checked })} /><strong>{f.bool_value ? "Sim" : "Não"}</strong></label> : null}
                    {f.value_type === "INTEGER" ? <input disabled={featureReadOnly} style={{ ...fieldStyle, minHeight: 34 }} type="number" min={0} value={f.int_value ?? 0} onChange={(e) => updateFeature(f.feature_code, { int_value: Number(e.target.value) })} /> : null}
                    {f.value_type === "STRING" ? <input disabled={featureReadOnly} style={{ ...fieldStyle, minHeight: 34 }} value={f.string_value ?? ""} onChange={(e) => updateFeature(f.feature_code, { string_value: e.target.value })} /> : null}
                  </div>
                  <div style={{ marginTop: 5, fontSize: 10, opacity: .55 }}>{f.value_type}{f.unit_code ? ` · ${f.unit_code}` : ""}{uploadMb != null ? ` · ${uploadMb.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} MB` : ""}</div>
                </div>;
              })}
            </div>
            <div style={{ marginTop: 8, fontSize: 11, opacity: .55 }}>Os valores são persistidos no contrato do plano e continuam sujeitos ao enforcement econômico já homologado.</div>
          </div>
          {canWrite && draft.code !== "INTERNAL" ? <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--hdud-border)" }}>
            <label style={{ display: "block", fontWeight: 800 }}>Motivo da alteração
              <input aria-invalid={Boolean(reasonError)} style={{ ...fieldStyle, marginTop: 6, borderColor: reasonError ? "#b42318" : undefined }} value={reason} onChange={(e) => { setReason(e.target.value); if (e.target.value.trim()) setReasonError(null); }} placeholder="Motivo obrigatório para Audit" />
            </label>
            {reasonError ? <div role="alert" style={{ marginTop: 7, fontSize: 12, fontWeight: 800, color: "#b42318" }}>{reasonError}</div> : null}
            <button disabled={saving} onClick={save} style={{ marginTop: 12, minHeight: 40, padding: "0 18px", borderRadius: 13, border: 0, background: "var(--hdud-text)", color: "var(--hdud-bg)", fontWeight: 900, cursor: saving ? "wait" : "pointer", opacity: saving ? .68 : 1 }}>{saving ? "Salvando…" : "Salvar alterações"}</button>
            {message ? <div role="status" style={{ marginTop: 10, fontSize: 12, fontWeight: 800 }}>{message}</div> : null}
          </div> : null}
          {draft.code === "INTERNAL" ? <div style={{ marginTop: 16, opacity: .6 }}>Plano técnico protegido: somente leitura nesta operação comercial.</div> : null}
        </div> : null}
      </div>
    </div>
  );
}
