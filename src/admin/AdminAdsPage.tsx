import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { useAuth } from "../context/AuthContext";

type Row = Record<string, any>;
type Tab = "campaigns" | "advertisers" | "placements";

const CAMPAIGN_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Rascunho",
  PENDING_APPROVAL: "Aguardando aprovação",
  APPROVED: "Aprovada",
  ACTIVE: "Ativa",
  PAUSED: "Pausada",
  COMPLETED: "Encerrada",
  CANCELLED: "Cancelada",
  REJECTED: "Rejeitada",
};

const ADVERTISER_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Ativo",
  INACTIVE: "Inativo",
  BLOCKED: "Bloqueado",
};

const CREATIVE_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Rascunho",
  ACTIVE: "Ativo",
  PAUSED: "Pausado",
  REJECTED: "Rejeitado",
  ARCHIVED: "Arquivado",
};

const FLIGHT_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Rascunho",
  ACTIVE: "Ativo",
  PAUSED: "Pausado",
  COMPLETED: "Encerrado",
  CANCELLED: "Cancelado",
};

const BUDGET_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Ativo",
  PAUSED: "Pausado",
  CLOSED: "Encerrado",
};

const APPROVAL_STATUS_LABEL: Record<string, string> = {
  PENDING: "Aguardando decisão",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
};

const ASSOCIATION_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Ativa",
  INACTIVE: "Inativa",
};

const READINESS_LABEL: Record<string, string> = {
  ACTIVE_ADVERTISER: "Anunciante ativo",
  CREATIVE: "Creative cadastrado",
  ACTIVE_CREATIVE: "Creative ativo",
  PLACEMENT: "Placement associado",
  ACTIVE_PLACEMENT: "Placement ativo",
  FLIGHT: "Flight cadastrado",
  ACTIVE_FLIGHT: "Flight ativo",
  COMMERCIAL_TERMS: "Termos comerciais",
  BUDGET: "Budget",
  ACTIVE_BUDGET: "Budget ativo",
  BUDGET_CURRENCY_MATCH: "Moeda do budget compatível",
};

function readinessText(values: any) {
  return Array.isArray(values) ? values.map((v: any) => READINESS_LABEL[String(v)] || String(v)).join(" · ") : "";
}

function isoToLocalInput(value: any) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localToIso(value: string) {
  if (!String(value || "").trim()) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function money(value: any, currency = "BRL") {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(n); }
  catch { return `${currency} ${n.toFixed(2)}`; }
}

function formatCnpj(value: string) {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

function codeOf(value: string) {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "_");
}

export default function AdminAdsPage() {
  const { token, profile } = useAuth();
  const permissions = useMemo(() => new Set<string>((profile?.permissions || []).map((v: any) => String(v))), [profile]);
  const canWrite = permissions.has("ADS_WRITE");

  const [tab, setTab] = useState<Tab>("campaigns");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"success" | "error" | "info">("info");
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [advertiserReason, setAdvertiserReason] = useState("");
  const [messagePos, setMessagePos] = useState<{ x: number; y: number } | null>(null);
  const [messageDrag, setMessageDrag] = useState<{ pointerId: number; startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const [placementAdminReason, setPlacementAdminReason] = useState("");
  const [campaignReason, setCampaignReason] = useState("");
  const [creativeReason, setCreativeReason] = useState("");
  const [creativeHistory, setCreativeHistory] = useState<Record<string, Row[]>>({});
  const [creativeHistoryOpen, setCreativeHistoryOpen] = useState<Record<string, boolean>>({});
  const [creativeHistoryLoading, setCreativeHistoryLoading] = useState<Record<string, boolean>>({});
  const [placementReason, setPlacementReason] = useState("");
  const [flightReason, setFlightReason] = useState("");
  const [commercialReason, setCommercialReason] = useState("");
  const [budgetReason, setBudgetReason] = useState("");
  const [campaignStep, setCampaignStep] = useState(0);

  const [advertisers, setAdvertisers] = useState<Row[]>([]);
  const [placements, setPlacements] = useState<Row[]>([]);
  const [campaigns, setCampaigns] = useState<Row[]>([]);

  const [selectedAdvertiserId, setSelectedAdvertiserId] = useState<string | "new" | null>(null);
  const [advertiserDraft, setAdvertiserDraft] = useState<Row | null>(null);
  const [cnpjLookupLoading, setCnpjLookupLoading] = useState(false);
  const [cnpjLookupMeta, setCnpjLookupMeta] = useState<Row | null>(null);
  const [advertiserHistory, setAdvertiserHistory] = useState<Row[]>([]);
  const [advertiserHistoryOpen, setAdvertiserHistoryOpen] = useState(false);
  const [advertiserHistoryLoading, setAdvertiserHistoryLoading] = useState(false);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | "new" | null>(null);
  const [placementDraft, setPlacementDraft] = useState<Row | null>(null);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | "new" | null>(null);
  const [campaignDetail, setCampaignDetail] = useState<Row | null>(null);
  const [campaignDraft, setCampaignDraft] = useState<Row | null>(null);

  const [selectedCreativeId, setSelectedCreativeId] = useState<string | null>(null);
  const [creativeDraft, setCreativeDraft] = useState<Row>({ creative_code: "", creative_name: "", creative_type: "TEXT", headline: "", body: "", asset_path: "", cta_label: "", cta_url: "" });
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);
  const [flightDraft, setFlightDraft] = useState<Row>({ flight_code: "", starts_at: "", ends_at: "", status_code: "DRAFT", row_version: null });
  const [commercialDraft, setCommercialDraft] = useState<Row>({ currency_code: "BRL", pricing_model_code: "FIXED", contracted_amount: "", unit_price: "", notes: "" });
  const [budgetDraft, setBudgetDraft] = useState<Row>({ currency_code: "BRL", total_budget: "", daily_budget: "", status_code: "ACTIVE" });
  const [placementToAdd, setPlacementToAdd] = useState("");

  async function api(path: string, options: RequestInit = {}) {
    if (!token) throw new Error("Sessão administrativa indisponível.");
    const res = await fetch(path, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "content-type": "application/json; charset=utf-8" } : {}),
        ...(options.headers || {}),
      },
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const err: any = new Error(json?.error || "Falha na operação administrativa.");
      err.code = json?.code;
      err.status = res.status;
      err.payload = json;
      throw err;
    }
    return json;
  }

  async function loadBase() {
    if (!token) return;
    setLoading(true); setMessage(null);
    try {
      const [a, p, c] = await Promise.all([
        api("/api/admin/ads/advertisers?page_size=100"),
        api("/api/admin/ads/placements"),
        api("/api/admin/ads/campaigns?page_size=100"),
      ]);
      const aa = Array.isArray(a?.items) ? a.items : [];
      const pp = Array.isArray(p?.items) ? p.items : [];
      const cc = Array.isArray(c?.items) ? c.items : [];
      setAdvertisers(aa); setPlacements(pp); setCampaigns(cc);

      if (!selectedAdvertiserId && aa[0]) {
        setSelectedAdvertiserId(String(aa[0].advertiser_id));
        setAdvertiserDraft({ ...aa[0] });
      }
      if (!selectedPlacementId && pp[0]) {
        setSelectedPlacementId(String(pp[0].placement_id));
        setPlacementDraft({ ...pp[0] });
      }
      if (!selectedCampaignId && cc[0]) {
        const id = String(cc[0].campaign_id);
        setSelectedCampaignId(id);
        await loadCampaign(id, false);
      }
    } catch (e: any) {
      setMessage(e?.message || "Falha ao carregar HDUD Ads.");
    } finally { setLoading(false); }
  }

  async function loadCampaign(id: string, flash = false) {
    const json = await api(`/api/admin/ads/campaigns/${id}`);
    const detail = json?.campaign || null;
    setCampaignDetail(detail);
    setCampaignDraft(detail ? { ...detail } : null);
    if (detail?.commercial_terms) setCommercialDraft({ ...detail.commercial_terms });
    else setCommercialDraft({ currency_code: "BRL", pricing_model_code: "FIXED", contracted_amount: "", unit_price: "", notes: "" });
    if (detail?.budget) setBudgetDraft({ ...detail.budget });
    else setBudgetDraft({ currency_code: detail?.commercial_terms?.currency_code || "BRL", total_budget: "", daily_budget: "", status_code: "ACTIVE" });
    if (flash) setMessage("Dados atualizados.");
  }

  useEffect(() => { void loadBase(); }, [token]);

  useEffect(() => {
    if (!message || messageDrag) return;
    const timer = window.setTimeout(() => setMessage(null), 10000);
    return () => window.clearTimeout(timer);
  }, [message, messageType, messageDrag]);

  useEffect(() => {
    if (!message) { setMessagePos(null); setMessageDrag(null); }
  }, [message]);

  const field: CSSProperties = {
    width: "100%",
    minHeight: 40,
    borderRadius: 12,
    border: "1px solid var(--hdud-border)",
    background: "var(--hdud-surface)",
    color: "var(--hdud-text)",
    padding: "8px 10px",
    boxSizing: "border-box",
    userSelect: "text",
    WebkitUserSelect: "text",
    cursor: "text",
    pointerEvents: "auto",
  };
  const card: CSSProperties = { border: "1px solid var(--hdud-border)", borderRadius: 20, background: "var(--hdud-surface)", boxShadow: "0 16px 40px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent)", userSelect: "text" };
  const button: CSSProperties = { minHeight: 38, padding: "0 14px", borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", color: "var(--hdud-text)", fontWeight: 900, cursor: "pointer", userSelect: "none" };
  const primary: CSSProperties = { ...button, border: 0, background: "var(--hdud-text)", color: "var(--hdud-bg)" };
  const muted: CSSProperties = { fontSize: 11, opacity: .62 };

  function showSuccess(text: string) { setInvalidField(null); setMessageType("success"); setMessage(text); }
  function showInfo(text: string) { setInvalidField(null); setMessageType("info"); setMessage(text); }
  function showError(text: string, fieldName?: string) {
    setMessageType("error"); setMessage(text); setInvalidField(fieldName || null);
    if (fieldName) window.setTimeout(() => (document.querySelector(`[data-hdud-field="${fieldName}"]`) as HTMLElement | null)?.focus(), 0);
  }
  function needReason(value: string, operationLabel: string, fieldName = "reason") {
    if (!value.trim()) {
      showError(`Informe o motivo da operação para ${operationLabel}.`, fieldName);
      return false;
    }
    setInvalidField(null);
    return true;
  }
  function invalidStyle(name: string): CSSProperties { return invalidField === name ? { border: "2px solid #b42318", outline: "2px solid color-mix(in srgb, #b42318 18%, transparent)" } : {}; }
  function validateFlight(reason: string) {
    if (!needReason(reason, "salvar as alterações do flight", "flight-reason")) return false;
    if (!flightDraft.starts_at) { showError("Informe a data/hora inicial do flight.", "flight-start"); return false; }
    if (!flightDraft.ends_at) { showError("Informe a data/hora final do flight.", "flight-end"); return false; }
    if (new Date(flightDraft.ends_at).getTime() <= new Date(flightDraft.starts_at).getTime()) { showError("A data/hora final do flight deve ser posterior à data/hora inicial.", "flight-end"); return false; }
    return true;
  }

  function resetCampaignOperationReasons() {
    setCampaignReason("");
    setCreativeReason("");
    setPlacementReason("");
    setFlightReason("");
    setCommercialReason("");
    setBudgetReason("");
  }

  function selectAdvertiser(a: Row) {
    setSelectedAdvertiserId(String(a.advertiser_id)); setAdvertiserDraft({ ...a }); setAdvertiserReason(""); setCnpjLookupMeta(null); setMessage(null);
    setAdvertiserHistory([]); setAdvertiserHistoryOpen(false);
  }
  async function loadAdvertiserHistory(id = selectedAdvertiserId) {
    if (!id || id === "new") return;
    setAdvertiserHistoryLoading(true);
    try {
      const json = await api(`/api/admin/ads/advertisers/${id}/history`);
      setAdvertiserHistory(json.items || []); setAdvertiserHistoryOpen(true);
    } catch (e: any) { showError(e?.message || "Falha ao consultar histórico do anunciante."); }
    finally { setAdvertiserHistoryLoading(false); }
  }
  function advertiserChanges(item: Row) {
    if (!item?.before || !item?.after) return item?.event_code === "ADS_ADVERTISER_CREATE" ? "Cadastro criado" : "Alteração registrada";
    const labels: Record<string,string> = { advertiser_name:"Nome fantasia", legal_name:"Razão social", tax_id:"CNPJ", email:"E-mail", phone:"Telefone", status_code:"Status HDUD" };
    const changed = Object.keys(labels).filter(k => String(item.before?.[k] ?? "") !== String(item.after?.[k] ?? ""));
    return changed.length ? changed.map(k => `${labels[k]}: ${item.before?.[k] ?? "—"} → ${item.after?.[k] ?? "—"}`).join(" · ") : "Registro atualizado";
  }
  function newAdvertiser() {
    setSelectedAdvertiserId("new");
    setAdvertiserReason("");
    setAdvertiserDraft({ advertiser_code: "", advertiser_name: "", legal_name: "", tax_id: "", email: "", phone: "", status_code: "ACTIVE" });
    setCnpjLookupMeta(null); setMessage(null); setAdvertiserHistory([]); setAdvertiserHistoryOpen(false);
  }
  async function cancelAdvertiserEdit() {
    if (!selectedAdvertiserId) return;
    setAdvertiserReason("");
    setInvalidField(null);
    setMessage(null);
    if (selectedAdvertiserId === "new") {
      setSelectedAdvertiserId(null); setAdvertiserDraft(null); setCnpjLookupMeta(null);
      return;
    }
    try {
      const json = await api(`/api/admin/ads/advertisers/${selectedAdvertiserId}`);
      setAdvertiserDraft(json.advertiser || null);
      setCnpjLookupMeta(null);
    } catch (e: any) { showError(e?.message || "Falha ao descartar alterações do anunciante."); }
  }

  async function lookupAdvertiserCnpj() {
    if (!canWrite || !advertiserDraft) return;
    const digits = String(advertiserDraft.tax_id || "").replace(/\D/g, "");
    if (digits.length !== 14) { setMessage("Informe um CNPJ com 14 dígitos."); return; }
    setCnpjLookupLoading(true); setMessage(null);
    try {
      const json = await api(`/api/admin/ads/advertisers/cnpj/${digits}`);
      if (json?.existing && json?.advertiser) {
        const existing = json.advertiser;
        setSelectedAdvertiserId(String(existing.advertiser_id));
        setAdvertiserDraft({ ...existing });
        setCnpjLookupMeta(null);
        setMessage(`Este CNPJ já está cadastrado para ${existing.advertiser_name}. Cadastro existente aberto.`);
        await loadBase();
        return;
      }
      const company = json?.company;
      if (!company) throw new Error("Consulta cadastral sem dados da empresa.");
      setAdvertiserDraft({
        advertiser_code: company.suggested_advertiser_code || `ADV_${digits}`,
        advertiser_name: company.advertiser_name || company.legal_name || "",
        legal_name: company.legal_name || "",
        tax_id: company.cnpj || digits,
        email: company.email || "",
        phone: company.phone || "",
        status_code: "ACTIVE",
      });
      setCnpjLookupMeta({
        source: json.source || "BRASILAPI",
        registration_status: company.registration_status || "Não informada",
        registration_status_date: company.registration_status_date || null,
        municipio: company.municipio || null,
        uf: company.uf || null,
      });
      showInfo("CNPJ localizado. Confira os dados cadastrais antes de salvar.");
    } catch (e: any) {
      setCnpjLookupMeta(null);
      showError(e?.message || "Falha ao consultar CNPJ.");
    } finally { setCnpjLookupLoading(false); }
  }
  async function saveAdvertiser() {
    if (!canWrite || !advertiserDraft) return;
    if (!needReason(advertiserReason, "salvar o anunciante", "advertiser-reason")) return;
    if (selectedAdvertiserId === "new" && !cnpjLookupMeta) { showError("Consulte e valide o CNPJ antes de salvar o anunciante."); return; }
    setSaving(true); setMessage(null);
    try {
      if (selectedAdvertiserId === "new") {
        const json = await api("/api/admin/ads/advertisers", { method: "POST", body: JSON.stringify({ ...advertiserDraft, reason: advertiserReason.trim() }) });
        const id = String(json.advertiser.advertiser_id); setSelectedAdvertiserId(id); setAdvertiserDraft(json.advertiser);
      } else {
        const json = await api(`/api/admin/ads/advertisers/${selectedAdvertiserId}`, { method: "PUT", body: JSON.stringify({
          advertiser_name: advertiserDraft.advertiser_name,
          legal_name: advertiserDraft.legal_name || null,
          tax_id: advertiserDraft.tax_id || null,
          email: advertiserDraft.email || null,
          phone: advertiserDraft.phone || null,
          status_code: advertiserDraft.status_code,
          row_version: advertiserDraft.row_version,
          reason: advertiserReason.trim(),
        }) });
        setAdvertiserDraft(json.advertiser);
      }
      await loadBase();
      setAdvertiserReason("");
      showSuccess("Anunciante salvo com sucesso.");
    } catch (e: any) { showError(e?.message || "Falha ao salvar anunciante."); }
    finally { setSaving(false); }
  }

  function selectPlacement(p: Row) {
    setSelectedPlacementId(String(p.placement_id)); setPlacementDraft({ ...p }); setPlacementAdminReason(""); setMessage(null);
  }
  function newPlacement() {
    setSelectedPlacementId("new");
    setPlacementDraft({ placement_code: "", placement_name: "", description: "", surface_code: "", status_code: "ACTIVE", max_creatives: 1 });
    setPlacementAdminReason(""); setMessage(null);
  }
  async function savePlacement() {
    if (!canWrite || !placementDraft || !needReason(placementAdminReason, "salvar o placement")) return;
    setSaving(true); setMessage(null);
    try {
      const payload = {
        placement_code: placementDraft.placement_code,
        placement_name: placementDraft.placement_name,
        description: placementDraft.description || null,
        surface_code: placementDraft.surface_code,
        status_code: placementDraft.status_code,
        max_creatives: placementDraft.max_creatives === "" ? null : Number(placementDraft.max_creatives),
        reason: placementAdminReason.trim(),
      };
      if (selectedPlacementId === "new") {
        const json = await api("/api/admin/ads/placements", { method: "POST", body: JSON.stringify(payload) });
        setSelectedPlacementId(String(json.placement.placement_id)); setPlacementDraft(json.placement);
      } else {
        const json = await api(`/api/admin/ads/placements/${selectedPlacementId}`, { method: "PUT", body: JSON.stringify({ ...payload, row_version: placementDraft.row_version }) });
        setPlacementDraft(json.placement);
      }
      setPlacementAdminReason("");
      await loadBase();
      showSuccess("Placement salvo com sucesso.");
    } catch (e: any) { showError(e?.message || "Falha ao salvar placement."); }
    finally { setSaving(false); }
  }

  function selectCampaign(c: Row) {
    const id = String(c.campaign_id); setSelectedCampaignId(id); resetCampaignOperationReasons(); setMessage(null); void loadCampaign(id);
  }
  function newCampaign() {
    setSelectedCampaignId("new"); setCampaignDetail(null);
    setCampaignDraft({ advertiser_id: advertisers[0]?.advertiser_id || "", campaign_code: "", campaign_name: "", starts_at: "", ends_at: "", status_code: "DRAFT" });
    resetCampaignOperationReasons(); setMessage(null);
  }
  async function saveCampaign() {
    if (!canWrite || !campaignDraft || !needReason(campaignReason, "salvar a campanha")) return;
    setSaving(true); setMessage(null);
    try {
      if (selectedCampaignId === "new") {
        const json = await api("/api/admin/ads/campaigns", { method: "POST", body: JSON.stringify({
          advertiser_id: campaignDraft.advertiser_id,
          campaign_code: campaignDraft.campaign_code,
          campaign_name: campaignDraft.campaign_name,
          starts_at: localToIso(campaignDraft.starts_at),
          ends_at: localToIso(campaignDraft.ends_at),
          reason: campaignReason.trim(),
        }) });
        const id = String(json.campaign.campaign_id); setSelectedCampaignId(id); await loadCampaign(id);
      } else {
        const json = await api(`/api/admin/ads/campaigns/${selectedCampaignId}`, { method: "PUT", body: JSON.stringify({
          campaign_name: campaignDraft.campaign_name,
          starts_at: localToIso(isoToLocalInput(campaignDraft.starts_at)),
          ends_at: localToIso(isoToLocalInput(campaignDraft.ends_at)),
          row_version: campaignDraft.row_version,
          reason: campaignReason.trim(),
        }) });
        setCampaignDraft(json.campaign); await loadCampaign(String(selectedCampaignId));
      }
      const auditedReason = campaignReason.trim();
      setCampaignReason("");
      await loadBase();
      showSuccess(`Campanha salva com sucesso. Motivo auditado: ${auditedReason}`);
    } catch (e: any) { showError(e?.message || "Falha ao salvar campanha."); }
    finally { setSaving(false); }
  }

  async function lifecycle(action: "submit" | "approve" | "reject" | "activate" | "pause" | "cancel") {
    if (!canWrite || !campaignDetail || !needReason(campaignReason, "alterar o lifecycle da campanha")) return;
    setSaving(true); setMessage(null);
    try {
      const json = await api(`/api/admin/ads/campaigns/${campaignDetail.campaign_id}/${action}`, { method: "POST", body: JSON.stringify({ reason: campaignReason.trim(), row_version: campaignDetail.row_version }) });
      const auditedReason = campaignReason.trim();
      setCampaignReason("");
      await loadCampaign(String(campaignDetail.campaign_id)); await loadBase();
      showSuccess(`Lifecycle atualizado: ${CAMPAIGN_STATUS_LABEL[json.campaign.status_code] || json.campaign.status_code}. Motivo auditado: ${auditedReason}`);
    } catch (e: any) { showError(e?.message || "Falha ao alterar lifecycle."); }
    finally { setSaving(false); }
  }

  async function createCreative() {
    if (!canWrite || !campaignDetail || !needReason(creativeReason, "adicionar o creative")) return;
    setSaving(true); setMessage(null);
    try {
      await api(`/api/admin/ads/campaigns/${campaignDetail.campaign_id}/creatives`, { method: "POST", body: JSON.stringify({ ...creativeDraft, reason: creativeReason.trim() }) });
      setCreativeDraft({ creative_code: "", creative_name: "", creative_type: "TEXT", headline: "", body: "", asset_path: "", cta_label: "", cta_url: "" });
      setCreativeReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess("Creative criado com sucesso.");
    } catch (e: any) { showError(e?.message || "Falha ao criar creative."); }
    finally { setSaving(false); }
  }

  async function loadCreativeHistory(c: Row) {
    const id = String(c.creative_id);
    setCreativeHistoryLoading(prev => ({ ...prev, [id]: true }));
    setMessage(null);
    try {
      const json = await api(`/api/admin/ads/creatives/${id}/history`);
      setCreativeHistory(prev => ({ ...prev, [id]: Array.isArray(json.items) ? json.items : [] }));
      setCreativeHistoryOpen(prev => ({ ...prev, [id]: true }));
    } catch (e: any) {
      showError(e?.message || "Falha ao consultar histórico do creative.");
    } finally {
      setCreativeHistoryLoading(prev => ({ ...prev, [id]: false }));
    }
  }

  function selectCreativeForEdit(c: Row) {
    setSelectedCreativeId(String(c.creative_id));
    setCreativeDraft({ ...c });
    setCreativeReason("");
    setInvalidField(null);
    setMessage(null);
  }

  function cancelCreativeEdit() {
    setSelectedCreativeId(null);
    setCreativeDraft({ creative_code: "", creative_name: "", creative_type: "TEXT", headline: "", body: "", asset_path: "", cta_label: "", cta_url: "", status_code: "DRAFT" });
    setCreativeReason("");
    setInvalidField(null);
  }

  async function saveCreative() {
    if (!canWrite || !campaignDetail || !selectedCreativeId || !needReason(creativeReason, "salvar as alterações do creative", "creative-reason")) return;
    if (!String(creativeDraft.creative_name || "").trim()) { showError("Informe o nome do creative.", "creative-name"); return; }
    setSaving(true); setMessage(null);
    try {
      await api(`/api/admin/ads/creatives/${selectedCreativeId}`, { method: "PUT", body: JSON.stringify({
        creative_name: creativeDraft.creative_name, creative_type: creativeDraft.creative_type, headline: creativeDraft.headline || null, body: creativeDraft.body || null,
        asset_path: creativeDraft.asset_path || null, cta_label: creativeDraft.cta_label || null, cta_url: creativeDraft.cta_url || null,
        status_code: creativeDraft.status_code || "DRAFT", row_version: creativeDraft.row_version, reason: creativeReason.trim(),
      }) });
      setCreativeReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess("Creative atualizado com sucesso.");
      setSelectedCreativeId(null);
      setCreativeDraft({ creative_code: "", creative_name: "", creative_type: "TEXT", headline: "", body: "", asset_path: "", cta_label: "", cta_url: "", status_code: "DRAFT" });
    } catch (e: any) { showError(e?.message || "Falha ao atualizar creative."); }
    finally { setSaving(false); }
  }

  function selectFlightForEdit(f: Row) {
    setSelectedFlightId(String(f.flight_id));
    setFlightDraft({
      flight_id: f.flight_id,
      flight_code: f.flight_code,
      starts_at: isoToLocalInput(f.starts_at),
      ends_at: isoToLocalInput(f.ends_at),
      status_code: f.status_code,
      row_version: f.row_version,
    });
    setFlightReason("");
    setMessage(null);
  }

  function cancelFlightEdit() {
    setSelectedFlightId(null);
    setFlightDraft({ flight_code: "", starts_at: "", ends_at: "", status_code: "DRAFT", row_version: null });
    setFlightReason("");
    setMessage(null);
  }

  async function createFlight() {
    if (!canWrite || !campaignDetail) return;
    if (!flightDraft.flight_code) { showError("Informe o código do flight.", "flight-code"); return; }
    if (!validateFlight(flightReason)) return;
    setSaving(true); setMessage(null);
    try {
      const auditedReason = flightReason.trim();
      await api(`/api/admin/ads/campaigns/${campaignDetail.campaign_id}/flights`, { method: "POST", body: JSON.stringify({
        flight_code: flightDraft.flight_code,
        starts_at: localToIso(flightDraft.starts_at),
        ends_at: localToIso(flightDraft.ends_at),
        reason: auditedReason,
      }) });
      setSelectedFlightId(null);
      setFlightDraft({ flight_code: "", starts_at: "", ends_at: "", status_code: "DRAFT", row_version: null });
      setFlightReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess(`Flight criado com sucesso. Motivo auditado: ${auditedReason}`);
    } catch (e: any) { showError(e?.message || "Falha ao criar flight."); }
    finally { setSaving(false); }
  }

  async function saveFlight() {
    if (!canWrite || !campaignDetail || !selectedFlightId || !validateFlight(flightReason)) return;
    setSaving(true); setMessage(null);
    try {
      const auditedReason = flightReason.trim();
      await api(`/api/admin/ads/flights/${selectedFlightId}`, { method: "PUT", body: JSON.stringify({
        starts_at: localToIso(flightDraft.starts_at),
        ends_at: localToIso(flightDraft.ends_at),
        status_code: flightDraft.status_code,
        row_version: flightDraft.row_version,
        reason: auditedReason,
      }) });
      setFlightReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess(`Flight atualizado com sucesso. Motivo auditado: ${auditedReason}`);
    } catch (e: any) { showError(e?.message || "Falha ao atualizar flight."); }
    finally { setSaving(false); }
  }

  async function setCommercialTerms() {
    if (!canWrite || !campaignDetail || !needReason(commercialReason, "salvar os termos comerciais")) return;
    setSaving(true); setMessage(null);
    try {
      await api(`/api/admin/ads/campaigns/${campaignDetail.campaign_id}/commercial-terms`, { method: "PUT", body: JSON.stringify({
        currency_code: commercialDraft.currency_code || "BRL",
        pricing_model_code: "FIXED",
        contracted_amount: commercialDraft.contracted_amount === "" ? null : Number(commercialDraft.contracted_amount),
        unit_price: commercialDraft.unit_price === "" || commercialDraft.unit_price == null ? null : Number(commercialDraft.unit_price),
        notes: commercialDraft.notes || null,
        reason: commercialReason.trim(),
      }) });
      setCommercialReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess("Termos comerciais atualizados com sucesso.");
    } catch (e: any) { showError(e?.message || "Falha ao atualizar termos comerciais."); }
    finally { setSaving(false); }
  }

  async function setBudget() {
    if (!canWrite || !campaignDetail || !needReason(budgetReason, "salvar o budget")) return;
    setSaving(true); setMessage(null);
    try {
      await api(`/api/admin/ads/campaigns/${campaignDetail.campaign_id}/budget`, { method: "PUT", body: JSON.stringify({
        currency_code: budgetDraft.currency_code || commercialDraft.currency_code || "BRL",
        total_budget: Number(budgetDraft.total_budget),
        daily_budget: budgetDraft.daily_budget === "" || budgetDraft.daily_budget == null ? null : Number(budgetDraft.daily_budget),
        status_code: budgetDraft.status_code || "ACTIVE",
        reason: budgetReason.trim(),
      }) });
      setBudgetReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess("Budget atualizado com sucesso.");
    } catch (e: any) { showError(e?.message || "Falha ao atualizar budget."); }
    finally { setSaving(false); }
  }

  async function addPlacement() {
    if (!canWrite || !campaignDetail || !placementToAdd || !needReason(placementReason, "associar o placement")) return;
    setSaving(true); setMessage(null);
    try {
      await api(`/api/admin/ads/campaigns/${campaignDetail.campaign_id}/placements`, { method: "POST", body: JSON.stringify({ placement_id: placementToAdd, reason: placementReason.trim() }) });
      const auditedReason = placementReason.trim();
      setPlacementToAdd(""); setPlacementReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess(`Placement associado com sucesso. Motivo auditado: ${auditedReason}`);
    } catch (e: any) { showError(e?.message || "Falha ao associar placement."); }
    finally { setSaving(false); }
  }

  async function removePlacement(p: Row) {
    if (!canWrite || !campaignDetail || !needReason(placementReason, "desassociar o placement")) return;
    setSaving(true); setMessage(null);
    try {
      await api(`/api/admin/ads/campaigns/${campaignDetail.campaign_id}/placements/${p.placement_id}`, { method: "DELETE", body: JSON.stringify({ reason: placementReason.trim() }) });
      const auditedReason = placementReason.trim();
      setPlacementReason("");
      await loadCampaign(String(campaignDetail.campaign_id));
      showSuccess(`Placement desassociado com sucesso. Motivo auditado: ${auditedReason}`);
    } catch (e: any) { showError(e?.message || "Falha ao desassociar placement."); }
    finally { setSaving(false); }
  }

  const tabButton = (value: Tab, label: string) => <button onClick={() => setTab(value)} style={{ ...button, background: tab === value ? "var(--hdud-text)" : "var(--hdud-surface)", color: tab === value ? "var(--hdud-bg)" : "var(--hdud-text)" }}>{label}</button>;

  const isNew = selectedAdvertiserId === "new";
  const cnpjValue = formatCnpj(advertiserDraft?.tax_id || "");
  const providerLocation = [cnpjLookupMeta?.municipio, cnpjLookupMeta?.uf].filter(Boolean).join(" / ");
  const detail = campaignDetail;
  const campaignSteps = [
    { label: "Campanha", hint: "Dados básicos" },
    { label: "Creative", hint: "Peça publicitária" },
    { label: "Veiculação", hint: "Onde e quando" },
    { label: "Comercial", hint: "Termos e budget" },
    { label: "Revisão", hint: "Conferir e enviar" },
  ];
  const terminal = ["CANCELLED", "COMPLETED"].includes(String(detail?.status_code || ""));
  const canMutateCampaign = canWrite && !terminal;
  const campaignEditable = selectedCampaignId === "new" || (!!detail && !["CANCELLED", "COMPLETED"].includes(String(detail.status_code || "")));
  const hasCampaignLifecycleAction = !!detail && ["DRAFT", "REJECTED", "PENDING_APPROVAL", "APPROVED", "ACTIVE", "PAUSED"].includes(String(detail.status_code || ""));

  return <div style={{ maxWidth: 1440, margin: "0 auto", userSelect: "text" }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 18, alignItems: "end", marginBottom: 14 }}>
      <div><div style={{ fontSize: 12, opacity: .58, fontWeight: 900, textTransform: "uppercase", letterSpacing: ".08em" }}>Administração</div><h1 style={{ margin: "5px 0 4px", fontSize: 28 }}>HDUD Ads</h1><div style={{ opacity: .66 }}>Publicidade comercial de terceiros — separada das Campanhas institucionais da HDUD.</div></div>
      <div style={{ display: "flex", gap: 8 }}>{tabButton("campaigns", "Campanhas Ads")}{tabButton("advertisers", "Anunciantes")}{tabButton("placements", "Placements Ads")}</div>
    </div>
    <div style={{ ...card, padding: "10px 12px", marginBottom: 14, display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}><div style={{ fontSize: 12, fontWeight: 800 }}>Domínio Ads próprio. Não utiliza <code>platform_campaign</code> e não administra conteúdo editorial dos autores.</div><div style={muted}>{canWrite ? "ADS_READ + ADS_WRITE" : "ADS_READ · somente leitura"}</div></div>
    {message ? <div
      role={messageType === "error" ? "alert" : "status"}
      aria-live={messageType === "error" ? "assertive" : "polite"}
      style={{ position: "fixed", inset: 0, zIndex: 10000, pointerEvents: "none" }}
    >
      <div style={{
        width: "min(350px, calc(100vw - 32px))",
        minHeight: "150px",
        boxSizing: "border-box",
        borderRadius: 18,
        border: messageType === "error" ? "2px solid #b42318" : messageType === "success" ? "2px solid #16794b" : "1px solid var(--hdud-border)",
        background: "var(--hdud-surface)",
        color: "var(--hdud-text)",
        boxShadow: "0 28px 90px color-mix(in srgb, var(--hdud-shadow-2) 28%, transparent)",
        display: "grid",
        placeItems: "center",
        textAlign: "center",
        padding: "22px 28px",
        position: "absolute",
        left: messagePos ? messagePos.x : "50%",
        top: messagePos ? messagePos.y : "50%",
        transform: messagePos ? "none" : "translate(-50%, -50%)",
        pointerEvents: "auto",
      }}
      onPointerDown={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest("button")) return;
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.setPointerCapture(e.pointerId);
        setMessagePos({ x: rect.left, y: rect.top });
        setMessageDrag({ pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, baseX: rect.left, baseY: rect.top });
      }}
      onPointerMove={(e) => {
        if (!messageDrag || e.pointerId !== messageDrag.pointerId) return;
        const w = e.currentTarget.offsetWidth, h = e.currentTarget.offsetHeight;
        const x = Math.max(8, Math.min(window.innerWidth - w - 8, messageDrag.baseX + e.clientX - messageDrag.startX));
        const y = Math.max(8, Math.min(window.innerHeight - h - 8, messageDrag.baseY + e.clientY - messageDrag.startY));
        setMessagePos({ x, y });
      }}
      onPointerUp={(e) => { if (messageDrag && e.pointerId === messageDrag.pointerId) setMessageDrag(null); }}
      onPointerCancel={() => setMessageDrag(null)}
      >
        <button type="button" aria-label="Fechar mensagem" onClick={() => setMessage(null)} style={{ ...button, position: "absolute", top: 14, right: 14, width: 38, padding: 0, borderRadius: 999, fontSize: 20, lineHeight: 1 }}>×</button>
        <div style={{ cursor: messageDrag ? "grabbing" : "grab", touchAction: "none" }}>
          <div aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 999, margin: "0 auto 12px", display: "grid", placeItems: "center", border: messageType === "error" ? "2px solid #b42318" : messageType === "success" ? "2px solid #16794b" : "1px solid var(--hdud-border)", fontSize: 21, fontWeight: 900 }}>
            {messageType === "error" ? "!" : messageType === "success" ? "✓" : "i"}
          </div>
          <div style={{ fontSize: 18, fontWeight: 950, letterSpacing: "-0.02em" }}>
            {messageType === "error" ? "Operação não realizada" : messageType === "success" ? "Alteração executada com sucesso." : "Informação"}
          </div>
          <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.55, opacity: .78, maxWidth: 520 }}>{message}</div>
          {messageType === "error" ? <div style={{ ...muted, marginTop: 8, lineHeight: 1.35 }}>Corrija a informação indicada e tente novamente.</div> : null}
        </div>
      </div>
    </div> : null}
    
    {loading ? <div style={{ ...card, padding: 24 }}>Carregando HDUD Ads…</div> : (
      <>
        {tab === "advertisers" && (
          <div style={{ display: "grid", gridTemplateColumns: "320px minmax(0,1fr)", gap: 16, alignItems: "start" }}>
            <div style={{ ...card, padding: 10 }}>
              {canWrite ? <button onClick={newAdvertiser} style={{ ...primary, width: "100%", marginBottom: 10 }}>+ Novo anunciante</button> : null}
              {advertisers.length === 0 ? <div style={{ padding: 12, opacity: .65 }}>Nenhum anunciante.</div> : advertisers.map(a => <button key={a.advertiser_id} onClick={() => selectAdvertiser(a)} style={{ width: "100%", border: String(a.advertiser_id) === selectedAdvertiserId ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: String(a.advertiser_id) === selectedAdvertiserId ? "var(--hdud-accent-bg)" : "transparent", borderRadius: 14, padding: "11px 12px", textAlign: "left", color: "var(--hdud-text)", cursor: "pointer", marginBottom: 4 }}>
                <strong>{a.advertiser_name}</strong><div style={{ ...muted, marginTop: 4 }}>{a.advertiser_code} · {ADVERTISER_STATUS_LABEL[a.status_code] || a.status_code}</div>
              </button>)}
            </div>

            {advertiserDraft ? <div style={{ ...card, padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
                <div><h2 style={{ margin: 0 }}>{isNew ? "Novo anunciante" : advertiserDraft.advertiser_name}</h2><div style={muted}>{isNew ? "Comece pelo CNPJ. A HDUD consulta os dados cadastrais pelo backend." : `advertiser_id ${advertiserDraft.advertiser_id}`}</div></div>
                {!isNew ? <strong>{ADVERTISER_STATUS_LABEL[advertiserDraft.status_code] || advertiserDraft.status_code}</strong> : null}
              </div>

              {isNew ? <div style={{ border: "1px solid var(--hdud-border)", borderRadius: 16, padding: 14, background: "var(--hdud-surface-2)", marginBottom: 16 }}>
                <div style={{ fontWeight: 900, marginBottom: 8 }}>Consultar CNPJ</div>
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 10, alignItems: "end" }}>
                  <label>CNPJ
                    <input
                      readOnly={!canWrite || cnpjLookupLoading}
                      style={{ ...field, marginTop: 5 }}
                      inputMode="numeric"
                      maxLength={18}
                      placeholder="00.000.000/0000-00"
                      value={cnpjValue}
                      onChange={e => {
                        if (!canWrite || cnpjLookupLoading) return;
                        const value = formatCnpj(e.target.value);
                        setAdvertiserDraft({ ...advertiserDraft, tax_id: value, advertiser_code: "", advertiser_name: "", legal_name: "", email: "", phone: "", status_code: advertiserDraft.status_code || "ACTIVE" });
                        setCnpjLookupMeta(null);
                        setMessage(null);
                      }}
                    /></label>
                  <button type="button" disabled={!canWrite || cnpjLookupLoading || String(advertiserDraft.tax_id || "").replace(/\D/g, "").length !== 14} onClick={() => void lookupAdvertiserCnpj()} style={{ ...primary, opacity: cnpjLookupLoading ? .65 : 1 }}>
                    {cnpjLookupLoading ? "Consultando…" : "Consultar"}
                  </button>
                </div>
                <div style={{ ...muted, marginTop: 8 }}>A consulta externa é feita pelo backend HDUD. O navegador não acessa o provedor diretamente.</div>
              </div> : null}

              {(!isNew || cnpjLookupMeta) ? <>
                {isNew && cnpjLookupMeta ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                  <div style={{ border: "1px solid var(--hdud-border)", borderRadius: 14, padding: 12 }}>
                    <div style={muted}>SITUAÇÃO CADASTRAL</div>
                    <strong style={{ display: "block", marginTop: 4 }}>{cnpjLookupMeta.registration_status}</strong>
                    {cnpjLookupMeta.registration_status_date ? <div style={{ ...muted, marginTop: 3 }}>desde {cnpjLookupMeta.registration_status_date}</div> : null}
                  </div>
                  <div style={{ border: "1px solid var(--hdud-border)", borderRadius: 14, padding: 12 }}>
                    <div style={muted}>FONTE DA CONSULTA</div>
                    <strong style={{ display: "block", marginTop: 4 }}>{cnpjLookupMeta.source}</strong>
                    {providerLocation ? <div style={{ ...muted, marginTop: 3 }}>{providerLocation}</div> : null}
                  </div>
                </div> : null}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  {!isNew ? <label>Código<input readOnly style={field} value={advertiserDraft.advertiser_code || ""}/></label> : null}
                  <label>Status HDUD<select disabled={!canWrite} style={{ ...field, cursor: "pointer" }} value={advertiserDraft.status_code || "ACTIVE"} onChange={e => setAdvertiserDraft({ ...advertiserDraft, status_code: e.target.value })}><option value="ACTIVE">Ativo</option><option value="INACTIVE">Inativo</option><option value="BLOCKED">Bloqueado</option></select></label>
                  <label>Nome fantasia<input readOnly={!canWrite} style={field} value={advertiserDraft.advertiser_name || ""} onChange={e => setAdvertiserDraft({ ...advertiserDraft, advertiser_name: e.target.value })}/></label>
                  <label>Razão social<input readOnly={!canWrite} style={field} value={advertiserDraft.legal_name || ""} onChange={e => setAdvertiserDraft({ ...advertiserDraft, legal_name: e.target.value })}/></label>
                  {!isNew ? <label>CNPJ<input readOnly={!canWrite} style={field} inputMode="numeric" maxLength={18} placeholder="00.000.000/0000-00" value={formatCnpj(advertiserDraft.tax_id || "")} onChange={e => setAdvertiserDraft({ ...advertiserDraft, tax_id: formatCnpj(e.target.value) })}/></label> : <label>CNPJ confirmado<input readOnly style={field} value={cnpjValue}/></label>}
                  <label>E-mail<input readOnly={!canWrite} style={field} value={advertiserDraft.email || ""} onChange={e => setAdvertiserDraft({ ...advertiserDraft, email: e.target.value })}/></label>
                  <label>Telefone<input readOnly={!canWrite} style={field} value={advertiserDraft.phone || ""} onChange={e => setAdvertiserDraft({ ...advertiserDraft, phone: e.target.value })}/></label>
                </div>

                {isNew ? <div style={{ ...muted, marginTop: 10 }}>Situação cadastral externa é informativa. O Status HDUD continua sendo uma decisão administrativa independente.</div> : null}
                {canWrite ? <label style={{ display: "block", marginTop: 14, fontWeight: 800 }}>Motivo da operação *<input data-hdud-field="advertiser-reason" style={{ ...field, marginTop: 5, ...invalidStyle("advertiser-reason") }} value={advertiserReason} onChange={e => setAdvertiserReason(e.target.value)} placeholder="Informe a justificativa desta operação"/></label> : null}
                <div style={{ marginTop: 16, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  {canWrite ? <button disabled={saving || (isNew && !cnpjLookupMeta)} onClick={saveAdvertiser} style={primary}>{saving ? "Salvando…" : "Salvar alterações"}</button> : null}
                  {canWrite ? <button type="button" disabled={saving} onClick={() => void cancelAdvertiserEdit()} style={button}>Cancelar alterações</button> : null}
                  {!isNew ? <button type="button" disabled={advertiserHistoryLoading} onClick={() => advertiserHistoryOpen ? setAdvertiserHistoryOpen(false) : void loadAdvertiserHistory()} style={button}>{advertiserHistoryLoading ? "Carregando…" : advertiserHistoryOpen ? "Ocultar histórico" : "Histórico de alterações"}</button> : null}
                </div>
                {!isNew && advertiserHistoryOpen ? <div style={{ marginTop: 16, borderTop: "1px solid var(--hdud-border)", paddingTop: 14 }}>
                  <div style={{ fontWeight: 900, marginBottom: 8 }}>Histórico de alterações</div>
                  {advertiserHistory.length === 0 ? <div style={muted}>Nenhuma alteração registrada.</div> : advertiserHistory.map((h: Row, i: number) => <div key={`${h.created_at}-${i}`} style={{ padding: "10px 0", borderTop: i ? "1px solid var(--hdud-border)" : "none" }}>
                    <div><strong>{h.actor_label || (h.actor_user_id ? `Operador #${h.actor_user_id}` : "Operador")}</strong> <span style={muted}>· {h.created_at ? new Date(h.created_at).toLocaleString("pt-BR") : ""}</span></div>
                    <div style={{ ...muted, marginTop: 4 }}>{advertiserChanges(h)}</div>
                  </div>)}
                </div> : null}
              </> : <div style={{ ...muted, padding: "4px 2px" }}>Informe o CNPJ e clique em Consultar para carregar os dados cadastrais.</div>}
            </div> : <div style={{ ...card, padding: 24, opacity: .65 }}>Selecione um anunciante.</div>}
          </div>
        )}

        {tab === "placements" && (
          <div style={{ display: "grid", gridTemplateColumns: "320px minmax(0,1fr)", gap: 16, alignItems: "start" }}>
            <div style={{ ...card, padding: 10 }}>
              {canWrite ? <button onClick={newPlacement} style={{ ...primary, width: "100%", marginBottom: 10 }}>+ Novo placement</button> : null}
              {placements.length === 0 ? <div style={{ padding: 12, opacity: .65 }}>Nenhum placement Ads.</div> : placements.map(p => <button key={p.placement_id} onClick={() => selectPlacement(p)} style={{ width: "100%", border: String(p.placement_id) === selectedPlacementId ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: String(p.placement_id) === selectedPlacementId ? "var(--hdud-accent-bg)" : "transparent", borderRadius: 14, padding: "11px 12px", textAlign: "left", color: "var(--hdud-text)", cursor: "pointer", marginBottom: 4 }}><strong>{p.placement_name}</strong><div style={{ ...muted, marginTop: 4 }}>{p.surface_code} · {ADVERTISER_STATUS_LABEL[p.status_code] || p.status_code}</div></button>)}
            </div>
            {placementDraft ? <div style={{ ...card, padding: 18 }}>
              <h2 style={{ marginTop: 0 }}>{selectedPlacementId === "new" ? "Novo placement Ads" : placementDraft.placement_name}</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <label>Código<input readOnly={!canWrite || selectedPlacementId !== "new"} style={field} value={placementDraft.placement_code || ""} onChange={e => setPlacementDraft({ ...placementDraft, placement_code: codeOf(e.target.value) })}/></label>
                <label>Superfície<input readOnly={!canWrite} style={field} value={placementDraft.surface_code || ""} onChange={e => setPlacementDraft({ ...placementDraft, surface_code: codeOf(e.target.value) })}/></label>
                <label>Nome<input readOnly={!canWrite} style={field} value={placementDraft.placement_name || ""} onChange={e => setPlacementDraft({ ...placementDraft, placement_name: e.target.value })}/></label>
                <label>Status<select disabled={!canWrite} style={{ ...field, cursor: "pointer" }} value={placementDraft.status_code || "ACTIVE"} onChange={e => setPlacementDraft({ ...placementDraft, status_code: e.target.value })}><option value="ACTIVE">Ativo</option><option value="INACTIVE">Inativo</option></select></label>
                <label style={{ gridColumn: "1 / -1" }}>Descrição<textarea readOnly={!canWrite} style={{ ...field, minHeight: 82 }} value={placementDraft.description || ""} onChange={e => setPlacementDraft({ ...placementDraft, description: e.target.value })}/></label>
                <label>Máximo de creatives<input readOnly={!canWrite} type="number" min={1} style={field} value={placementDraft.max_creatives ?? ""} onChange={e => setPlacementDraft({ ...placementDraft, max_creatives: e.target.value })}/></label>
              </div>
              {canWrite ? <div style={{ marginTop: 16 }}><label style={{ fontWeight: 800 }}>Motivo administrativo *<input style={{ ...field, marginTop: 5 }} value={placementAdminReason} onChange={e => setPlacementAdminReason(e.target.value)} /></label><button disabled={saving} onClick={savePlacement} style={{ ...primary, marginTop: 10 }}>{saving ? "Salvando…" : "Salvar placement"}</button></div> : null}
            </div> : <div style={{ ...card, padding: 24, opacity: .65 }}>Selecione um placement.</div>}
          </div>
        )}

        {tab === "campaigns" && (
          <div style={{ display: "grid", gridTemplateColumns: "320px minmax(0,1fr)", gap: 16, alignItems: "start" }}>
            <div style={{ ...card, padding: 10 }}>
              {canWrite ? <button onClick={newCampaign} style={{ ...primary, width: "100%", marginBottom: 10 }}>+ Nova campanha Ads</button> : null}
              {campaigns.length === 0 ? <div style={{ padding: 12, opacity: .65 }}>Nenhuma campanha Ads.</div> : campaigns.map(c => <button key={c.campaign_id} onClick={() => selectCampaign(c)} style={{ width: "100%", border: String(c.campaign_id) === selectedCampaignId ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: String(c.campaign_id) === selectedCampaignId ? "var(--hdud-accent-bg)" : "transparent", borderRadius: 14, padding: "11px 12px", textAlign: "left", color: "var(--hdud-text)", cursor: "pointer", marginBottom: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><strong>{c.campaign_name}</strong><span style={muted}>{c.campaign_id}</span></div>
                <div style={{ ...muted, marginTop: 4 }}>{c.advertiser_name} · {CAMPAIGN_STATUS_LABEL[c.status_code] || c.status_code}</div>
              </button>)}
            </div>

            {campaignDraft ? <div style={{ display: "grid", gap: 14 }}>
              {selectedCampaignId !== "new" ? <div style={{ ...card, padding: 10, boxShadow: "none" }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
                  {campaignSteps.map((step, index) => <button key={step.label} type="button" onClick={() => setCampaignStep(index)} style={{ ...button, minHeight: 58, padding: "8px 10px", background: campaignStep === index ? "var(--hdud-text)" : "transparent", color: campaignStep === index ? "var(--hdud-bg)" : "var(--hdud-text)", border: campaignStep === index ? "1px solid var(--hdud-text)" : "1px solid var(--hdud-border)" }}>
                    <span style={{ display: "block", fontSize: 11, opacity: .7 }}>{index + 1}</span>
                    <span style={{ display: "block" }}>{step.label}</span>
                    <span style={{ display: "block", fontSize: 10, opacity: .62, fontWeight: 600 }}>{step.hint}</span>
                  </button>)}
                </div>
              </div> : null}
              {(selectedCampaignId === "new" || campaignStep === 0) ? <div style={{ ...card, padding: 18 }}>
                {!canWrite ? <div style={{ marginBottom: 14, padding: "10px 12px", borderRadius: 12, background: "var(--hdud-surface-2)", fontWeight: 800, fontSize: 12 }}>Somente leitura — sua sessão possui ADS_READ, mas não ADS_WRITE.</div> : null}
                <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 14 }}><div><h2 style={{ margin: 0 }}>{selectedCampaignId === "new" ? "Nova campanha Ads" : campaignDraft.campaign_name}</h2><div style={muted}>{selectedCampaignId === "new" ? "Publicidade comercial de terceiros" : `${campaignDraft.campaign_code} · campaign_id ${campaignDraft.campaign_id}`}</div></div><strong>{CAMPAIGN_STATUS_LABEL[campaignDraft.status_code] || campaignDraft.status_code}</strong></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <label>Anunciante<select disabled={!canWrite || selectedCampaignId !== "new"} style={{ ...field, cursor: "pointer" }} value={campaignDraft.advertiser_id || ""} onChange={e => setCampaignDraft({ ...campaignDraft, advertiser_id: e.target.value })}><option value="">Selecione</option>{advertisers.map(a => <option key={a.advertiser_id} value={a.advertiser_id}>{a.advertiser_name}</option>)}</select></label>
                  <label>Código<input readOnly={!canWrite || selectedCampaignId !== "new"} style={field} value={campaignDraft.campaign_code || ""} onChange={e => setCampaignDraft({ ...campaignDraft, campaign_code: codeOf(e.target.value) })}/></label>
                  <label style={{ gridColumn: "1 / -1" }}>Nome da campanha<input readOnly={!canWrite || !campaignEditable} style={field} value={campaignDraft.campaign_name || ""} onChange={e => setCampaignDraft({ ...campaignDraft, campaign_name: e.target.value })}/></label>
                  <label>Início<input readOnly={!canWrite || !campaignEditable} type="datetime-local" style={field} value={isoToLocalInput(campaignDraft.starts_at)} onChange={e => setCampaignDraft({ ...campaignDraft, starts_at: e.target.value })}/></label>
                  <label>Fim<input readOnly={!canWrite || !campaignEditable} type="datetime-local" style={field} value={isoToLocalInput(campaignDraft.ends_at)} onChange={e => setCampaignDraft({ ...campaignDraft, ends_at: e.target.value })}/></label>
                </div>
                {canWrite && (campaignEditable || hasCampaignLifecycleAction) ? <div style={{ marginTop: 15 }}><label style={{ fontWeight: 800 }}>Motivo da operação *<input style={{ ...field, marginTop: 5 }} value={campaignReason} onChange={e => setCampaignReason(e.target.value)} placeholder="Ex.: Homologação da primeira campanha Ads Nike"/><div style={{ ...muted, marginTop: 5 }}>O motivo é usado somente na próxima operação e fica registrado na auditoria.</div></label><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {campaignEditable ? <button disabled={saving} onClick={saveCampaign} style={primary}>{selectedCampaignId === "new" ? "Criar campanha" : detail?.status_code === "REJECTED" ? "Salvar e voltar para rascunho" : "Salvar campanha"}</button> : null}
                  {detail?.status_code === "DRAFT" ? <button disabled={saving} onClick={() => lifecycle("submit")} style={button}>Enviar para aprovação</button> : null}
                  {detail?.status_code === "PENDING_APPROVAL" ? <><button disabled={saving} onClick={() => lifecycle("approve")} style={button}>Aprovar</button><button disabled={saving} onClick={() => lifecycle("reject")} style={button}>Rejeitar</button></> : null}
                  {["APPROVED", "PAUSED"].includes(String(detail?.status_code)) ? <button disabled={saving || !detail?.readiness?.activation_ready} onClick={() => lifecycle("activate")} style={button}>Ativar</button> : null}
                  {detail?.status_code === "ACTIVE" ? <button disabled={saving} onClick={() => lifecycle("pause")} style={button}>Pausar</button> : null}
                  {["DRAFT", "REJECTED", "APPROVED", "PAUSED"].includes(String(detail?.status_code)) ? <button disabled={saving} onClick={() => lifecycle("cancel")} style={button}>Cancelar</button> : null}
                </div></div> : null}
                {detail && !campaignEditable && !hasCampaignLifecycleAction ? <div style={{ marginTop: 15, padding: 12, border: "1px solid var(--hdud-border)", borderRadius: 12, opacity: .72 }}><strong>{terminal ? "Campanha encerrada" : "Campanha bloqueada para edição"}</strong><div style={{ ...muted, marginTop: 4 }}>{terminal ? "Este estado é terminal. Nenhuma alteração ou reativação é permitida." : "Os dados básicos não podem ser alterados neste estado."}</div></div> : null}
              </div> : null}

              {detail ? <>
                {campaignStep === 4 ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ ...card, padding: 12, boxShadow: "none" }}>
                    <div style={{ fontSize: 11, fontWeight: 900, opacity: .65 }}>PRONTA PARA APROVAÇÃO</div>
                    <div style={{ fontSize: 18, fontWeight: 900, marginTop: 3 }}>{detail.status_code === "CANCELLED" ? "Não" : detail.readiness?.ready ? "Sim" : "Não"}</div>
                    {!detail.readiness?.ready && Array.isArray(detail.readiness?.missing) ? <div style={{ ...muted, marginTop: 5 }}>{readinessText(detail.readiness.missing)}</div> : null}
                  </div>
                  <div style={{ ...card, padding: 12, boxShadow: "none" }}>
                    <div style={{ fontSize: 11, fontWeight: 900, opacity: .65 }}>PRONTA PARA ATIVAR</div>
                    <div style={{ fontSize: 18, fontWeight: 900, marginTop: 3 }}>{detail.status_code === "CANCELLED" ? "Não" : detail.readiness?.activation_ready ? "Sim" : "Não"}</div>
                    {!detail.readiness?.activation_ready && Array.isArray(detail.readiness?.activation_missing) ? <div style={{ ...muted, marginTop: 5 }}>{readinessText(detail.readiness.activation_missing)}</div> : null}
                  </div>
                </div> : null}

                {campaignStep === 1 ? <div style={{ ...card, padding: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}><h3 style={{ margin: 0 }}>Creative</h3><span style={muted}>{detail.creatives?.length || 0} cadastrados</span></div>
                  {(detail.creatives || []).map((c: Row) => {
                    const cid = String(c.creative_id);
                    const historyItems = creativeHistory[cid] || [];
                    const historyOpen = !!creativeHistoryOpen[cid];
                    return <div key={cid} style={{ padding: "14px 0", borderTop: "1px solid var(--hdud-border)" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 14, alignItems: "start" }}>
                        <div onClick={() => selectCreativeForEdit(c)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") selectCreativeForEdit(c); }} style={{ cursor: "pointer" }}>
                          <div style={{ fontSize: 11, fontWeight: 900, opacity: .62, marginBottom: 4 }}>CREATIVE CADASTRADO · CLIQUE PARA SELECIONAR</div>
                          <strong style={{ fontSize: 16 }}>{c.creative_name}</strong>
                          <div style={{ ...muted, marginTop: 3 }}>{c.creative_code} · {c.creative_type} · {CREATIVE_STATUS_LABEL[c.status_code] || c.status_code}</div>
                          <div style={{ marginTop: 5 }}>{c.headline || "Sem headline"}</div>
                          {c.body ? <div style={{ ...muted, marginTop: 4 }}>{c.body}</div> : null}
                        </div>
                        <button onClick={() => historyOpen
                          ? setCreativeHistoryOpen(prev => ({ ...prev, [cid]: false }))
                          : void loadCreativeHistory(c)}
                          disabled={!!creativeHistoryLoading[cid]}
                          style={button}>
                          {creativeHistoryLoading[cid] ? "Carregando..." : historyOpen ? "Fechar histórico" : "Histórico"}
                        </button>
                      </div>

                      {historyOpen ? <div style={{ marginTop: 12, padding: 12, border: "1px solid var(--hdud-border)", borderRadius: 12 }}>
                        <div style={{ fontWeight: 800, marginBottom: 7 }}>Histórico de alterações</div>
                        {historyItems.length === 0 ? <div style={muted}>Nenhuma alteração auditada encontrada.</div> :
                          historyItems.map((h: Row, idx: number) => <div key={`${cid}-${idx}`} style={{ padding: "8px 0", borderTop: idx ? "1px solid var(--hdud-border)" : "none" }}>
                            <strong>{h.event_code === "ADS_CREATIVE_CREATE" ? "Criação" : "Alteração"}</strong>
                            <div style={muted}>{h.actor_label || `user_id ${h.actor_user_id || "?"}`} · {h.created_at ? new Date(h.created_at).toLocaleString("pt-BR") : "data indisponível"}</div>
                            <div style={{ marginTop: 3 }}>Motivo: {h.reason || "Não informado"}</div>
                          </div>)}
                      </div> : null}
                    </div>;
                  })}

                  {canMutateCampaign ? <div style={{ marginTop: 16, paddingTop: 16, borderTop: "2px solid var(--hdud-border)" }}>
                    <div style={{ fontSize: 11, fontWeight: 900, opacity: .62, marginBottom: 8 }}>{selectedCreativeId ? "EDITAR CREATIVE" : "ADICIONAR NOVO CREATIVE"}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <input readOnly={!!selectedCreativeId} style={field} placeholder="Código do creative" value={creativeDraft.creative_code} onChange={e => setCreativeDraft({ ...creativeDraft, creative_code: codeOf(e.target.value) })}/><input data-hdud-field="creative-name" style={{ ...field, ...invalidStyle("creative-name") }} placeholder="Nome" value={creativeDraft.creative_name} onChange={e => setCreativeDraft({ ...creativeDraft, creative_name: e.target.value })}/>
                      <label>Formato<select style={{ ...field, cursor: "pointer" }} value={creativeDraft.creative_type || "TEXT"} onChange={e => setCreativeDraft({ ...creativeDraft, creative_type: e.target.value })}><option value="TEXT">Texto</option><option value="IMAGE">Imagem</option><option value="BANNER">Banner</option></select></label>{selectedCreativeId ? <label>Status<select style={{ ...field, cursor: "pointer" }} value={creativeDraft.status_code || "DRAFT"} onChange={e => setCreativeDraft({ ...creativeDraft, status_code: e.target.value })}><option value="DRAFT">Rascunho</option><option value="ACTIVE">Ativo</option><option value="PAUSED">Pausado</option><option value="REJECTED">Rejeitado</option><option value="ARCHIVED">Arquivado</option></select></label> : null}<input style={field} placeholder="Mídia / asset (imagem, GIF, WebP...)" value={creativeDraft.asset_path || ""} onChange={e => setCreativeDraft({ ...creativeDraft, asset_path: e.target.value })}/>
                      <input style={field} placeholder="Headline" value={creativeDraft.headline} onChange={e => setCreativeDraft({ ...creativeDraft, headline: e.target.value })}/><input style={field} placeholder="CTA" value={creativeDraft.cta_label} onChange={e => setCreativeDraft({ ...creativeDraft, cta_label: e.target.value })}/>
                      <textarea style={{ ...field, gridColumn: "1 / -1", minHeight: 72 }} placeholder="Texto" value={creativeDraft.body} onChange={e => setCreativeDraft({ ...creativeDraft, body: e.target.value })}/>
                      <input style={field} placeholder="URL do CTA" value={creativeDraft.cta_url} onChange={e => setCreativeDraft({ ...creativeDraft, cta_url: e.target.value })}/>
                      <label style={{ gridColumn: "1 / -1", fontWeight: 800 }}>{selectedCreativeId ? "Motivo da operação *" : "Motivo da criação *"}
                        <input data-hdud-field="creative-reason" style={{ ...field, marginTop: 5, ...invalidStyle("creative-reason") }} value={creativeReason} onChange={e => setCreativeReason(e.target.value)} placeholder="Informe a justificativa para criar este creative"/>
                      </label>
                      <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8 }}>{selectedCreativeId ? <button type="button" onClick={cancelCreativeEdit} style={button}>Cancelar edição</button> : null}<button disabled={saving} onClick={selectedCreativeId ? saveCreative : createCreative} style={{ ...button, flex: 1 }}>{selectedCreativeId ? "Salvar alterações do creative" : "Adicionar creative"}</button></div><div style={{ ...muted, gridColumn: "1 / -1" }}>Alterar os campos não salva automaticamente. A persistência ocorre somente pelo botão acima.</div>
                    </div>
                  </div> : null}
                </div> : null}

                {campaignStep === 2 ? <>
                <div style={{ ...card, padding: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}><h3 style={{ margin: 0 }}>Onde veicular</h3><span style={muted}>Inventário próprio do Ads</span></div>
                  {(detail.placements || []).map((p: Row) => <div key={p.placement_id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "9px 0", borderTop: "1px solid var(--hdud-border)" }}><div><strong>{p.placement_name}</strong><div style={muted}>{p.surface_code} · placement {ADVERTISER_STATUS_LABEL[p.status_code] || p.status_code} · associação {ASSOCIATION_STATUS_LABEL[p.association_status] || p.association_status}</div></div>{canMutateCampaign && p.association_status === "ACTIVE" ? <button onClick={() => void removePlacement(p)} style={button}>Desassociar</button> : null}</div>)}
                  {canMutateCampaign ? <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, marginTop: 12 }}><label style={{ gridColumn: "1 / -1", fontWeight: 800 }}>Motivo da operação *<input style={{ ...field, marginTop: 5 }} value={placementReason} onChange={e => setPlacementReason(e.target.value)} placeholder="Informe a justificativa desta operação"/></label><select style={{ ...field, cursor: "pointer" }} value={placementToAdd} onChange={e => setPlacementToAdd(e.target.value)}><option value="">Selecionar placement</option>{placements.filter(p => !(detail.placements || []).some((x: Row) => String(x.placement_id) === String(p.placement_id) && x.association_status === "ACTIVE")).map(p => <option key={p.placement_id} value={p.placement_id}>{p.placement_name}</option>)}</select><button disabled={!placementToAdd || saving} onClick={addPlacement} style={button}>Associar</button></div> : null}
                </div>

                <div style={{ ...card, padding: 18 }}>
                  <h3 style={{ marginTop: 0 }}>Flights</h3>
                  {(detail.flights || []).map((f: Row) => <button type="button" key={f.flight_id} onClick={() => selectFlightForEdit(f)} style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr auto", gap: 10, padding: "12px 0", border: 0, borderTop: "1px solid var(--hdud-border)", background: selectedFlightId === String(f.flight_id) ? "var(--hdud-accent-bg)" : "transparent", color: "var(--hdud-text)", textAlign: "left", cursor: "pointer" }}><div><strong>{f.flight_code}</strong><div style={muted}>{new Date(f.starts_at).toLocaleString("pt-BR")} → {new Date(f.ends_at).toLocaleString("pt-BR")}</div></div><div style={{ ...button, display: "flex", alignItems: "center", minHeight: 34 }}>{FLIGHT_STATUS_LABEL[f.status_code] || f.status_code}</div></button>)}
                  {canMutateCampaign ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--hdud-border)" }}>
                    <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}><strong>{selectedFlightId ? "Editar flight" : "Adicionar novo flight"}</strong>{selectedFlightId ? <button type="button" onClick={cancelFlightEdit} style={button}>Cancelar edição</button> : null}</div>
                    <input data-hdud-field="flight-code" readOnly={!!selectedFlightId} style={{ ...field, ...invalidStyle("flight-code") }} placeholder="Código do flight" value={flightDraft.flight_code} onChange={e => setFlightDraft({ ...flightDraft, flight_code: codeOf(e.target.value) })}/><input data-hdud-field="flight-start" type="datetime-local" style={{ ...field, ...invalidStyle("flight-start") }} value={flightDraft.starts_at} onChange={e => setFlightDraft({ ...flightDraft, starts_at: e.target.value })}/><input data-hdud-field="flight-end" type="datetime-local" style={{ ...field, ...invalidStyle("flight-end") }} value={flightDraft.ends_at} onChange={e => setFlightDraft({ ...flightDraft, ends_at: e.target.value })}/>
                    {selectedFlightId ? <label>Status<select style={{ ...field, cursor: "pointer" }} value={flightDraft.status_code || "DRAFT"} onChange={e => setFlightDraft({ ...flightDraft, status_code: e.target.value })}><option value="DRAFT">Rascunho</option><option value="ACTIVE">Ativo</option><option value="PAUSED">Pausado</option><option value="COMPLETED">Encerrado</option><option value="CANCELLED">Cancelado</option></select></label> : null}
                    <label style={{ gridColumn: selectedFlightId ? "2 / -1" : "1 / -1", fontWeight: 800 }}>Motivo da operação *<input data-hdud-field="flight-reason" style={{ ...field, marginTop: 5, ...invalidStyle("flight-reason") }} value={flightReason} onChange={e => setFlightReason(e.target.value)} placeholder="Informe a justificativa desta operação"/></label>
                    <button disabled={saving} onClick={selectedFlightId ? saveFlight : createFlight} style={{ ...button, gridColumn: "1 / -1" }}>{selectedFlightId ? "Salvar alterações do flight" : "Adicionar flight"}</button>
                    <div style={{ ...muted, gridColumn: "1 / -1" }}>Alterar os campos não salva automaticamente. A persistência ocorre somente ao usar o botão acima.</div>
                  </div> : null}
                </div>
                </> : null}

                {campaignStep === 3 ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div style={{ ...card, padding: 18 }}><h3 style={{ marginTop: 0 }}>Termos comerciais</h3><div style={{ display: "grid", gap: 10 }}><label>Moeda<input readOnly={!canMutateCampaign} style={field} maxLength={3} value={commercialDraft.currency_code || "BRL"} onChange={e => setCommercialDraft({ ...commercialDraft, currency_code: e.target.value.toUpperCase() })}/></label><label>Modelo<input readOnly style={field} value="FIXED"/></label><label>Valor contratado<input readOnly={!canMutateCampaign} type="number" step="0.01" style={field} value={commercialDraft.contracted_amount ?? ""} onChange={e => setCommercialDraft({ ...commercialDraft, contracted_amount: e.target.value })}/></label><label>Notas<textarea readOnly={!canMutateCampaign} style={{ ...field, minHeight: 72 }} value={commercialDraft.notes || ""} onChange={e => setCommercialDraft({ ...commercialDraft, notes: e.target.value })}/></label>{canMutateCampaign ? <><label style={{ fontWeight: 800 }}>Motivo da operação *<input style={{ ...field, marginTop: 5 }} value={commercialReason} onChange={e => setCommercialReason(e.target.value)} placeholder="Informe a justificativa desta operação"/></label><button disabled={saving} onClick={setCommercialTerms} style={button}>Salvar termos</button><div style={muted}>Os valores só são persistidos ao clicar em Salvar termos.</div></> : null}</div></div>
                  <div style={{ ...card, padding: 18 }}><h3 style={{ marginTop: 0 }}>Budget</h3><div style={{ display: "grid", gap: 10 }}><label>Moeda<input readOnly={!canMutateCampaign} style={field} maxLength={3} value={budgetDraft.currency_code || commercialDraft.currency_code || "BRL"} onChange={e => setBudgetDraft({ ...budgetDraft, currency_code: e.target.value.toUpperCase() })}/></label><label>Orçamento total<input readOnly={!canMutateCampaign} type="number" step="0.01" style={field} value={budgetDraft.total_budget ?? ""} onChange={e => setBudgetDraft({ ...budgetDraft, total_budget: e.target.value })}/></label><label>Orçamento diário<input readOnly={!canMutateCampaign} type="number" step="0.01" style={field} value={budgetDraft.daily_budget ?? ""} onChange={e => setBudgetDraft({ ...budgetDraft, daily_budget: e.target.value })}/></label><label>Status<select disabled={!canMutateCampaign} style={{ ...field, cursor: "pointer" }} value={budgetDraft.status_code || "ACTIVE"} onChange={e => setBudgetDraft({ ...budgetDraft, status_code: e.target.value })}><option value="ACTIVE">Ativo</option><option value="PAUSED">Pausado</option><option value="CLOSED">Encerrado</option></select></label>{canMutateCampaign ? <><label style={{ fontWeight: 800 }}>Motivo da operação *<input style={{ ...field, marginTop: 5 }} value={budgetReason} onChange={e => setBudgetReason(e.target.value)} placeholder="Informe a justificativa desta operação"/></label><button disabled={saving} onClick={setBudget} style={button}>Salvar budget</button><div style={muted}>Os valores e o status só são persistidos ao clicar em Salvar budget.</div></> : null}<div style={muted}>{detail.budget ? `${money(detail.budget.total_budget, detail.budget.currency_code)} total` : "Budget ainda não definido"}</div></div></div>
                </div> : null}

                {campaignStep === 4 ? <div style={{ ...card, padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "start", marginBottom: 18 }}>
                    <div><div style={{ ...muted, fontWeight: 900 }}>REVISÃO DA CAMPANHA</div><h3 style={{ margin: "4px 0" }}>{detail.campaign_name}</h3><div style={muted}>{detail.advertiser_name} · {CAMPAIGN_STATUS_LABEL[detail.status_code] || detail.status_code}</div></div>
                    <strong>{detail.status_code === "CANCELLED" ? "Campanha cancelada — somente leitura" : detail.readiness?.ready ? "Pronta para aprovação" : "Ainda há pendências"}</strong>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 18 }}>
                    <div style={{ padding: 12, border: "1px solid var(--hdud-border)", borderRadius: 14 }}><div style={muted}>CREATIVES</div><strong>{detail.creatives?.length || 0}</strong></div>
                    <div style={{ padding: 12, border: "1px solid var(--hdud-border)", borderRadius: 14 }}><div style={muted}>PLACEMENTS</div><strong>{(detail.placements || []).filter((p: Row) => p.association_status === "ACTIVE").length}</strong></div>
                    <div style={{ padding: 12, border: "1px solid var(--hdud-border)", borderRadius: 14 }}><div style={muted}>FLIGHTS</div><strong>{detail.flights?.length || 0}</strong></div>
                    <div style={{ padding: 12, border: "1px solid var(--hdud-border)", borderRadius: 14 }}><div style={muted}>BUDGET</div><strong>{detail.budget ? money(detail.budget.total_budget, detail.budget.currency_code) : "Não definido"}</strong></div>
                  </div>
                  {!detail.readiness?.ready && Array.isArray(detail.readiness?.missing) ? <div style={{ padding: 12, border: "1px solid var(--hdud-border)", borderRadius: 14, marginBottom: 16 }}><strong>Pendências</strong><div style={{ ...muted, marginTop: 5 }}>{readinessText(detail.readiness.missing)}</div></div> : null}
                  {canWrite && detail.status_code === "DRAFT" ? <><label style={{ fontWeight: 800 }}>Motivo para enviar à aprovação *<input style={{ ...field, marginTop: 5 }} value={campaignReason} onChange={e => setCampaignReason(e.target.value)} placeholder="Informe a justificativa desta operação"/></label><button disabled={saving || !detail.readiness?.ready} onClick={() => lifecycle("submit")} style={{ ...primary, marginTop: 10 }}>Enviar para aprovação</button></> : null}
                  <div style={{ marginTop: 22, paddingTop: 16, borderTop: "1px solid var(--hdud-border)" }}><h3 style={{ marginTop: 0 }}>Histórico de aprovação</h3>{(detail.approval_history || []).length === 0 ? <div style={{ opacity: .6 }}>Nenhuma decisão registrada.</div> : (detail.approval_history || []).map((a: Row) => <div key={a.approval_id} style={{ padding: "9px 0", borderTop: "1px solid var(--hdud-border)" }}><strong>{APPROVAL_STATUS_LABEL[a.approval_status] || a.approval_status}</strong><div style={muted}>{a.reason || "Sem motivo"} · {new Date(a.created_at).toLocaleString("pt-BR")}</div></div>)}</div></div> : null}

                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <button type="button" disabled={campaignStep === 0} onClick={() => setCampaignStep(v => Math.max(0, v - 1))} style={{ ...button, visibility: campaignStep === 0 ? "hidden" : "visible" }}>← Voltar</button>
                  <div style={muted}>Etapa {campaignStep + 1} de 5</div>
                  <button type="button" disabled={campaignStep === 4} onClick={() => setCampaignStep(v => Math.min(4, v + 1))} style={{ ...primary, visibility: campaignStep === 4 ? "hidden" : "visible" }}>Continuar →</button>
                </div>
              </> : null}
            </div> : <div style={{ ...card, padding: 24, opacity: .65 }}>Selecione uma campanha Ads.</div>}
          </div>
        )}
      </>
    )}
  </div>;
}