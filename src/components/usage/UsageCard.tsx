// C:\HDUD_DATA\hdud-web-app\src\components\usage\UsageCard.tsx

import React from "react";
import { useNavigate } from "react-router-dom";
import {
  buildUsageSnapshot,
  formatSeconds,
  type UsageResponse,
} from "../../hooks/useUsage";

type Props = {
  usage: UsageResponse | null;
  isValidating?: boolean;
};

function getProgressBackground(level: "normal" | "warning" | "critical") {
  if (level === "critical") {
    return "linear-gradient(90deg, #f59e0b 0%, #ef4444 60%, #dc2626 100%)";
  }

  if (level === "warning") {
    return "linear-gradient(90deg, #22c55e 0%, #f59e0b 55%, #f97316 100%)";
  }

  return "linear-gradient(90deg, #22c55e 0%, #84cc16 55%, #f59e0b 100%)";
}

function getAccent(level: "normal" | "warning" | "critical") {
  if (level === "critical") {
    return {
      text: "#b91c1c",
      softBg: "#fff1f2",
      softBorder: "#fecdd3",
      badgeBg: "#fee2e2",
      badgeText: "#991b1b",
      pulse: "rgba(239,68,68,0.25)",
    };
  }

  if (level === "warning") {
    return {
      text: "#b45309",
      softBg: "#fffbeb",
      softBorder: "#fde68a",
      badgeBg: "#fef3c7",
      badgeText: "#92400e",
      pulse: "rgba(245,158,11,0.25)",
    };
  }

  return {
    text: "#166534",
    softBg: "#f0fdf4",
    softBorder: "#bbf7d0",
    badgeBg: "#dcfce7",
    badgeText: "#166534",
    pulse: "rgba(34,197,94,0.25)",
  };
}

function getNarrativeSignal(
  level: "normal" | "warning" | "critical",
  usedPct: number,
  audioCount: number
) {
  if (level === "critical") {
    return "Sua narrativa está em alta intensidade e prestes a sofrer interrupção.";
  }

  if (level === "warning") {
    return "Sua narrativa está acelerando — este é um momento de decisão.";
  }

  if (audioCount >= 3 || usedPct >= 25) {
    return "Sua narrativa está evoluindo com consistência recente.";
  }

  return "Sua narrativa está em construção neste ciclo.";
}

function estimateExhaustion(
  remainingSeconds: number,
  consumedSeconds: number,
  audioCount: number
) {
  if (audioCount <= 0 || consumedSeconds <= 0) return null;

  const avgPerAudio = consumedSeconds / audioCount;
  if (!Number.isFinite(avgPerAudio) || avgPerAudio <= 0) return null;

  const estimatedRemainingAudios = remainingSeconds / avgPerAudio;

  if (estimatedRemainingAudios <= 1) {
    return "Você provavelmente só conseguirá registrar mais 1 áudio.";
  }

  if (estimatedRemainingAudios <= 3) {
    return "Poucos registros restantes antes da interrupção.";
  }

  if (estimatedRemainingAudios <= 6) {
    return "Seu ritmo atual levará ao limite ainda hoje.";
  }

  return null;
}

export default function UsageCard({ usage, isValidating = false }: Props) {
  const nav = useNavigate();

  if (!usage) {
    return (
      <div style={baseCard}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#6b7280" }}>
          Carregando uso do plano...
        </div>
      </div>
    );
  }

  const snapshot = buildUsageSnapshot(usage);
  if (!snapshot) return null;

  const {
    totalSeconds,
    consumedSeconds,
    reservedSeconds,
    remainingSeconds,
    audioCount,
    usedPct,
    remainingPct,
    level,
    isExhausted,
    isNearLimit,
  } = snapshot;

  const accent = getAccent(level);
  const narrativeSignal = getNarrativeSignal(level, usedPct, audioCount);

  const exhaustionHint = estimateExhaustion(
    remainingSeconds,
    consumedSeconds,
    audioCount
  );

  const headline = isExhausted
    ? "Uso interrompido"
    : isNearLimit
      ? "Risco de interrupção"
      : "Uso saudável";

  const microcopy = isExhausted
    ? "Seu uso foi interrompido. Faça upgrade agora para continuar sem perder seu fluxo."
    : isNearLimit
      ? "Você está a poucos minutos de parar. Evite interrupções agora."
      : "Seu plano está saudável.";

  const primaryCtaLabel =
    isExhausted || isNearLimit ? "Fazer upgrade" : "Ver planos";

  const secondaryCtaLabel =
    isExhausted || isNearLimit
      ? "Evitar interrupção"
      : "Entender limites";

  const progressWidth =
    totalSeconds > 0 ? Math.max(6, Math.min(100, usedPct)) : 6;

  const showHardStopWarning = isExhausted || isNearLimit;
  const showReservedSignal = reservedSeconds > 0;
  const footerSignal = isExhausted
    ? "⚠️ Seu limite foi atingido e novos áudios já estão bloqueados"
    : isNearLimit
      ? "⚠️ Você está entrando no momento crítico do ciclo"
      : "Uso sob controle com acompanhamento inteligente ativo";

  return (
    <div style={baseCard}>
      <div style={{ position: "relative", display: "grid", gap: 14 }}>
        <div style={headerStyle}>
          <div style={{ display: "grid", gap: 6 }}>
            <div style={label}>Plano atual</div>

            <div style={title}>
              {usage.plan?.name || usage.plan?.code}
            </div>

            <div style={{ fontSize: 13, color: accent.text, fontWeight: 800 }}>
              {headline}
            </div>

            {isValidating && (
              <div style={liveIndicator}>
                <span style={{ ...pulseDot, background: accent.text }} />
                Atualizando uso...
              </div>
            )}
          </div>
        </div>

        <div style={{ ...block, borderColor: accent.softBorder, background: accent.softBg }}>
          <div style={{ fontSize: 14, fontWeight: 800 }}>
            Restante:{" "}
            <span style={{ color: accent.text }}>
              {formatSeconds(remainingSeconds)}
            </span>
          </div>

          <div style={{ fontSize: 13 }}>{microcopy}</div>

          {exhaustionHint && (
            <div style={{ fontSize: 12, fontWeight: 800, color: accent.text }}>
              {exhaustionHint}
            </div>
          )}

          {showHardStopWarning && (
            <div style={{ fontSize: 12, color: accent.text, fontWeight: 800 }}>
              Ao atingir o limite, novos áudios serão bloqueados.
            </div>
          )}

          {showReservedSignal && (
            <div style={{ fontSize: 12, fontWeight: 800, color: accent.text }}>
              Você já tem {formatSeconds(reservedSeconds)} em processamento.
            </div>
          )}
        </div>

        <div>
          <div style={progressBar}>
            <div
              style={{
                width: `${progressWidth}%`,
                height: "100%",
                background: getProgressBackground(level),
                transition: "width 250ms ease",
              }}
            />
          </div>

          <div style={{ fontSize: 12 }}>
            Restam <strong>{Math.round(remainingPct)}%</strong>
          </div>

          <div style={{ fontSize: 12 }}>{narrativeSignal}</div>

          <div
            style={{
              marginTop: 8,
              fontSize: 12,
              color: accent.text,
              fontWeight: 800,
            }}
          >
            {footerSignal}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button style={primaryBtn(isExhausted)} onClick={() => nav("/plans")}>
            {primaryCtaLabel}
          </button>

          <button style={secondaryBtn} onClick={() => nav("/plans")}>
            {secondaryCtaLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===== STYLES ===== */

const baseCard = {
  border: "1px solid #e5e7eb",
  borderRadius: 22,
  padding: 18,
  background: "#ffffff",
  marginBottom: 16,
  boxShadow: "0 16px 40px rgba(15,23,42,0.08)",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
};

const label = {
  fontSize: 12,
  color: "#6b7280",
  fontWeight: 800,
};

const title = {
  fontSize: 18,
  fontWeight: 900,
};

const block = {
  border: "1px solid",
  borderRadius: 16,
  padding: 14,
  display: "grid",
  gap: 8,
};

const progressBar = {
  height: 12,
  background: "#e5e7eb",
  borderRadius: 999,
  overflow: "hidden",
};

const liveIndicator = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  fontSize: 11,
  color: "#9ca3af",
  fontWeight: 800,
};

const pulseDot = {
  width: 8,
  height: 8,
  borderRadius: 999,
  animation: "pulse 1.2s infinite",
};

const primaryBtn = (critical: boolean) => ({
  border: "none",
  borderRadius: 14,
  padding: "12px 16px",
  background: critical ? "#dc2626" : "#0f172a",
  color: "#fff",
  fontWeight: 900,
  cursor: "pointer",
});

const secondaryBtn = {
  border: "1px solid #d1d5db",
  borderRadius: 14,
  padding: "12px 16px",
  background: "#fff",
  fontWeight: 900,
  cursor: "pointer",
};