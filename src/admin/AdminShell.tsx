import type { CSSProperties } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type Props = { onLogout: () => void; onSwitchOperator: () => void };

function initials(name: string) {
  const parts = String(name || "HDUD").trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] || "H"}${parts[1]?.[0] || parts[0]?.[1] || "D"}`.toUpperCase();
}

export default function AdminShell({ onLogout, onSwitchOperator }: Props) {
  const { profile } = useAuth();
  const permissions = new Set<string>((profile?.permissions || []).map((v: any) => String(v)));
  const name = String(profile?.full_name || profile?.email || "Operador HDUD");

  const shellCard: CSSProperties = {
    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
    background: "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 96%, transparent), color-mix(in srgb, var(--hdud-surface-2) 98%, transparent))",
    boxShadow: "0 24px 70px color-mix(in srgb, var(--hdud-shadow-2) 16%, transparent), inset 0 1px 0 rgba(255,255,255,0.22)",
    backdropFilter: "blur(18px)",
  };

  return (
    <div style={{ minHeight: "100vh", width: "100%", background: "var(--hdud-bg)", display: "flex", justifyContent: "center", padding: "0 clamp(10px, 1.2vw, 24px)", boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: 1840, display: "grid", gridTemplateColumns: "218px minmax(0,1fr)", alignItems: "start" }}>
        <aside style={{ ...shellCard, marginTop: 14, marginBottom: 14, borderRadius: 28, padding: "12px 10px", display: "flex", flexDirection: "column", alignSelf: "start" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 8px 14px" }}>
            <div style={{ width: 44, height: 44, borderRadius: 15, border: "1px solid var(--hdud-border)", display: "grid", placeItems: "center", fontWeight: 900 }}>{initials(name)}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</div>
              <div style={{ fontSize: 10, opacity: .64, marginTop: 3 }}>Operação interna HDUD</div>
            </div>
          </div>

          <div style={{ height: 1, background: "var(--hdud-border)", opacity: .6, margin: "0 8px 10px" }} />
          <div style={{ padding: "0 10px 8px", fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: ".08em", opacity: .56 }}>Administração</div>

          {permissions.has("PLAN_READ") ? (
            <NavLink to="/admin/plans" style={({ isActive }) => ({ minHeight: 38, borderRadius: 15, border: isActive ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: isActive ? "color-mix(in srgb, var(--hdud-accent-bg) 76%, transparent)" : "transparent", display: "flex", alignItems: "center", gap: 10, color: "var(--hdud-text)", textDecoration: "none", padding: "0 10px", fontSize: 13, fontWeight: 900 })}>
              <span aria-hidden>▤</span><span>Planos</span>
            </NavLink>
          ) : null}

          {permissions.has("CAMPAIGN_READ") ? (
            <NavLink to="/admin/campaigns" style={({ isActive }) => ({ minHeight: 38, borderRadius: 15, border: isActive ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: isActive ? "color-mix(in srgb, var(--hdud-accent-bg) 76%, transparent)" : "transparent", display: "flex", alignItems: "center", gap: 10, color: "var(--hdud-text)", textDecoration: "none", padding: "0 10px", fontSize: 13, fontWeight: 900 })}>
              <span aria-hidden>◫</span><span>Campanhas</span>
            </NavLink>
          ) : null}

          {permissions.has("AI_LEDGER_READ") ? (
            <NavLink to="/admin/ai-governance" style={({ isActive }) => ({ minHeight: 38, borderRadius: 15, border: isActive ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: isActive ? "color-mix(in srgb, var(--hdud-accent-bg) 76%, transparent)" : "transparent", display: "flex", alignItems: "center", gap: 10, color: "var(--hdud-text)", textDecoration: "none", padding: "0 10px", fontSize: 13, fontWeight: 900 })}>
              <span aria-hidden>◇</span><span>Governança & IA</span>
            </NavLink>
          ) : null}

          {permissions.has("METRICS_READ") ? (
            <NavLink to="/admin/metrics" style={({ isActive }) => ({ minHeight: 38, borderRadius: 15, border: isActive ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: isActive ? "color-mix(in srgb, var(--hdud-accent-bg) 76%, transparent)" : "transparent", display: "flex", alignItems: "center", gap: 10, color: "var(--hdud-text)", textDecoration: "none", padding: "0 10px", fontSize: 13, fontWeight: 900 })}>
              <span aria-hidden>▥</span><span>Métricas</span>
            </NavLink>
          ) : null}

          {permissions.has("ADS_READ") ? (
            <NavLink to="/admin/ads" style={({ isActive }) => ({ minHeight: 38, borderRadius: 15, border: isActive ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: isActive ? "color-mix(in srgb, var(--hdud-accent-bg) 76%, transparent)" : "transparent", display: "flex", alignItems: "center", gap: 10, color: "var(--hdud-text)", textDecoration: "none", padding: "0 10px", fontSize: 13, fontWeight: 900 })}>
              <span aria-hidden>◉</span><span>Ads</span>
            </NavLink>
          ) : null}


          {permissions.has("USER_CREATE") ? (
            <NavLink to="/admin/operators" style={({ isActive }) => ({ minHeight: 38, borderRadius: 15, border: isActive ? "1px solid var(--hdud-accent-border)" : "1px solid transparent", background: isActive ? "color-mix(in srgb, var(--hdud-accent-bg) 76%, transparent)" : "transparent", display: "flex", alignItems: "center", gap: 10, color: "var(--hdud-text)", textDecoration: "none", padding: "0 10px", fontSize: 13, fontWeight: 900 })}>
              <span aria-hidden>♙</span><span>Operadores</span>
            </NavLink>
          ) : null}

          <div style={{ height: 10 }} />
          <div style={{ height: 1, background: "var(--hdud-border)", opacity: .45, margin: "2px 8px 4px" }} />
          <button onClick={onSwitchOperator} style={{ border: 0, background: "transparent", padding: "10px", textAlign: "left", color: "var(--hdud-text)", opacity: .72, cursor: "pointer", fontWeight: 800 }}>Trocar operador</button>
          <button onClick={onLogout} style={{ border: 0, background: "transparent", padding: "10px", textAlign: "left", color: "var(--hdud-text)", opacity: .72, cursor: "pointer", fontWeight: 800 }}>Sair</button>
        </aside>
        <main style={{ minWidth: 0, minHeight: "100vh", padding: "18px 22px 28px", boxSizing: "border-box" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
