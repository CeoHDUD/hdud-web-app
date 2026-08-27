import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";

type Operator = Record<string, any>;
type Role = Record<string, any>;
type ViewMode = "home" | "create" | "list";

const ACCESS_AREAS = [
  { key: "plans", label: "Planos", role: "COMMERCIAL_ADMIN", description: "Catálogo comercial e configurações dos planos." },
  { key: "campaigns", label: "Campanhas", role: "CAMPAIGN_ADMIN", description: "Criação e administração de campanhas institucionais." },
  { key: "ai", label: "Governança & IA", role: "AI_ADMIN", description: "Ledger e governança operacional de IA." },
  { key: "metrics", label: "Métricas & Observabilidade", role: "METRICS_VIEWER", description: "Visão transversal dos indicadores da plataforma." },
  { key: "ads", label: "Ads", role: "ADS_ADMIN", description: "Operação administrativa do HDUD Ads." },
  { key: "operators", label: "Operadores", role: "OPERATOR_ADMIN", description: "Cadastro de colaboradores e gestão de acessos." },
] as const;

const FUNCTIONAL_ROLE_CODES = new Set<string>(ACCESS_AREAS.map((a) => a.role));

export default function AdminOperatorsPage() {
  const { token, profile } = useAuth();
  const permissions = useMemo(() => new Set<string>((profile?.permissions || []).map((v: any) => String(v))), [profile]);
  const canCreate = permissions.has("USER_CREATE");
  const canReadAccess = permissions.has("RBAC_READ");
  const canWriteAccess = permissions.has("RBAC_WRITE");

  const [viewMode, setViewMode] = useState<ViewMode>("home");
  const [operators, setOperators] = useState<Operator[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeRoles, setActiveRoles] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [emailLocal, setEmailLocal] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [newRoles, setNewRoles] = useState<Set<string>>(new Set());
  const [templateUserId, setTemplateUserId] = useState("");

  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);
  const selected = operators.find((u) => Number(u.user_id) === selectedId) || null;
  const availableRoleCodes = useMemo(() => new Set(roles.filter((r) => r.is_active).map((r) => String(r.role_code))), [roles]);

  async function loadOperators(preferredId?: number | null) {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users?limit=100&offset=0", { headers: authHeaders, cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Falha ao consultar operadores.");
      const rows = Array.isArray(json?.users) ? json.users : [];
      setOperators(rows);
      const wanted = preferredId ?? selectedId;
      const next = wanted && rows.some((u: any) => Number(u.user_id) === wanted) ? wanted : (Number(rows[0]?.user_id) || null);
      setSelectedId(next);
    } catch (e: any) {
      setMessage(e?.message || "Falha ao consultar operadores.");
    } finally {
      setLoading(false);
    }
  }

  async function loadRoles() {
    if (!token || !canReadAccess) return;
    try {
      const res = await fetch("/api/admin/roles", { headers: authHeaders, cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Falha ao consultar roles.");
      setRoles(Array.isArray(json?.roles) ? json.roles : []);
    } catch (e: any) {
      setMessage(e?.message || "Falha ao consultar roles.");
    }
  }

  async function fetchAccess(userId: number) {
    const res = await fetch(`/api/admin/users/${userId}/access`, { headers: authHeaders, cache: "no-store" });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error || "Falha ao consultar acessos.");
    return new Set<string>((json?.roles || []).map((r: any) => String(r.role_code)));
  }

  async function loadAccess(userId: number | null) {
    if (!token || !canReadAccess || !userId) { setActiveRoles(new Set()); return; }
    try {
      setActiveRoles(await fetchAccess(userId));
    } catch (e: any) {
      setMessage(e?.message || "Falha ao consultar acessos.");
    }
  }

  useEffect(() => { void loadOperators(); void loadRoles(); }, [token]);
  useEffect(() => { if (viewMode === "list") void loadAccess(selectedId); }, [selectedId, token, canReadAccess, viewMode]);

  function resetCreateForm() {
    setFullName(""); setEmailLocal(""); setDepartmentName(""); setPassword(""); setReason("");
    setNewRoles(new Set()); setTemplateUserId("");
  }

  function openCreate() { resetCreateForm(); setMessage(null); setViewMode("create"); }
  function openList() { setMessage(null); setViewMode("list"); void loadOperators(); }
  function cancelCreate() { resetCreateForm(); setMessage(null); setViewMode("home"); }

  function toggleNewRole(roleCode: string) {
    setNewRoles((current) => {
      const next = new Set(current);
      if (next.has(roleCode)) next.delete(roleCode); else next.add(roleCode);
      return next;
    });
  }

  async function applyTemplate(value: string) {
    setTemplateUserId(value);
    if (!value) {
      setNewRoles(new Set());
      setDepartmentName("");
      return;
    }
    const userId = Number(value);
    if (!userId || !canReadAccess) return;
    setSaving(true); setMessage(null);
    try {
      const sourceRoles = await fetchAccess(userId);
      const copied = new Set<string>();
      sourceRoles.forEach((roleCode) => {
        if (FUNCTIONAL_ROLE_CODES.has(roleCode) && availableRoleCodes.has(roleCode)) copied.add(roleCode);
      });
      setNewRoles(copied);
      const source = operators.find((u) => Number(u.user_id) === userId);
      setDepartmentName(String(source?.department_name || "").trim());
      setMessage(copied.size
        ? `Acessos funcionais de ${source?.full_name || source?.email || "operador modelo"} carregados. Revise antes de criar.`
        : "O operador escolhido não possui roles funcionais clonáveis. SUPER_ADMIN e roles fora da matriz nunca são copiadas.");
    } catch (e: any) {
      setMessage(e?.message || "Falha ao carregar operador modelo.");
    } finally { setSaving(false); }
  }

  async function grantRole(userId: number, roleCode: string, auditReason: string) {
    const res = await fetch(`/api/admin/users/${userId}/roles`, {
      method: "POST", headers: { ...authHeaders, "content-type": "application/json" },
      body: JSON.stringify({ role_code: roleCode, reason: auditReason }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error || `Falha ao conceder ${roleCode}.`);
  }

  async function revokeRole(userId: number, roleCode: string, auditReason: string) {
    const res = await fetch(`/api/admin/users/${userId}/roles/${encodeURIComponent(roleCode)}`, {
      method: "DELETE", headers: { ...authHeaders, "content-type": "application/json" },
      body: JSON.stringify({ reason: auditReason }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error || `Falha ao revogar ${roleCode}.`);
  }

  async function createOperator() {
    if (!token || !canCreate || saving) return;
    const local = emailLocal.trim().toLowerCase().replace(/@.*$/, "");
    if (!fullName.trim() || !local || !departmentName.trim() || password.length < 10 || !reason.trim()) {
      setMessage("Informe nome, e-mail corporativo, Área / Setor, senha temporária com pelo menos 10 caracteres e motivo de auditoria.");
      return;
    }
    setSaving(true); setMessage(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST", headers: { ...authHeaders, "content-type": "application/json" },
        body: JSON.stringify({
          email: `${local}@hdud.ai`, full_name: fullName.trim(), department_name: departmentName.trim(),
          password, reason: reason.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Falha ao criar operador.");
      const userId = Number(json?.user?.user_id);
      if (canWriteAccess && userId) {
        for (const roleCode of [...newRoles]) await grantRole(userId, roleCode, reason.trim());
      }
      resetCreateForm();
      await loadOperators(userId);
      setViewMode("list");
      await loadAccess(userId);
      setMessage("Operador criado e acessos aplicados com sucesso.");
    } catch (e: any) {
      setMessage(e?.message || "Falha ao criar operador.");
    } finally { setSaving(false); }
  }

  async function toggleExistingRole(roleCode: string) {
    if (!selectedId || !canWriteAccess || saving) return;
    const auditReason = window.prompt(activeRoles.has(roleCode) ? "Motivo da revogação:" : "Motivo da concessão:");
    if (!auditReason?.trim()) return;
    setSaving(true); setMessage(null);
    try {
      if (activeRoles.has(roleCode)) await revokeRole(selectedId, roleCode, auditReason.trim());
      else await grantRole(selectedId, roleCode, auditReason.trim());
      await loadAccess(selectedId);
      setMessage("Acesso atualizado com sucesso.");
    } catch (e: any) {
      setMessage(e?.message || "Falha ao atualizar acesso.");
    } finally { setSaving(false); }
  }

  const card: React.CSSProperties = { border: "1px solid var(--hdud-border)", borderRadius: 20, background: "var(--hdud-surface)", boxShadow: "0 16px 40px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent)" };
  const field: React.CSSProperties = { width: "100%", minHeight: 40, borderRadius: 12, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", color: "var(--hdud-text)", padding: "8px 10px", boxSizing: "border-box" };
  const primaryButton: React.CSSProperties = { minHeight: 40, padding: "0 16px", borderRadius: 13, border: 0, background: "var(--hdud-text)", color: "var(--hdud-bg)", fontWeight: 900, cursor: "pointer" };
  const secondaryButton: React.CSSProperties = { ...primaryButton, background: "var(--hdud-surface)", color: "var(--hdud-text)", border: "1px solid var(--hdud-border)" };

  function accessCard(area: typeof ACCESS_AREAS[number], checked: boolean, onClick?: () => void, inheritedBySuperAdmin = false) {
    const roleExists = availableRoleCodes.has(area.role);
    const enabled = roleExists && Boolean(onClick) && !inheritedBySuperAdmin;
    return <button key={area.key} type="button" onClick={enabled ? onClick : undefined} disabled={!enabled} style={{ minHeight: 96, textAlign: "left", padding: 14, borderRadius: 16, border: checked ? "1px solid var(--hdud-accent-border)" : "1px solid var(--hdud-border)", background: checked ? "var(--hdud-accent-bg)" : "var(--hdud-surface-2)", color: "var(--hdud-text)", opacity: checked ? 1 : .43, cursor: enabled ? "pointer" : "default" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}><strong>{area.label}</strong><span style={{ fontWeight: 950 }}>{checked ? (inheritedBySuperAdmin ? "ACESSO TOTAL" : "ATIVO") : "SEM ACESSO"}</span></div>
      <div style={{ fontSize: 11, opacity: .72, marginTop: 6, lineHeight: 1.4 }}>{area.description}</div>
      {inheritedBySuperAdmin ? <div style={{ fontSize: 10, marginTop: 7, fontWeight: 900 }}>Concedido pela role SUPER_ADMIN.</div> : null}
      {!roleExists ? <div style={{ fontSize: 10, marginTop: 7, fontWeight: 900 }}>Role ainda não materializada no SQL.</div> : null}
    </button>;
  }

  return <div style={{ maxWidth: 1380, margin: "0 auto" }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "end", marginBottom: 18 }}>
      <div><div style={{ fontSize: 12, opacity: .58, fontWeight: 900, textTransform: "uppercase", letterSpacing: ".08em" }}>Administração</div><h1 style={{ margin: "5px 0 4px", fontSize: 28 }}>Operadores</h1><div style={{ opacity: .66 }}>Colaboradores internos @hdud.ai, setor e áreas de acesso.</div></div>
      <div style={{ display: "flex", gap: 10 }}>
        {viewMode === "create" ? <button onClick={cancelCreate} style={primaryButton}>Cancelar</button> : <>
          {canCreate ? <button onClick={openCreate} style={primaryButton}>+ Novo operador</button> : null}
          <button onClick={openList} style={viewMode === "list" ? primaryButton : secondaryButton}>Listar Operadores</button>
        </>}
      </div>
    </div>

    {message ? <div role="status" style={{ ...card, padding: 12, marginBottom: 14, fontWeight: 800 }}>{message}</div> : null}

    {viewMode === "home" ? <div style={{ ...card, padding: 28, opacity: .72 }}>Escolha <strong>+ Novo operador</strong> para cadastrar um colaborador ou <strong>Listar Operadores</strong> para consultar e administrar acessos.</div> : null}

    {viewMode === "create" ? <div style={{ ...card, padding: 18 }}>
      <h2 style={{ margin: "0 0 14px" }}>Novo colaborador</h2>
      <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr .8fr 1fr", gap: 12 }} autoComplete="off">
        <label>Nome completo<input style={field} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="off" name="hdud_operator_full_name" /></label>
        <label>E-mail corporativo<div style={{ display: "flex", alignItems: "center" }}><input style={{ ...field, borderRadius: "12px 0 0 12px" }} value={emailLocal} onChange={(e) => setEmailLocal(e.target.value.replace(/\s/g, ""))} autoComplete="off" name="hdud_operator_email_local" data-form-type="other" /><span style={{ minHeight: 40, display: "grid", placeItems: "center", padding: "0 10px", border: "1px solid var(--hdud-border)", borderLeft: 0, borderRadius: "0 12px 12px 0", background: "var(--hdud-surface-2)", fontWeight: 900 }}>@hdud.ai</span></div></label>
        <label>Área / Setor<input style={field} value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} autoComplete="off" name="hdud_operator_department" /></label>
        <label>Senha temporária<input style={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="mínimo 10 caracteres" autoComplete="new-password" name="hdud_operator_temporary_password" data-form-type="other" /></label>
      </div>

      <label style={{ display: "block", marginTop: 14 }}>Usar operador como modelo
        <select style={field} value={templateUserId} onChange={(e) => void applyTemplate(e.target.value)} disabled={!canReadAccess || saving}>
          <option value="">Não usar modelo — definir acessos manualmente</option>
          {operators.filter((u) => Boolean(u.is_active)).map((u) => <option key={u.user_id} value={u.user_id}>{u.full_name || u.email}{u.department_name ? ` — ${u.department_name}` : ""} — {u.email}</option>)}
        </select>
      </label>
      <div style={{ fontSize: 11, opacity: .62, marginTop: 5 }}>O modelo copia somente as seis roles funcionais abaixo. SUPER_ADMIN, senha, identidade, sessões e histórico nunca são copiados.</div>

      <div style={{ marginTop: 16, fontWeight: 900 }}>Áreas de acesso</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 10, marginTop: 9 }}>{ACCESS_AREAS.map((area) => accessCard(area, newRoles.has(area.role), canWriteAccess ? () => toggleNewRole(area.role) : undefined))}</div>
      <label style={{ display: "block", marginTop: 14 }}>Motivo para Audit<input style={field} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: admissão de colaborador — Marketing" /></label>
      <button disabled={saving} onClick={createOperator} style={{ ...primaryButton, marginTop: 12, cursor: saving ? "wait" : "pointer", opacity: saving ? .65 : 1 }}>{saving ? "Criando…" : "Criar operador"}</button>
    </div> : null}

    {viewMode === "list" ? <div style={{ display: "grid", gridTemplateColumns: "340px minmax(0,1fr)", gap: 16, alignItems: "start" }}>
      <div style={{ ...card, padding: 10 }}>
        {loading ? <div style={{ padding: 12 }}>Carregando…</div> : operators.length ? operators.map((u) => <button key={u.user_id} onClick={() => setSelectedId(Number(u.user_id))} style={{ width: "100%", border: Number(u.user_id) === selectedId ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: Number(u.user_id) === selectedId ? "var(--hdud-accent-bg)" : "transparent", borderRadius: 14, padding: "11px 12px", textAlign: "left", color: "var(--hdud-text)", cursor: "pointer", marginBottom: 4, opacity: u.is_active ? 1 : .55 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><strong>{u.full_name || u.email}</strong><span style={{ fontSize: 10, fontWeight: 900 }}>{u.is_active ? "ATIVO" : "INATIVO"}</span></div>
          <div style={{ fontSize: 11, opacity: .72, marginTop: 4 }}><strong>{u.department_name || "Setor não informado"}</strong></div>
          <div style={{ fontSize: 11, opacity: .58, marginTop: 2 }}>{u.email}</div>
        </button>) : <div style={{ padding: 12, opacity: .65 }}>Nenhum operador @hdud.ai cadastrado.</div>}
      </div>
      <div style={{ ...card, padding: 18 }}>
        {selected ? <><div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}><div><h2 style={{ margin: 0 }}>{selected.full_name || "Operador"}</h2><div style={{ opacity: .62, marginTop: 5 }}>{selected.email} · {selected.department_name || "Setor não informado"} · user_id {selected.user_id}</div></div><div style={{ fontSize: 11, fontWeight: 900, opacity: .62 }}>{selected.is_active ? "ATIVO" : "INATIVO"}</div></div>
          <div style={{ marginTop: 18, fontWeight: 900 }}>Acessos administrativos</div>
          <div style={{ marginTop: 5, fontSize: 12, opacity: .62 }}>{activeRoles.has("SUPER_ADMIN") ? "SUPER_ADMIN possui autoridade total sobre as superfícies administrativas; os acessos abaixo são efetivos e não são editáveis individualmente." : "Áreas apagadas não fazem parte da autoridade efetiva deste operador."}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 10 }}>{ACCESS_AREAS.map((area) => {
            const isSuperAdmin = activeRoles.has("SUPER_ADMIN");
            return accessCard(area, isSuperAdmin || activeRoles.has(area.role), canWriteAccess && selected.is_active ? () => void toggleExistingRole(area.role) : undefined, isSuperAdmin);
          })}</div>
        </> : <div style={{ opacity: .65 }}>Selecione um operador para consultar seus acessos.</div>}
      </div>
    </div> : null}
  </div>;
}
