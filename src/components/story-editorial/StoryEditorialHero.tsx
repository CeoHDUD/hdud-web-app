// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryEditorialHero.tsx

import type { CSSProperties, ReactNode } from "react";

export type StoryEditorialHeroProps = {
  title?: string | null;
  subtitle?: string | null;
  evidenceQuality?: number | null;
  truthScore?: number | null;
  hallucinationRisk?: number | null;
  isEditing?: boolean;
  generating?: boolean;
  saving?: boolean;
  canSave?: boolean;
  hasPersistedStory?: boolean;
  versioning?: boolean;
  onBack?: () => void;
  onRegenerate?: () => void;
  onEdit?: () => void;
  onCancelEdit?: () => void;
  onSaveDraft?: () => void;
  onApproveSave?: () => void;
  onOpenEvidence?: () => void;
  onOpenDiff?: () => void;
  onCreateVersion?: () => void;
  actionsSlot?: ReactNode;
};

const shell: CSSProperties = {
  width: "100%",
  maxWidth: 1100,
  margin: "0 auto",
  padding: "28px 0 30px",
  borderBottom: "1px solid rgba(15,23,42,0.08)",
};

const topbar: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 16,
  flexWrap: "wrap",
};

const linkButton: CSSProperties = {
  border: 0,
  background: "transparent",
  color: "#334155",
  cursor: "pointer",
  padding: 0,
  fontSize: 14,
  fontWeight: 850,
};

const action: CSSProperties = {
  border: "1px solid rgba(15,23,42,0.10)",
  borderRadius: 999,
  padding: "10px 14px",
  background: "rgba(255,255,255,0.72)",
  color: "#0f172a",
  cursor: "pointer",
  fontWeight: 880,
  fontSize: 13,
};

const primaryAction: CSSProperties = {
  ...action,
  border: "1px solid rgba(15,23,42,0.92)",
  background: "#0f172a",
  color: "#ffffff",
};

const disabledAction: CSSProperties = {
  ...action,
  opacity: 0.48,
  cursor: "not-allowed",
};

function scoreLabel(value: unknown, fallback = "—") {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return String(Math.max(0, Math.min(100, Math.round(n))));
}

function Metric({ label, value, suffix = "" }: { label: string; value: unknown; suffix?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6, color: "#475569", fontSize: 12, fontWeight: 850 }}>
      <span style={{ color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".12em", fontSize: 10 }}>{label}</span>
      <strong style={{ color: "#0f172a", fontSize: 14 }}>{scoreLabel(value)}{suffix}</strong>
    </span>
  );
}

export default function StoryEditorialHero(props: StoryEditorialHeroProps) {
  return (
    <header style={shell}>
      <div style={topbar}>
        <button type="button" style={linkButton} onClick={props.onBack}>← Histórias</button>

        <nav style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {props.actionsSlot}

          {props.isEditing ? (
            <>
              <button type="button" style={action} onClick={props.onCancelEdit} disabled={props.saving}>Cancelar</button>
              <button type="button" style={primaryAction} onClick={props.onSaveDraft} disabled={props.saving}>
                {props.saving ? "Salvando..." : "Concluir edição"}
              </button>
            </>
          ) : (
            <>
              <button type="button" style={action} onClick={props.onEdit}>Editar</button>
              <button type="button" style={action} onClick={props.onRegenerate} disabled={props.generating}>
                {props.generating ? "Regenerando..." : "Regenerar"}
              </button>
              <button type="button" style={action} onClick={props.onOpenDiff}>Diff</button>
              <button type="button" style={action} onClick={props.onOpenEvidence}>Evidências</button>
              <button
                type="button"
                style={props.hasPersistedStory ? action : disabledAction}
                onClick={props.onCreateVersion}
                disabled={!props.hasPersistedStory || props.versioning || props.saving}
              >
                {props.versioning ? "Versionando..." : "Versões"}
              </button>
              <button type="button" style={primaryAction} onClick={props.onApproveSave} disabled={!props.canSave || props.saving}>
                {props.saving ? "Salvando..." : "Salvar História"}
              </button>
            </>
          )}
        </nav>
      </div>

      <div style={{ marginTop: 66, maxWidth: 920 }}>
        <div style={{ color: "#94a3b8", fontSize: 12, fontWeight: 950, letterSpacing: ".18em", textTransform: "uppercase" }}>
          História Viva
        </div>
        <h1
          style={{
            margin: "14px 0 0",
            color: "#0f172a",
            fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
            fontSize: "clamp(44px, 6vw, 84px)",
            lineHeight: 0.96,
            letterSpacing: "-0.065em",
            fontWeight: 780,
          }}
        >
          {props.title || "História Viva"}
        </h1>
        {props.subtitle ? (
          <p style={{ margin: "24px 0 0", maxWidth: 780, color: "#64748b", fontSize: "clamp(17px, 1.8vw, 23px)", lineHeight: 1.68, fontWeight: 520 }}>
            {props.subtitle}
          </p>
        ) : null}
      </div>

      <div style={{ marginTop: 26, display: "flex", gap: 18, flexWrap: "wrap" }}>
        <Metric label="Evidence" value={props.evidenceQuality} />
        <Metric label="Truth" value={props.truthScore} />
        <Metric label="Risk" value={props.hallucinationRisk} suffix="%" />
      </div>
    </header>
  );
}
