import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

type Row = Record<string, any>;
type WindowDays = 7 | 30 | 90;

const integer = (v: any) => Number(v || 0).toLocaleString("pt-BR");
const usd = (v: any) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD", maximumFractionDigits: 6 }).format(Number(v || 0));
const money = (v: any, currency: string) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: currency || "BRL" }).format(Number(v || 0));
const percent = (v: any) => `${Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export default function AdminMetricsPage() {
  const { token } = useAuth();
  const [days, setDays] = useState<WindowDays>(30);
  const [data, setData] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        if (!token) throw new Error("Sessão administrativa indisponível.");
        const res = await fetch(`/api/admin/metrics/overview?days=${days}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error || "Falha ao consultar Métricas & Observabilidade.");
        if (alive) setData(json);
      } catch (e: any) {
        if (alive) setError(e?.message || "Falha ao carregar métricas.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [token, days]);

  const card = {
    border: "1px solid var(--hdud-border)",
    borderRadius: 20,
    background: "var(--hdud-surface)",
    padding: 18,
  } as const;

  const row = {
    display: "flex",
    justifyContent: "space-between",
    gap: 14,
    padding: "9px 0",
    borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 65%, transparent)",
    fontSize: 12,
  } as const;

  const perf = data?.ads?.performance;
  const perfSummary = perf?.summary || {};

  return <div style={{ maxWidth: 1500, margin: "0 auto" }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 18, alignItems: "end", marginBottom: 18, flexWrap: "wrap" }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 900, opacity: .58, letterSpacing: ".08em" }}>ADMINISTRAÇÃO · PLATAFORMA</div>
        <h1 style={{ margin: "5px 0 4px", fontSize: 28 }}>Métricas & Observabilidade</h1>
        <div style={{ opacity: .65, fontSize: 13 }}>Indicadores agregados derivados das fontes operacionais homologadas. Somente leitura.</div>
      </div>
      <div style={{ display: "flex", gap: 6, padding: 4, border: "1px solid var(--hdud-border)", borderRadius: 14, background: "var(--hdud-surface)" }}>
        {([7, 30, 90] as WindowDays[]).map(v => (
          <button
            key={v}
            onClick={() => setDays(v)}
            style={{
              border: days === v ? "1px solid var(--hdud-accent-border)" : "1px solid transparent",
              borderRadius: 10,
              background: days === v ? "var(--hdud-accent-bg)" : "transparent",
              color: "var(--hdud-text)",
              padding: "7px 12px",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            {v} dias
          </button>
        ))}
      </div>
    </div>

    {loading ? <div style={card}>Carregando métricas…</div> : error ? <div style={{ ...card, color: "#b91c1c" }}>{error}</div> : data ? <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(160px,1fr))", gap: 10, marginBottom: 14 }}>
        {[
          ["ASSINATURAS ATIVAS", integer(data.subscriptions?.active_users)],
          ["CHAMADAS IA", integer(data.ai?.calls)],
          ["TOKENS IA", integer(data.ai?.total_tokens)],
          ["CUSTO IA REGISTRADO", usd(data.ai?.cost_usd)],
        ].map(([k, v]) => (
          <section key={k} style={card}>
            <div style={{ fontSize: 10, fontWeight: 900, opacity: .58 }}>{k}</div>
            <div style={{ marginTop: 7, fontSize: 22, fontWeight: 950 }}>{v}</div>
            {k !== "ASSINATURAS ATIVAS"
              ? <div style={{ marginTop: 5, fontSize: 10, opacity: .55 }}>últimos {days} dias</div>
              : <div style={{ marginTop: 5, fontSize: 10, opacity: .55 }}>fotografia atual</div>}
          </section>
        ))}
      </div>

      <section style={{ ...card, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start", flexWrap: "wrap", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Performance HDUD Ads</h2>
            <div style={{ marginTop: 4, fontSize: 11, opacity: .58 }}>
              Fonte real: Delivery Ledger + impressões qualificadas + cliques. Coorte ancorada em delivered_at · últimos {days} dias.
            </div>
          </div>
          <div style={{ fontSize: 10, fontWeight: 900, opacity: .55, letterSpacing: ".06em" }}>SEM SPEND · SEM BILLING</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(6,minmax(130px,1fr))", gap: 10 }}>
          {[
            ["DELIVERIES", integer(perfSummary.deliveries)],
            ["IMPRESSÕES", integer(perfSummary.impressions)],
            ["CLIQUES", integer(perfSummary.clicks)],
            ["VIEW RATE", percent(perfSummary.qualified_impression_rate_pct)],
            ["CLICK / DELIVERY", percent(perfSummary.click_rate_per_delivery_pct)],
            ["CTR QUALIFICADO", percent(perfSummary.qualified_ctr_pct)],
          ].map(([label, value]) => (
            <div key={label} style={{ border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)", borderRadius: 16, padding: 13, background: "var(--hdud-tone-page-bg)" }}>
              <div style={{ fontSize: 9, fontWeight: 950, opacity: .55, letterSpacing: ".05em" }}>{label}</div>
              <div style={{ marginTop: 6, fontSize: 20, fontWeight: 950 }}>{value}</div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 11, fontSize: 10, lineHeight: 1.45, opacity: .58 }}>
          CTR qualificado = cliques de deliveries que também possuem impressão qualificada ÷ impressões qualificadas. Cliques ocorridos antes de 1000 ms continuam preservados em “Cliques” e em “Click / Delivery”.
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
        <section style={card}>
          <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Ads por campanha <small style={{ opacity: .5, fontSize: 10 }}>{days} DIAS</small></h2>
          {(perf?.by_campaign || []).length ? (perf.by_campaign || []).map((x: Row) => (
            <div key={x.campaign_id} style={row}>
              <span>
                <strong>{x.campaign_name}</strong><br/>
                <small style={{ opacity: .55 }}>{x.campaign_code}</small>
              </span>
              <span style={{ textAlign: "right" }}>
                <strong>{integer(x.deliveries)} / {integer(x.impressions)} / {integer(x.clicks)}</strong><br/>
                <small style={{ opacity: .55 }}>delivery · impressão · clique · CTR {percent(x.qualified_ctr_pct)}</small>
              </span>
            </div>
          )) : <div style={{ fontSize: 12, opacity: .58 }}>Sem deliveries Ads na janela selecionada.</div>}
        </section>

        <section style={card}>
          <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Ads por placement <small style={{ opacity: .5, fontSize: 10 }}>{days} DIAS</small></h2>
          {(perf?.by_placement || []).length ? (perf.by_placement || []).map((x: Row) => (
            <div key={x.placement_id} style={row}>
              <span>
                <strong>{x.placement_name}</strong><br/>
                <small style={{ opacity: .55 }}>{x.surface_code} · {x.placement_code}</small>
              </span>
              <span style={{ textAlign: "right" }}>
                <strong>{integer(x.deliveries)} / {integer(x.impressions)} / {integer(x.clicks)}</strong><br/>
                <small style={{ opacity: .55 }}>delivery · impressão · clique · CTR {percent(x.qualified_ctr_pct)}</small>
              </span>
            </div>
          )) : <div style={{ fontSize: 12, opacity: .58 }}>Sem placements com delivery na janela selecionada.</div>}
        </section>
      </div>

      <section style={{ ...card, marginBottom: 14 }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Evolução diária Ads <small style={{ opacity: .5, fontSize: 10 }}>{days} DIAS</small></h2>
        {(perf?.daily || []).length ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
              <thead>
                <tr style={{ textAlign: "left", opacity: .6 }}>
                  {['DATA', 'DELIVERIES', 'IMPRESSÕES', 'CLIQUES', 'VIEW RATE', 'CLICK / DELIVERY', 'CTR QUALIFICADO'].map(h => (
                    <th key={h} style={{ padding: "8px 10px", borderBottom: "1px solid var(--hdud-border)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(perf.daily || []).map((x: Row) => (
                  <tr key={x.date}>
                    <td style={{ padding: "9px 10px", borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" }}><strong>{x.date}</strong></td>
                    <td style={{ padding: "9px 10px", borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" }}>{integer(x.deliveries)}</td>
                    <td style={{ padding: "9px 10px", borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" }}>{integer(x.impressions)}</td>
                    <td style={{ padding: "9px 10px", borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" }}>{integer(x.clicks)}</td>
                    <td style={{ padding: "9px 10px", borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" }}>{percent(x.qualified_impression_rate_pct)}</td>
                    <td style={{ padding: "9px 10px", borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" }}>{percent(x.click_rate_per_delivery_pct)}</td>
                    <td style={{ padding: "9px 10px", borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 55%, transparent)" }}>{percent(x.qualified_ctr_pct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div style={{ fontSize: 12, opacity: .58 }}>Sem telemetria Ads na janela selecionada.</div>}
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
        <section style={card}><h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Distribuição por plano <small style={{ opacity: .5, fontSize: 10 }}>ATUAL</small></h2>{(data.subscriptions?.by_plan || []).map((x: Row) => <div key={x.plan_code} style={row}><strong>{x.plan_code}</strong><span>{integer(x.users)} usuários</span></div>)}</section>
        <section style={card}><h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Uso de recursos <small style={{ opacity: .5, fontSize: 10 }}>{days} DIAS</small></h2>{(data.features || []).map((x: Row) => <div key={x.feature_code} style={row}><span><strong>{x.feature_name}</strong><br/><small style={{ opacity: .55 }}>{x.feature_code} · {integer(x.consume_events)} eventos</small></span><strong>{integer(x.consumed_value)} {x.unit_code === "SECONDS" ? "s" : ""}</strong></div>)}</section>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
        <section style={card}><h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Bloqueios de plano <small style={{ opacity: .5, fontSize: 10 }}>{days} DIAS</small></h2>{(data.enforcement || []).map((x: Row) => <div key={x.reason_code} style={row}><span><strong>{x.reason_code}</strong><br/><small style={{ opacity: .55 }}>{integer(x.affected_users)} usuário(s) afetado(s)</small></span><strong>{integer(x.denied_events)}</strong></div>)}</section>
        <section style={card}><h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Campanhas HDUD <small style={{ opacity: .5, fontSize: 10 }}>ATUAL</small></h2>{(data.campaigns || []).map((x: Row) => <div key={x.status_code} style={row}><strong>{x.status_code}</strong><strong>{integer(x.qty)}</strong></div>)}</section>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.25fr .75fr", gap: 14 }}>
        <section style={card}><h2 style={{ margin: "0 0 8px", fontSize: 16 }}>HDUD Ads <small style={{ opacity: .5, fontSize: 10 }}>ATUAL</small></h2>{(data.ads?.entities || []).map((x: Row) => <div key={`${x.entity_type}-${x.status_code}`} style={row}><span><strong>{x.entity_type}</strong> · {x.status_code}</span><strong>{integer(x.qty)}</strong></div>)}</section>
        <section style={card}><h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Budget Ads configurado <small style={{ opacity: .5, fontSize: 10 }}>NÃO É SPEND</small></h2>{(data.ads?.configured_budget || []).map((x: Row) => <div key={x.currency_code} style={row}><strong>{x.currency_code}</strong><strong>{money(x.configured_budget, x.currency_code)}</strong></div>)}<div style={{ marginTop: 12, fontSize: 11, lineHeight: 1.45, opacity: .58 }}>Valor configurado no domínio Ads. Não representa gasto realizado, receita ou faturamento.</div></section>
      </div>
    </> : null}
  </div>;
}
