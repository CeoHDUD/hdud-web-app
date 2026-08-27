// C:\HDUD_DATA\hdud-web-app\src\components\quota\QuotaModal.tsx
import React from "react";
import { useNavigate } from "react-router-dom";

type Props = {
  open: boolean;
  type: "PLAN_AUDIO_LIMIT_EXCEEDED" | "PLAN_MONTHLY_LIMIT_EXCEEDED" | "AI_EXTERNAL_BUDGET_EXHAUSTED" | null;
  detail?: string;
  onClose: () => void;
};

function getCommercialCopy(
  type: "PLAN_AUDIO_LIMIT_EXCEEDED" | "PLAN_MONTHLY_LIMIT_EXCEEDED" | "AI_EXTERNAL_BUDGET_EXHAUSTED",
  detail?: string
) {
  const isAudio = type === "PLAN_AUDIO_LIMIT_EXCEEDED";
  const isExternalAI = type === "AI_EXTERNAL_BUDGET_EXHAUSTED";

  if (isExternalAI) {
    return {
      badge: "Limite de IA atingido",
      title: "O processamento externo deste ciclo foi encerrado",
      description: detail || "Seu plano atingiu a franquia configurada para operações que usam IA externa.",
      highlight: "Salvar, navegar, aprovar e usar os motores locais da HDUD continuam disponíveis.",
      primaryLabel: "Ver Plano & Uso",
      secondaryLabel: "Ver planos",
    };
  }

  if (isAudio) {
    return {
      badge: "Limite por áudio atingido",
      title: "Este áudio não pode ser processado com o seu plano atual",
      description:
        detail ||
        "Você não possui créditos suficientes para processar este áudio. Faça upgrade do seu plano ou compre créditos extras para continuar agora.",
      highlight: "Seu envio foi bloqueado porque o limite por áudio do plano foi excedido.",
      primaryLabel: "Fazer upgrade",
      secondaryLabel: "Comprar créditos",
    };
  }

  return {
    badge: "Limite mensal esgotado",
    title: "Você não possui mais créditos para continuar",
    description:
      detail ||
      "Seus créditos deste mês acabaram. Para continuar agora, faça upgrade do plano ou compre créditos extras.",
    highlight: "Seu envio foi bloqueado porque o saldo atual é insuficiente.",
    primaryLabel: "Fazer upgrade",
    secondaryLabel: "Comprar créditos",
  };
}

export default function QuotaModal({ open, type, detail, onClose }: Props) {
  const nav = useNavigate();

  if (!open || !type) return null;

  const copy = getCommercialCopy(type, detail);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quota-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.68)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 500,
          background: "#ffffff",
          borderRadius: 24,
          padding: 26,
          boxShadow: "0 40px 100px rgba(0,0,0,0.32)",
          border: "1px solid rgba(226,232,240,0.9)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(circle at top right, rgba(239,68,68,0.10), transparent 32%)",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", display: "grid", gap: 18 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              width: "fit-content",
              padding: "7px 12px",
              borderRadius: 999,
              background: "#fee2e2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              fontWeight: 900,
              fontSize: 12,
              letterSpacing: 0.2,
            }}
          >
            {copy.badge}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <h2
              id="quota-modal-title"
              style={{
                margin: 0,
                fontSize: 30,
                lineHeight: 1.08,
                fontWeight: 900,
                color: "#0f172a",
              }}
            >
              {copy.title}
            </h2>

            <div
              style={{
                fontSize: 15,
                lineHeight: 1.6,
                color: "#475569",
              }}
            >
              {copy.description}
            </div>
          </div>

          <div
            style={{
              border: "1px solid #fecaca",
              background: "#fff1f2",
              color: "#991b1b",
              borderRadius: 16,
              padding: "14px 16px",
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            {copy.highlight}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                onClose();
                nav(type === "AI_EXTERNAL_BUDGET_EXHAUSTED" ? "/plans?source=ai-limit" : "/plans?intent=upgrade&source=quota");
              }}
              style={{
                width: "100%",
                background: "#0f172a",
                color: "#ffffff",
                border: "none",
                borderRadius: 14,
                padding: "14px 16px",
                fontWeight: 900,
                fontSize: 14,
                cursor: "pointer",
                boxShadow: "0 12px 26px rgba(15,23,42,0.18)",
              }}
            >
              {copy.primaryLabel}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                nav(type === "AI_EXTERNAL_BUDGET_EXHAUSTED" ? "/plans?intent=upgrade&source=ai-limit" : "/plans?intent=credits&source=quota");
              }}
              style={{
                width: "100%",
                background: "#ffffff",
                color: "#111827",
                border: "1px solid #d1d5db",
                borderRadius: 14,
                padding: "14px 16px",
                fontWeight: 900,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              {copy.secondaryLabel}
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                background: "transparent",
                color: "#64748b",
                border: "none",
                padding: 0,
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
                justifySelf: "center",
                marginTop: 2,
              }}
            >
              Agora não
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}