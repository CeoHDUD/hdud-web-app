import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";

type Campaign = Record<string, any>;

const PLACEMENTS = [
  ["DASHBOARD", "Dashboard"],
  ["PLANS", "Planos"],
  ["GLOBAL_BANNER", "Banner global"],
] as const;

function toLocalInput(value: any) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIsoOrNull(value: string) {
  if (!value.trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function statusLabel(status: string) {
  return ({ DRAFT: "Rascunho", SCHEDULED: "Programada", ACTIVE: "Ativa", PAUSED: "Pausada", ENDED: "Encerrada", CANCELLED: "Cancelada" } as Record<string, string>)[status] || status;
}

function placementLabel(code: string) {
  return PLACEMENTS.find(([value]) => value === code)?.[1] || code;
}

function emptyDraft(): Campaign {
  return {
    campaign_code: "",
    campaign_name: "",
    headline: "",
    body: "",
    cta_label: "",
    cta_url: "",
    placement_code: "DASHBOARD",
    starts_at: null,
    ends_at: null,
    status_code: "DRAFT",
    effective_status: "DRAFT",
    is_visible: false,
  };
}

export default function AdminCampaignsPage() {
  const { token, profile } = useAuth();
  const permissions = useMemo(() => new Set<string>((profile?.permissions || []).map((v: any) => String(v))), [profile]);
  const canWrite = permissions.has("CAMPAIGN_WRITE");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedId, setSelectedId] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function api(path: string, options: RequestInit = {}) {
    if (!token) throw new Error("Sessão administrativa indisponível.");
    const res = await fetch(path, {
      ...options,
      headers: { Authorization: `Bearer ${token}`, ...(options.body ? { "content-type": "application/json" } : {}), ...(options.headers || {}) },
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error || "Falha na operação administrativa.");
    return json;
  }

  async function loadCampaigns(preferredId?: number | null) {
    if (!token) return;
    setLoading(true);
    try {
      const json = await api("/api/admin/campaigns");
      const rows = Array.isArray(json?.campaigns) ? json.campaigns : [];
      setCampaigns(rows);
      const wanted = preferredId ?? (typeof selectedId === "number" ? selectedId : null);
      const nextId = wanted && rows.some((c: Campaign) => Number(c.campaign_id) === wanted) ? wanted : Number(rows[0]?.campaign_id || 0) || null;
      if (selectedId !== "new") {
        setSelectedId(nextId);
        setDraft(rows.find((c: Campaign) => Number(c.campaign_id) === nextId) || null);
      }
    } catch (e: any) {
      setMessage(e?.message || "Falha ao consultar campanhas.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void loadCampaigns(); }, [token]);

  function selectCampaign(id: number) {
    setSelectedId(id);
    setDraft(campaigns.find((c) => Number(c.campaign_id) === id) || null);
    setReason(""); setMessage(null);
  }

  function startNew() {
    setSelectedId("new"); setDraft(emptyDraft()); setReason(""); setMessage(null);
  }

  async function createCampaign() {
    if (!draft || !canWrite) return;
    if (!draft.campaign_code?.trim() || !draft.campaign_name?.trim() || !draft.headline?.trim()) {
      setMessage("Informe código, nome administrativo e headline."); return;
    }
    if (Boolean(draft.cta_label?.trim()) !== Boolean(draft.cta_url?.trim())) {
      setMessage("CTA e destino devem ser informados em conjunto."); return;
    }
    setSaving(true); setMessage(null);
    try {
      const json = await api("/api/admin/campaigns", {
        method: "POST",
        body: JSON.stringify({
          campaign_code: draft.campaign_code,
          campaign_name: draft.campaign_name,
          headline: draft.headline,
          body: draft.body || null,
          cta_label: draft.cta_label || null,
          cta_url: draft.cta_url || null,
          placement_code: draft.placement_code,
        }),
      });
      const id = Number(json?.campaign?.campaign_id);
      setSelectedId(id); setDraft(json.campaign); setMessage("Campanha criada como rascunho.");
      await loadCampaigns(id);
    } catch (e: any) { setMessage(e?.message || "Falha ao criar campanha."); }
    finally { setSaving(false); }
  }

  async function saveCampaign() {
    if (!draft || !canWrite || !draft.campaign_id) return;
    const started = draft.starts_at && new Date(draft.starts_at).getTime() <= Date.now();
    if (started && !reason.trim()) { setMessage("Informe o motivo da alteração: a campanha já iniciou sua janela de veiculação."); return; }
    setSaving(true); setMessage(null);
    try {
      const body: Record<string, any> = {
        campaign_code: draft.campaign_code,
        campaign_name: draft.campaign_name,
        headline: draft.headline,
        body: draft.body || null,
        cta_label: draft.cta_label || null,
        cta_url: draft.cta_url || null,
        placement_code: draft.placement_code,
        starts_at: draft.starts_at || null,
        ends_at: draft.ends_at || null,
      };
      if (reason.trim()) body.reason = reason.trim();
      const json = await api(`/api/admin/campaigns/${draft.campaign_id}`, { method: "PATCH", body: JSON.stringify(body) });
      setDraft(json.campaign); setReason(""); setMessage("Campanha atualizada.");
      await loadCampaigns(Number(draft.campaign_id));
    } catch (e: any) { setMessage(e?.message || "Falha ao atualizar campanha."); }
    finally { setSaving(false); }
  }

  async function lifecycle(action: "schedule" | "pause" | "resume" | "cancel") {
    if (!draft?.campaign_id || !canWrite) return;
    if (!reason.trim()) { setMessage("Informe o motivo da operação para registrar o Admin Audit."); return; }
    const body: Record<string, any> = { reason: reason.trim() };
    if (action === "schedule") {
      if (!draft.starts_at) { setMessage("Informe o início da veiculação antes de programar."); return; }
      body.starts_at = draft.starts_at;
      body.ends_at = draft.ends_at || null;
    }
    setSaving(true); setMessage(null);
    try {
      const json = await api(`/api/admin/campaigns/${draft.campaign_id}/${action}`, { method: "POST", body: JSON.stringify(body) });
      setDraft(json.campaign); setReason(""); setMessage("Lifecycle atualizado com sucesso.");
      await loadCampaigns(Number(draft.campaign_id));
    } catch (e: any) { setMessage(e?.message || "Falha ao alterar lifecycle."); }
    finally { setSaving(false); }
  }

  const field: React.CSSProperties = { width: "100%", minHeight: 40, borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", color: "var(--hdud-text)", padding: "8px 10px", boxSizing: "border-box" };
  const card: React.CSSProperties = { border: "1px solid var(--hdud-border)", borderRadius: 20, background: "var(--hdud-surface)", boxShadow: "0 16px 40px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent)" };
  const readOnly = !canWrite || draft?.status_code === "CANCELLED";

  return <div style={{ maxWidth: 1380, margin: "0 auto" }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 18, alignItems: "end", marginBottom: 18 }}>
      <div><div style={{ fontSize: 12, opacity: .58, fontWeight: 900, textTransform: "uppercase", letterSpacing: ".08em" }}>Administração</div><h1 style={{ margin: "5px 0 4px", fontSize: 28 }}>Campanhas</h1><div style={{ opacity: .66 }}>Comunicação institucional e comercial própria da HDUD.</div></div>
      {canWrite ? <button onClick={startNew} style={{ minHeight: 40, padding: "0 16px", borderRadius: 13, border: 0, background: "var(--hdud-text)", color: "var(--hdud-bg)", fontWeight: 900, cursor: "pointer" }}>+ Nova campanha</button> : null}
    </div>
    {message ? <div role="status" style={{ ...card, padding: 12, marginBottom: 14, fontWeight: 800, fontSize: 12 }}>{message}</div> : null}
    <div style={{ display: "grid", gridTemplateColumns: "320px minmax(0,1fr)", gap: 16, alignItems: "start" }}>
      <div style={{ ...card, padding: 10 }}>
        {loading ? <div style={{ padding: 12 }}>Carregando…</div> : campaigns.length === 0 ? <div style={{ padding: 12, opacity: .65 }}>Nenhuma campanha.</div> : campaigns.map((c) => <button key={c.campaign_id} onClick={() => selectCampaign(Number(c.campaign_id))} style={{ width: "100%", border: Number(c.campaign_id) === selectedId ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: Number(c.campaign_id) === selectedId ? "var(--hdud-accent-bg)" : "transparent", borderRadius: 14, padding: "11px 12px", textAlign: "left", color: "var(--hdud-text)", cursor: "pointer", marginBottom: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><strong>{c.campaign_name}</strong><span style={{ fontSize: 10, opacity: .6 }}>{c.campaign_id}</span></div>
          <div style={{ display: "flex", gap: 7, marginTop: 6, fontSize: 11, fontWeight: 800 }}><span>{statusLabel(c.effective_status)}</span><span style={{ opacity: .45 }}>·</span><span style={{ opacity: .65 }}>{placementLabel(c.placement_code)}</span></div>
        </button>)}
      </div>

      {draft ? <div style={{ ...card, padding: 18 }}>
        {!canWrite ? <div style={{ marginBottom: 14, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", fontSize: 12, fontWeight: 800 }}>Somente leitura — sua sessão possui CAMPAIGN_READ, mas não CAMPAIGN_WRITE.</div> : null}
        {draft.status_code === "CANCELLED" ? <div style={{ marginBottom: 14, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", fontSize: 12, fontWeight: 800 }}>Campanha cancelada — registro histórico somente leitura.</div> : null}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "start", marginBottom: 16 }}><div><h2 style={{ margin: 0 }}>{selectedId === "new" ? "Nova campanha" : draft.campaign_name}</h2><div style={{ opacity: .55, marginTop: 3 }}>{selectedId === "new" ? "Novo rascunho" : `${draft.campaign_code} · campaign_id ${draft.campaign_id}`}</div></div><div style={{ textAlign: "right" }}><strong>{statusLabel(draft.effective_status)}</strong><div style={{ fontSize: 11, opacity: .58, marginTop: 3 }}>{placementLabel(draft.placement_code)}</div></div></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <label>Código<input disabled={readOnly} style={field} value={draft.campaign_code || ""} onChange={(e) => setDraft({ ...draft, campaign_code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "_") })} /></label>
          <label>Nome administrativo<input disabled={readOnly} style={field} value={draft.campaign_name || ""} onChange={(e) => setDraft({ ...draft, campaign_name: e.target.value })} /></label>
          <label style={{ gridColumn: "1 / -1" }}>Headline<input disabled={readOnly} style={field} value={draft.headline || ""} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} /></label>
          <label style={{ gridColumn: "1 / -1" }}>Texto<textarea disabled={readOnly} style={{ ...field, minHeight: 92, resize: "vertical" }} value={draft.body || ""} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
          <label>CTA<input disabled={readOnly} style={field} value={draft.cta_label || ""} onChange={(e) => setDraft({ ...draft, cta_label: e.target.value })} placeholder="Ex.: Conhecer" /></label>
          <label>Destino do CTA<input disabled={readOnly} style={field} value={draft.cta_url || ""} onChange={(e) => setDraft({ ...draft, cta_url: e.target.value })} placeholder="Ex.: /plans" /></label>
          <label>Placement<select disabled={readOnly} style={field} value={draft.placement_code || "DASHBOARD"} onChange={(e) => setDraft({ ...draft, placement_code: e.target.value })}>{PLACEMENTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div />
          <label>Início da veiculação<input disabled={readOnly} style={field} type="datetime-local" value={toLocalInput(draft.starts_at)} onChange={(e) => setDraft({ ...draft, starts_at: toIsoOrNull(e.target.value) })} /></label>
          <label>Fim da veiculação<input disabled={readOnly} style={field} type="datetime-local" value={toLocalInput(draft.ends_at)} onChange={(e) => setDraft({ ...draft, ends_at: toIsoOrNull(e.target.value) })} /></label>
        </div>

        {canWrite && draft.status_code !== "CANCELLED" ? <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--hdud-border)" }}>
          {selectedId !== "new" ? <label style={{ display: "block", fontWeight: 800 }}>Motivo administrativo<input style={{ ...field, marginTop: 6 }} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Obrigatório para lifecycle e alterações após o início" /></label> : null}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: selectedId === "new" ? 0 : 12 }}>
            {selectedId === "new" ? <button disabled={saving} onClick={createCampaign} style={{ minHeight: 40, padding: "0 16px", borderRadius: 13, border: 0, background: "var(--hdud-text)", color: "var(--hdud-bg)", fontWeight: 900, cursor: saving ? "wait" : "pointer" }}>{saving ? "Criando…" : "Criar rascunho"}</button> : <>
              <button disabled={saving} onClick={saveCampaign} style={{ minHeight: 40, padding: "0 16px", borderRadius: 13, border: 0, background: "var(--hdud-text)", color: "var(--hdud-bg)", fontWeight: 900, cursor: saving ? "wait" : "pointer" }}>Salvar alterações</button>
              {draft.status_code === "DRAFT" ? <button disabled={saving} onClick={() => lifecycle("schedule")} style={{ minHeight: 40, padding: "0 14px", borderRadius: 13, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", color: "var(--hdud-text)", fontWeight: 900, cursor: "pointer" }}>Programar</button> : null}
              {draft.status_code === "SCHEDULED" ? <button disabled={saving} onClick={() => lifecycle("pause")} style={{ minHeight: 40, padding: "0 14px", borderRadius: 13, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", color: "var(--hdud-text)", fontWeight: 900, cursor: "pointer" }}>Pausar</button> : null}
              {draft.status_code === "PAUSED" ? <button disabled={saving} onClick={() => lifecycle("resume")} style={{ minHeight: 40, padding: "0 14px", borderRadius: 13, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", color: "var(--hdud-text)", fontWeight: 900, cursor: "pointer" }}>Reativar</button> : null}
              {["DRAFT", "SCHEDULED", "PAUSED"].includes(draft.status_code) ? <button disabled={saving} onClick={() => lifecycle("cancel")} style={{ minHeight: 40, padding: "0 14px", borderRadius: 13, border: "1px solid var(--hdud-border)", background: "transparent", color: "var(--hdud-text)", fontWeight: 900, cursor: "pointer" }}>Cancelar</button> : null}
            </>}
          </div>
        </div> : null}
      </div> : <div style={{ ...card, padding: 24, opacity: .65 }}>Selecione uma campanha para consultar os detalhes.</div>}
    </div>
  </div>;
}
