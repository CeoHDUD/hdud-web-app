import React from "react";

export type EnforcementLimitKind =
  | "NARRATIVE"
  | "REGENERATION"
  | "AUDIO_MONTHLY"
  | "AUDIO_PER_FILE"
  | "UPLOAD"
  | "BOOK"
  | "PDF"
  | "GENERIC";

type Props = {
  open: boolean;
  kind?: EnforcementLimitKind;
  title?: string;
  detail?: string;
  onAcknowledge: () => void;
  onViewPlan?: () => void;
};

const COPY: Record<EnforcementLimitKind, { eyebrow: string; title: string; detail: string }> = {
  NARRATIVE: {
    eyebrow: "FRANQUIA MENSAL",
    title: "Sua franquia de Gerações Narrativas chegou ao limite",
    detail:
      "Você utilizou todas as Gerações Narrativas com IA disponíveis neste ciclo. Uma nova franquia será liberada automaticamente no próximo ciclo.",
  },
  REGENERATION: {
    eyebrow: "FRANQUIA MENSAL",
    title: "Sua franquia de Regenerações chegou ao limite",
    detail:
      "Você utilizou todas as regenerações disponíveis neste ciclo. Uma nova franquia será liberada automaticamente no próximo ciclo.",
  },
  AUDIO_MONTHLY: {
    eyebrow: "FRANQUIA DE ÁUDIO",
    title: "Sua franquia mensal de áudio chegou ao limite",
    detail:
      "Você utilizou todo o tempo de áudio e transcrição disponível neste ciclo. Uma nova franquia será liberada automaticamente no próximo ciclo.",
  },
  AUDIO_PER_FILE: {
    eyebrow: "LIMITE POR ÁUDIO",
    title: "Este áudio ultrapassa o limite permitido por gravação",
    detail:
      "A duração deste áudio é maior que o teto operacional permitido pelo seu plano. Grave ou envie um áudio menor para continuar.",
  },
  UPLOAD: {
    eyebrow: "LIMITE DE UPLOAD",
    title: "Este arquivo ultrapassa o limite permitido pelo seu plano",
    detail:
      "Escolha um arquivo menor ou consulte os limites disponíveis nos outros planos.",
  },
  BOOK: {
    eyebrow: "RECURSO DO PLANO",
    title: "Book Assembly não está disponível no seu plano",
    detail:
      "Consulte os planos disponíveis para liberar a montagem editorial de livros.",
  },
  PDF: {
    eyebrow: "RECURSO DO PLANO",
    title: "Geração de PDF não está disponível no seu plano",
    detail:
      "Consulte os planos disponíveis para liberar a geração do livro em PDF.",
  },
  GENERIC: {
    eyebrow: "PLANO & USO",
    title: "O limite do seu plano foi atingido",
    detail:
      "Esta operação não pode continuar neste momento. Consulte seu Plano & Uso para acompanhar a franquia disponível.",
  },
};

export default function EnforcementLimitModal({
  open,
  kind = "GENERIC",
  title,
  detail,
  onAcknowledge,
  onViewPlan,
}: Props) {
  if (!open) return null;
  const copy = COPY[kind] || COPY.GENERIC;

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        // Bloqueio econômico é deliberadamente modal: clique externo não fecha.
        event.preventDefault();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 30000,
        display: "grid",
        placeItems: "center",
        padding: 24,
        boxSizing: "border-box",
        background: "rgba(24, 20, 15, .56)",
        backdropFilter: "blur(7px)",
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="hdud-enforcement-title"
        style={{
          width: "min(620px, 100%)",
          borderRadius: 24,
          border: "1px solid rgba(122, 83, 30, .22)",
          background: "var(--hdud-surface, #fffdf9)",
          color: "var(--hdud-text, #101827)",
          boxShadow: "0 34px 110px rgba(30, 23, 15, .34)",
          padding: "34px 36px 30px",
          boxSizing: "border-box",
          textAlign: "center",
        }}
      >
        <div
          style={{
            color: "#a66c16",
            fontSize: 11,
            fontWeight: 900,
            letterSpacing: ".16em",
          }}
        >
          {copy.eyebrow}
        </div>

        <h2
          id="hdud-enforcement-title"
          style={{
            margin: "14px auto 12px",
            maxWidth: 520,
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: "clamp(30px, 4vw, 44px)",
            lineHeight: 1.05,
            letterSpacing: "-.025em",
          }}
        >
          {title || copy.title}
        </h2>

        <p
          style={{
            margin: "0 auto",
            maxWidth: 500,
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 17,
            lineHeight: 1.65,
            color: "var(--hdud-muted, #68645e)",
          }}
        >
          {detail || copy.detail}
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 10,
            flexWrap: "wrap",
            marginTop: 28,
          }}
        >
          {onViewPlan ? (
            <button
              type="button"
              onClick={onViewPlan}
              style={{
                border: "1px solid rgba(23,23,20,.16)",
                background: "transparent",
                color: "inherit",
                borderRadius: 999,
                padding: "11px 18px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Ver Plano & Uso
            </button>
          ) : null}

          <button
            type="button"
            autoFocus
            onClick={onAcknowledge}
            style={{
              border: "1px solid #171714",
              background: "#171714",
              color: "#fff",
              borderRadius: 999,
              padding: "11px 24px",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            OK
          </button>
        </div>
      </section>
    </div>
  );
}
