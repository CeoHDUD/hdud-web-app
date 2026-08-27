import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";

type Row = Record<string, any>;

function usd(value: any) {
  const n = Number(value || 0);
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD", minimumFractionDigits: n > 0 && n < 0.01 ? 4 : 2, maximumFractionDigits: 6 }).format(n);
}
function integer(value: any) { return Number(value || 0).toLocaleString("pt-BR"); }
function date(value: any) { const d = new Date(value); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-BR"); }

export default function AdminAIGovernancePage() {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState<Row | null>(null);
  const [rates, setRates] = useState<Row[]>([]);
  const [ledger, setLedger] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function api(path: string) {
    if (!token) throw new Error("Sessão administrativa indisponível.");
    const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error || "Falha ao consultar Governança & Custos de IA.");
    return json;
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true); setError(null);
      try {
        const [a, r, l] = await Promise.all([
          api("/api/admin/ai-ledger/analytics"),
          api("/api/admin/ai-ledger/rate-card"),
          api("/api/admin/ai-ledger?page_size=20"),
        ]);
        if (!alive) return;
        setAnalytics(a); setRates(Array.isArray(r?.items) ? r.items : []); setLedger(Array.isArray(l?.items) ? l.items : []);
      } catch (e: any) { if (alive) setError(e?.message || "Falha ao carregar dados."); }
      finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [token]);

  const s = analytics?.summary || {};
  const integrity = analytics?.integrity || {};
  const maxDaily = useMemo(() => Math.max(0, ...(analytics?.timeline || []).map((x: Row) => Number(x.cost_usd || 0))), [analytics]);
  const card = { border: "1px solid var(--hdud-border)", borderRadius: 20, background: "var(--hdud-surface)", padding: 18 } as const;
  const th = { textAlign: "left" as const, fontSize: 11, opacity: .62, padding: "8px 10px", borderBottom: "1px solid var(--hdud-border)" };
  const td = { padding: "9px 10px", fontSize: 12, borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 60%, transparent)" };

  if (loading) return <div style={{ padding: 12 }}>Carregando Governança & Custos de IA…</div>;
  if (error) return <div style={{ ...card, color: "#b91c1c" }}>{error}</div>;

  return <div style={{ maxWidth: 1500, margin: "0 auto" }}>
    <div style={{ marginBottom: 18 }}><div style={{ fontSize: 12, fontWeight: 900, opacity: .58, letterSpacing: ".08em" }}>ADMINISTRAÇÃO · IA</div><h1 style={{ margin: "5px 0 4px", fontSize: 28 }}>Governança & Custos de IA</h1><div style={{ opacity: .65, fontSize: 13 }}>Consumo externo registrado no AI Ledger. Valores históricos não são recalculados.</div></div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(150px,1fr))", gap: 10, marginBottom: 14 }}>
      {[["CUSTO REGISTRADO", usd(s.cost_usd)], ["CHAMADAS REGISTRADAS", integer(s.calls)], ["TOKENS", integer(s.total_tokens)], ["ÁUDIO", `${integer(s.audio_seconds)} s`], ["CUSTO MÉDIO", usd(s.average_cost_usd_per_call)]].map(([k,v]) => <div key={k} style={card}><div style={{ fontSize: 10, fontWeight: 900, opacity: .58 }}>{k}</div><div style={{ marginTop: 7, fontSize: 21, fontWeight: 950 }}>{v}</div></div>)}
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "1.25fr 1fr", gap: 14, marginBottom: 14 }}>
      <section style={card}><h2 style={{ margin: "0 0 14px", fontSize: 16 }}>Evolução do custo</h2><div style={{ display: "grid", gap: 9 }}>{(analytics?.timeline || []).map((x: Row) => <div key={x.date} style={{ display: "grid", gridTemplateColumns: "86px minmax(100px,1fr) 92px", gap: 10, alignItems: "center", fontSize: 12 }}><span>{date(x.date)}</span><div style={{ height: 9, borderRadius: 99, background: "var(--hdud-surface-2)", overflow: "hidden" }}><div style={{ height: "100%", width: `${maxDaily ? Math.max(2, Number(x.cost_usd || 0) / maxDaily * 100) : 0}%`, background: "var(--hdud-accent)" }} /></div><strong style={{ textAlign: "right" }}>{usd(x.cost_usd)}</strong></div>)}</div></section>
      <section style={card}><h2 style={{ margin: "0 0 12px", fontSize: 16 }}>Integridade</h2>{[["Eventos sem custo", integrity.events_without_cost], ["Sem rate compatível", integrity.events_without_compatible_rate], ["Sem usuário", integrity.events_without_user], ["Sem Autor", integrity.events_without_author], ["Sem entidade", integrity.events_without_entity], ["Sem request key", integrity.events_without_request_key], ["Sem metadata", integrity.events_without_metadata]].map(([k,v]) => <div key={String(k)} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--hdud-border)", fontSize: 12 }}><span>{k}</span><strong>{integer(v)}</strong></div>)}</section>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
      <section style={card}><h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Custo por operação</h2>{(analytics?.by_operation || []).map((x: Row) => <div key={x.operation_code} style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 14, padding: "8px 0", borderBottom: "1px solid var(--hdud-border)", fontSize: 12 }}><strong>{x.operation_code}</strong><span>{integer(x.calls)}×</span><strong>{usd(x.cost_usd)}</strong></div>)}</section>
      <section style={card}><h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Provider / modelo</h2>{(analytics?.by_provider_model || []).map((x: Row) => <div key={`${x.provider}-${x.model}`} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 14, padding: "8px 0", borderBottom: "1px solid var(--hdud-border)", fontSize: 12 }}><span><strong>{x.provider}</strong> · {x.model}<br/><small style={{ opacity: .62 }}>{integer(x.calls)} chamadas · {integer(x.total_tokens)} tokens</small></span><strong>{usd(x.cost_usd)}</strong></div>)}</section>
    </div>

    <section style={{ ...card, marginBottom: 14, overflowX: "auto" }}><h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Rate Card <span style={{ fontSize: 10, opacity: .55 }}>READ ONLY</span></h2><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Provider","Modelo","Input / 1M","Cached / 1M","Output / 1M","Áudio / min","Vigência"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{rates.map(x=><tr key={x.model_rate_id}><td style={td}>{x.provider}</td><td style={td}><strong>{x.model}</strong></td><td style={td}>{x.input_usd_per_1m_tokens == null ? "—" : usd(x.input_usd_per_1m_tokens)}</td><td style={td}>{x.cached_input_usd_per_1m_tokens == null ? "—" : usd(x.cached_input_usd_per_1m_tokens)}</td><td style={td}>{x.output_usd_per_1m_tokens == null ? "—" : usd(x.output_usd_per_1m_tokens)}</td><td style={td}>{x.audio_usd_per_minute == null ? "—" : usd(x.audio_usd_per_minute)}</td><td style={td}>{date(x.active_from)}</td></tr>)}</tbody></table></section>

    <section style={{ ...card, overflowX: "auto" }}><h2 style={{ margin: "0 0 10px", fontSize: 16 }}>AI Ledger · eventos recentes</h2><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Data","Operação","Provider / modelo","Tokens","Áudio","Custo","Status"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{ledger.map(x=><tr key={x.ai_usage_id}><td style={td}>{date(x.occurred_at)}</td><td style={td}>{x.operation_code}</td><td style={td}>{x.provider} · {x.model}</td><td style={td}>{integer(x.total_tokens)}</td><td style={td}>{integer(x.audio_seconds)} s</td><td style={td}><strong>{usd(x.cost_usd)}</strong></td><td style={td}>{x.status}</td></tr>)}</tbody></table></section>
  </div>;
}
