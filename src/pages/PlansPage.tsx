// C:\HDUD_DATA\hdud-web-app\src\pages\PlansPage.tsx

import { useEffect, useMemo, useState } from "react";

type PlanItem = {
  plan_id: number;
  code: string;
  name: string;
  max_audio_seconds: number;
  monthly_seconds: number;
  price_cents: number;
  currency_code: string;
  marketing_label?: string | null;
  is_featured?: boolean;
  description_short?: string | null;
};

type UsageResponse = {
  ok: boolean;
  plan: {
    code: string;
    name: string;
    max_audio_seconds: number;
    monthly_seconds: number;
  };
  usage: {
    reference_year: number;
    reference_month: number;
    consumed_seconds: number;
    reserved_seconds: number;
    remaining_seconds: number;
    audio_count: number;
  };
};

type SubscriptionPendingChange = {
  change_id?: number | null;
  status?: string | null;
  type: "DOWNGRADE_NEXT_CYCLE" | "CANCEL_AT_PERIOD_END" | string;
  current_plan_code?: string | null;
  current_plan_name?: string | null;
  next_plan_code?: string | null;
  next_plan_name?: string | null;
  effective_at?: string | null;
  requested_at?: string | null;
  applied_at?: string | null;
  cancelled_at?: string | null;
};

type SubscriptionResponse = {
  ok: boolean;
  subscription: {
    status:
      | "ACTIVE"
      | "PENDING_DOWNGRADE"
      | "PENDING_CANCELLATION"
      | "CANCELLED"
      | string;
    status_label?: string | null;
    current_plan_code?: string | null;
    current_plan_name?: string | null;
    current_period_start?: string | null;
    current_period_end?: string | null;
    pending_change?: SubscriptionPendingChange | null;
  } | null;
};

type ChangeKind = "upgrade" | "downgrade" | "cancel";

type PlanChangeIntent = {
  open: boolean;
  currentPlan: PlanItem | null;
  targetPlan: PlanItem | null;
  kind: ChangeKind;
};

type RevenueRecommendation = {
  tone: "safe" | "attention" | "critical" | "recovery";
  title: string;
  body: string;
  targetPlanCode: string | null;
  targetPlanName: string | null;
  targetKind: ChangeKind | null;
  cta: string;
  badge: string;
  reason: string;
};

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

function authFetch(url: string, token?: string | null, options: RequestInit = {}) {
  const headers = new Headers(options.headers || undefined);

  if (!headers.has("Content-Type") && options.body != null) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
  });
}

function formatSeconds(sec: number) {
  if (!sec || sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m} min`;
  return `${m}m ${s}s`;
}

function formatMoney(priceCents: number, currencyCode = "BRL") {
  const value = Number(priceCents || 0) / 100;
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: currencyCode || "BRL",
    }).format(value);
  } catch {
    return `R$ ${value.toFixed(2)}`;
  }
}

function formatDateTime(dateInput?: string | null) {
  if (!dateInput) return "data indisponível";

  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "data indisponível";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(d);
}

function formatDateOnly(dateInput?: string | null) {
  if (!dateInput) return "data indisponível";

  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "data indisponível";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
  }).format(d);
}

function planRank(plan: PlanItem | null | undefined) {
  if (!plan) return 0;

  const price = Number(plan.price_cents || 0);
  const monthly = Number(plan.monthly_seconds || 0);
  const perAudio = Number(plan.max_audio_seconds || 0);

  return price * 1000000 + monthly * 1000 + perAudio;
}

function getChangeKind(currentPlan: PlanItem | null, targetPlan: PlanItem | null): ChangeKind {
  if (!targetPlan) return "upgrade";

  const targetCode = String(targetPlan.code || "").trim().toUpperCase();
  if (["FREE", "CANCEL", "CANCELLED", "CANCELED"].includes(targetCode)) {
    return "cancel";
  }

  return planRank(targetPlan) >= planRank(currentPlan) ? "upgrade" : "downgrade";
}

function getModalTitle(kind: ChangeKind) {
  if (kind === "upgrade") return "Confirmar evolução de plano";
  if (kind === "downgrade") return "Confirmar downgrade de plano";
  return "Confirmar cancelamento";
}

function getModalLead(kind: ChangeKind) {
  if (kind === "upgrade") {
    return "Seu acesso será ampliado imediatamente.";
  }
  if (kind === "downgrade") {
    return "Seu plano será reduzido no próximo ciclo.";
  }
  return "Seu acesso atual será mantido até o fim do ciclo vigente.";
}

function getModalSupportingText(kind: ChangeKind) {
  if (kind === "upgrade") {
    return "Ao confirmar, a HDUD amplia sua capacidade agora para manter seu ritmo narrativo sem interrupções.";
  }
  if (kind === "downgrade") {
    return "Ao confirmar, a HDUD agenda a redução com previsibilidade. Seu ciclo atual segue preservado até a virada.";
  }
  return "Ao confirmar, a renovação futura é encerrada, mas seu acesso permanece disponível até o fechamento do período atual.";
}

function getActionLabel(kind: ChangeKind) {
  if (kind === "upgrade") return "Confirmar upgrade";
  if (kind === "downgrade") return "Confirmar downgrade";
  return "Confirmar cancelamento";
}

function metricDeltaLabel(currentValue: number, targetValue: number) {
  if (targetValue > currentValue) return "↑";
  if (targetValue < currentValue) return "↓";
  return "•";
}

function buildDifferenceSummary(currentPlan: PlanItem | null, targetPlan: PlanItem | null) {
  const currentPrice = Number(currentPlan?.price_cents || 0);
  const targetPrice = Number(targetPlan?.price_cents || 0);

  const currentMonthly = Number(currentPlan?.monthly_seconds || 0);
  const targetMonthly = Number(targetPlan?.monthly_seconds || 0);

  const currentAudio = Number(currentPlan?.max_audio_seconds || 0);
  const targetAudio = Number(targetPlan?.max_audio_seconds || 0);

  return {
    price: {
      current: currentPrice,
      target: targetPrice,
      delta: targetPrice - currentPrice,
    },
    monthly: {
      current: currentMonthly,
      target: targetMonthly,
      delta: targetMonthly - currentMonthly,
    },
    audio: {
      current: currentAudio,
      target: targetAudio,
      delta: targetAudio - currentAudio,
    },
  };
}

function getPendingHeadline(subscription: SubscriptionResponse["subscription"]) {
  const pending = subscription?.pending_change;
  const status = String(subscription?.status || "").toUpperCase();

  if (!pending) return null;

  if (status === "PENDING_CANCELLATION" || pending.type === "CANCEL_AT_PERIOD_END") {
    return "Cancelamento agendado";
  }

  if (status === "PENDING_DOWNGRADE" || pending.type === "DOWNGRADE_NEXT_CYCLE") {
    return "Downgrade agendado";
  }

  return "Mudança agendada";
}

function getPendingSupportingText(subscription: SubscriptionResponse["subscription"]) {
  const pending = subscription?.pending_change;
  if (!pending) return null;

  if (pending.type === "CANCEL_AT_PERIOD_END") {
    return `Seu acesso atual permanece ativo até ${formatDateTime(
      pending.effective_at
    )}. Após essa data, seu acesso será interrompido e novos conteúdos não poderão ser criados se a continuidade não for retomada.`;
  }

  return `Seu plano será alterado para ${
    pending.next_plan_name || pending.next_plan_code || "o próximo plano"
  } em ${formatDateTime(pending.effective_at)}.`;
}

function getStatusPill(subscription: SubscriptionResponse["subscription"]) {
  const status = String(subscription?.status || "").toUpperCase();

  if (status === "PENDING_CANCELLATION") {
    return {
      label: "Cancelamento agendado",
      bg: "#fff1f2",
      border: "#fecdd3",
      text: "#9f1239",
    };
  }

  if (status === "PENDING_DOWNGRADE") {
    return {
      label: "Downgrade agendado",
      bg: "#fff7ed",
      border: "#fed7aa",
      text: "#9a3412",
    };
  }

  return {
    label: "Assinatura ativa",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    text: "#166534",
  };
}

function getPendingVisual(pendingType: string) {
  if (pendingType === "CANCEL_AT_PERIOD_END") {
    return {
      border: "#fecaca",
      background: "linear-gradient(180deg, #fff7f7 0%, #ffffff 100%)",
      accent: "#b42318",
      soft: "#fff5f5",
      title: "⏳ CANCELAMENTO AGENDADO",
      pillBg: "#fef2f2",
      pillBorder: "#fecaca",
      buttonBg: "#ffffff",
      buttonText: "#b42318",
      buttonBorder: "#fda4af",
    };
  }

  return {
    border: "#fed7aa",
    background: "linear-gradient(180deg, #fffaf2 0%, #ffffff 100%)",
    accent: "#9a3412",
    soft: "#fffaf0",
    title: "🔄 MUDANÇA AGENDADA",
    pillBg: "#fff7ed",
    pillBorder: "#fed7aa",
    buttonBg: "#ffffff",
    buttonText: "#9a3412",
    buttonBorder: "#fdba74",
  };
}

function getUsageTone(usagePercent: number, hasPendingCancellation: boolean) {
  if (hasPendingCancellation) {
    return {
      label: "Risco de saída",
      color: "#b42318",
      bg: "#fff1f2",
      border: "#fecdd3",
    };
  }

  if (usagePercent >= 95) {
    return {
      label: "Momento crítico",
      color: "#b42318",
      bg: "#fef2f2",
      border: "#fecaca",
    };
  }

  if (usagePercent >= 80) {
    return {
      label: "Pressão de uso",
      color: "#b54708",
      bg: "#fff7ed",
      border: "#fed7aa",
    };
  }

  return {
    label: "Fluxo saudável",
    color: "#166534",
    bg: "#f0fdf4",
    border: "#bbf7d0",
  };
}

function getUsageNarrative(usagePercent: number, hasPendingCancellation: boolean) {
  if (hasPendingCancellation) {
    return "Sua assinatura está em rota de saída. A HDUD prioriza recuperação de continuidade neste momento.";
  }

  if (usagePercent >= 95) {
    return "Você está muito perto do limite do ciclo. Este é o momento ideal para ampliar capacidade e evitar interrupções.";
  }

  if (usagePercent >= 80) {
    return "Seu ritmo de uso está acelerando. Um ajuste de plano agora protege continuidade e reduz fricção nas próximas semanas.";
  }

  return "Seu uso está sob controle. Ainda assim, a tela acompanha seu momento para recomendar evolução quando fizer sentido.";
}

function getUsageFooterSignal(usagePercent: number, hasPendingCancellation: boolean) {
  if (hasPendingCancellation) {
    return "Sua assinatura está em rota de saída. Reative agora para manter continuidade.";
  }

  if (usagePercent >= 95) {
    return "⚠️ Quase no limite do ciclo";
  }

  if (usagePercent >= 80) {
    return "Uso elevado com risco de pressão no próximo passo";
  }

  return "Uso sob controle com acompanhamento inteligente ativo";
}

function getNextHigherPlan(currentPlan: PlanItem | null, plans: PlanItem[]) {
  if (!currentPlan) return null;

  const sorted = [...plans].sort((a, b) => planRank(a) - planRank(b));
  const currentRank = planRank(currentPlan);

  return sorted.find((plan) => planRank(plan) > currentRank) || null;
}

function getPlanByCode(plans: PlanItem[], code?: string | null) {
  const planCode = String(code || "").toUpperCase();
  if (!planCode) return null;
  return plans.find((plan) => String(plan.code || "").toUpperCase() === planCode) || null;
}

function buildRevenueRecommendation(params: {
  plans: PlanItem[];
  currentPlan: PlanItem | null;
  usage: UsageResponse | null;
  subscription: SubscriptionResponse["subscription"] | null;
}): RevenueRecommendation | null {
  const { plans, currentPlan, usage, subscription } = params;
  if (!currentPlan || !usage) return null;

  const usagePercentRaw =
    Number(usage.plan?.monthly_seconds || 0) > 0
      ? (Number(usage.usage?.consumed_seconds || 0) / Number(usage.plan?.monthly_seconds || 1)) *
        100
      : 0;
  const usagePercent = Math.max(0, Math.min(100, Math.round(usagePercentRaw)));
  const pendingType = String(subscription?.pending_change?.type || "").toUpperCase();

  if (pendingType === "CANCEL_AT_PERIOD_END") {
    return {
      tone: "recovery",
      title: "Recupere sua continuidade antes do encerramento",
      body: "Seu cancelamento já está agendado, mas sua jornada ainda está ativa. Reativar agora preserva seu ritmo, evita ruptura e converte um ponto de saída em retomada de valor.",
      targetPlanCode: currentPlan.code,
      targetPlanName: currentPlan.name,
      targetKind: null,
      cta: "Reativar plano atual",
      badge: "Recuperação de receita",
      reason: "Cancelamento agendado",
    };
  }

  if (pendingType === "DOWNGRADE_NEXT_CYCLE") {
    const plannedPlan = getPlanByCode(plans, subscription?.pending_change?.next_plan_code);
    return {
      tone: "attention",
      title: "Você ainda pode preservar sua capacidade atual",
      body: plannedPlan
        ? `Há um downgrade agendado para ${plannedPlan.name}. Se a sua demanda continuar neste ritmo, manter ou ampliar seu plano atual evita compressão de uso no próximo ciclo.`
        : "Há um downgrade agendado. Se a sua demanda continuar neste ritmo, manter ou ampliar seu plano atual evita compressão de uso no próximo ciclo.",
      targetPlanCode: currentPlan.code,
      targetPlanName: currentPlan.name,
      targetKind: null,
      cta: "Manter plano atual",
      badge: "Proteção de valor",
      reason: "Downgrade agendado",
    };
  }

  const nextHigherPlan = getNextHigherPlan(currentPlan, plans);

  if (usagePercent >= 95 && nextHigherPlan) {
    return {
      tone: "critical",
      title: "Evite interrupções no seu fluxo",
      body: `Você já está em ${usagePercent}% do ciclo. O plano ${nextHigherPlan.name} amplia sua margem operacional agora e reduz risco de bloqueio no momento mais sensível do uso.`,
      targetPlanCode: nextHigherPlan.code,
      targetPlanName: nextHigherPlan.name,
      targetKind: "upgrade",
      cta: `Fazer upgrade para ${nextHigherPlan.name}`,
      badge: "Momento crítico",
      reason: "Uso acima de 95%",
    };
  }

  if (usagePercent >= 80 && nextHigherPlan) {
    return {
      tone: "attention",
      title: "Amplie capacidade antes da pressão virar limite",
      body: `Seu uso está em ${usagePercent}% do ciclo. Este é o melhor ponto para subir de plano com previsibilidade, sem esperar a interrupção acontecer.`,
      targetPlanCode: nextHigherPlan.code,
      targetPlanName: nextHigherPlan.name,
      targetKind: "upgrade",
      cta: `Ampliar para ${nextHigherPlan.name}`,
      badge: "Recomendação automática",
      reason: "Uso elevado",
    };
  }

  return {
    tone: "safe",
    title: "Sua estrutura atual sustenta bem a jornada",
    body: "A página de planos segue observando capacidade, risco de interrupção e comportamento de assinatura para reagir no momento certo.",
    targetPlanCode: null,
    targetPlanName: null,
    targetKind: null,
    cta: "Seguir com plano atual",
    badge: "Sistema vivo",
    reason: "Sem pressão imediata",
  };
}

function getRecommendationVisual(tone: RevenueRecommendation["tone"]) {
  if (tone === "recovery") {
    return {
      background: "linear-gradient(135deg, #fff1f2 0%, #ffffff 100%)",
      border: "#fecdd3",
      accent: "#b42318",
      soft: "#fff5f5",
      buttonBg: "#b42318",
      buttonText: "#ffffff",
    };
  }

  if (tone === "critical") {
    return {
      background: "linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)",
      border: "#fed7aa",
      accent: "#b54708",
      soft: "#fffaf0",
      buttonBg: "#111827",
      buttonText: "#ffffff",
    };
  }

  if (tone === "attention") {
    return {
      background: "linear-gradient(135deg, #f8fafc 0%, #ffffff 100%)",
      border: "#dbeafe",
      accent: "#1d4ed8",
      soft: "#eff6ff",
      buttonBg: "#111827",
      buttonText: "#ffffff",
    };
  }

  return {
    background: "linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)",
    border: "#bbf7d0",
    accent: "#166534",
    soft: "#f0fdf4",
    buttonBg: "#ffffff",
    buttonText: "#166534",
  };
}

function getCardRole(params: {
  plan: PlanItem;
  currentPlan: PlanItem | null;
  subscription: SubscriptionResponse["subscription"] | null;
  recommendation: RevenueRecommendation | null;
}) {
  const { plan, currentPlan, subscription, recommendation } = params;

  const planCodeUpper = String(plan.code || "").toUpperCase();
  const currentPlanCode = String(currentPlan?.code || "").toUpperCase();
  const pendingType = String(subscription?.pending_change?.type || "").toUpperCase();
  const recommendedPlanCode = String(recommendation?.targetPlanCode || "").toUpperCase();

  if (planCodeUpper === currentPlanCode) return "current";
  if (pendingType === "CANCEL_AT_PERIOD_END") {
    if (recommendedPlanCode && planCodeUpper === recommendedPlanCode) return "primary";
    if (planRank(plan) > planRank(currentPlan)) return "recovery-upgrade";
    if (planCodeUpper === "FREE") return "cancel-destination";
    return "secondary";
  }

  if (pendingType === "DOWNGRADE_NEXT_CYCLE") {
    if (recommendedPlanCode && planCodeUpper === recommendedPlanCode) return "primary";
    return "secondary";
  }

  if (recommendedPlanCode && planCodeUpper === recommendedPlanCode) return "primary";
  return "default";
}

function getCardMomentCopy(params: {
  plan: PlanItem;
  currentPlan: PlanItem | null;
  usagePercent: number;
  subscription: SubscriptionResponse["subscription"] | null;
  isPendingTarget: boolean;
  isPendingCancelCard: boolean;
  recommendation: RevenueRecommendation | null;
}) {
  const {
    plan,
    currentPlan,
    usagePercent,
    subscription,
    isPendingTarget,
    isPendingCancelCard,
    recommendation,
  } = params;

  const kind = getChangeKind(currentPlan, plan);
  const pendingType = String(subscription?.pending_change?.type || "").toUpperCase();
  const cardRole = getCardRole({
    plan,
    currentPlan,
    subscription,
    recommendation,
  });

  if (isPendingTarget || isPendingCancelCard) {
    return {
      eyebrow: "Mudança já programada",
      body: "Este destino já está registrado no ciclo atual.",
      cta: "Já agendado",
    };
  }

  if (pendingType === "CANCEL_AT_PERIOD_END") {
    if (cardRole === "primary") {
      return {
        eyebrow: "Recuperação principal",
        body: "Este é o caminho prioritário para reverter a saída e manter sua continuidade ativa.",
        cta: `Retomar com ${plan.name}`,
      };
    }

    if (cardRole === "recovery-upgrade") {
      return {
        eyebrow: "Alternativa premium",
        body: "Você também pode retomar sua jornada já ampliando capacidade e margem operacional.",
        cta: `Retomar com ${plan.name}`,
      };
    }

    if (cardRole === "secondary") {
      return {
        eyebrow: "Alternativa secundária",
        body: "Esta opção existe como ajuste de catálogo, mas não deve competir com a reativação principal neste momento.",
        cta: `Ver ${plan.name}`,
      };
    }

    if (kind === "cancel") {
      return {
        eyebrow: "Saída já registrada",
        body: "O cancelamento já está programado para o fechamento do ciclo.",
        cta: "Cancelamento agendado",
      };
    }
  }

  if (pendingType === "DOWNGRADE_NEXT_CYCLE" && kind === "upgrade") {
    return {
      eyebrow: "Proteção do ritmo",
      body: "Você pode substituir o downgrade agendado por mais capacidade agora.",
      cta: `Ampliar para ${plan.name}`,
    };
  }

  if (kind === "upgrade") {
    if (usagePercent >= 95) {
      return {
        eyebrow: "Evitar interrupção",
        body: "Este upgrade amplia sua margem imediatamente no momento mais crítico do ciclo.",
        cta: `Evitar interrupção com ${plan.name}`,
      };
    }

    if (usagePercent >= 80) {
      return {
        eyebrow: "Ampliar capacidade",
        body: "Seu uso está pressionando o ciclo. Este plano reduz risco e aumenta previsibilidade.",
        cta: `Ampliar para ${plan.name}`,
      };
    }

    return {
      eyebrow: "Evolução de plano",
      body: "Este plano sustenta crescimento e mais liberdade operacional na jornada narrativa.",
      cta: `Evoluir para ${plan.name}`,
    };
  }

  if (kind === "downgrade") {
    return {
      eyebrow: "Ajuste de custo",
      body: "A redução é aplicada no próximo ciclo, preservando o acesso atual até a virada, mas com menos capacidade mensal e risco de limitar sua produção se o ritmo continuar.",
      cta: `Agendar ${plan.name}`,
    };
  }

  return {
    eyebrow: "Encerrar renovação",
    body: "A assinatura segue ativa até o fim do ciclo, sem corte imediato de acesso.",
    cta: "Cancelar no fim do ciclo",
  };
}

function ConfirmationModal({
  open,
  currentPlan,
  targetPlan,
  kind,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  currentPlan: PlanItem | null;
  targetPlan: PlanItem | null;
  kind: ChangeKind;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open || !targetPlan) return null;

  const diff = buildDifferenceSummary(currentPlan, targetPlan);
  const title = getModalTitle(kind);
  const lead = getModalLead(kind);
  const supportingText = getModalSupportingText(kind);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={busy ? undefined : onCancel}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,23,42,0.55)",
        backdropFilter: "blur(6px)",
        zIndex: 1200,
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 760,
          background: "#ffffff",
          borderRadius: 24,
          border: "1px solid #e5e7eb",
          boxShadow: "0 30px 80px rgba(15,23,42,0.28)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "24px 24px 18px 24px",
            borderBottom: "1px solid #eef2f7",
            background:
              kind === "upgrade"
                ? "linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)"
                : kind === "downgrade"
                  ? "linear-gradient(180deg, #fffaf0 0%, #ffffff 100%)"
                  : "linear-gradient(180deg, #fff5f5 0%, #ffffff 100%)",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              borderRadius: 999,
              padding: "8px 12px",
              fontSize: 12,
              fontWeight: 900,
              color:
                kind === "upgrade"
                  ? "#0f172a"
                  : kind === "downgrade"
                    ? "#9a3412"
                    : "#b42318",
              background:
                kind === "upgrade"
                  ? "#eef2ff"
                  : kind === "downgrade"
                    ? "#fff7ed"
                    : "#fef2f2",
            }}
          >
            <span>💳</span>
            <span>
              {kind === "upgrade"
                ? "Upgrade"
                : kind === "downgrade"
                  ? "Downgrade"
                  : "Cancelamento"}
            </span>
          </div>

          <h2
            style={{
              margin: "14px 0 8px 0",
              fontSize: 28,
              lineHeight: 1.1,
              fontWeight: 900,
              color: "#111827",
            }}
          >
            {title}
          </h2>

          <div
            style={{
              fontSize: 16,
              fontWeight: 800,
              color:
                kind === "upgrade"
                  ? "#0f172a"
                  : kind === "downgrade"
                    ? "#9a3412"
                    : "#b42318",
            }}
          >
            {lead}
          </div>

          <div
            style={{
              marginTop: 8,
              fontSize: 14,
              lineHeight: 1.6,
              color: "#4b5563",
              maxWidth: 620,
            }}
          >
            {supportingText}
          </div>
        </div>

        <div style={{ padding: 24, display: "grid", gap: 18 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto 1fr",
              gap: 14,
              alignItems: "stretch",
            }}
          >
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 18,
                padding: 16,
                background: "#f8fafc",
              }}
            >
              <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 800 }}>
                Plano atual
              </div>
              <div style={{ marginTop: 6, fontSize: 22, fontWeight: 900, color: "#111827" }}>
                {currentPlan?.name || "Plano atual"}
              </div>
              <div style={{ marginTop: 10, fontSize: 13, color: "#475467", display: "grid", gap: 6 }}>
                <div>
                  Mensal:{" "}
                  <strong>{formatMoney(currentPlan?.price_cents || 0, currentPlan?.currency_code || "BRL")}</strong>
                </div>
                <div>
                  Por áudio: <strong>{formatSeconds(currentPlan?.max_audio_seconds || 0)}</strong>
                </div>
                <div>
                  Por mês: <strong>{formatSeconds(currentPlan?.monthly_seconds || 0)}</strong>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                placeItems: "center",
                fontSize: 28,
                fontWeight: 900,
                color: "#98a2b3",
                minWidth: 40,
              }}
            >
              →
            </div>

            <div
              style={{
                border:
                  kind === "upgrade"
                    ? "1px solid #c7d2fe"
                    : kind === "downgrade"
                      ? "1px solid #fed7aa"
                      : "1px solid #fecaca",
                borderRadius: 18,
                padding: 16,
                background:
                  kind === "upgrade"
                    ? "#f8faff"
                    : kind === "downgrade"
                      ? "#fffaf5"
                      : "#fff8f8",
              }}
            >
              <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 800 }}>
                Novo plano
              </div>
              <div style={{ marginTop: 6, fontSize: 22, fontWeight: 900, color: "#111827" }}>
                {targetPlan.name}
              </div>
              <div style={{ marginTop: 10, fontSize: 13, color: "#475467", display: "grid", gap: 6 }}>
                <div>
                  Mensal:{" "}
                  <strong>{formatMoney(targetPlan.price_cents, targetPlan.currency_code)}</strong>
                </div>
                <div>
                  Por áudio: <strong>{formatSeconds(targetPlan.max_audio_seconds)}</strong>
                </div>
                <div>
                  Por mês: <strong>{formatSeconds(targetPlan.monthly_seconds)}</strong>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              border: "1px solid #eef2f7",
              borderRadius: 18,
              padding: 18,
              background: "#ffffff",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 900, color: "#111827", marginBottom: 12 }}>
              Diferença entre os planos
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: 12,
              }}
            >
              <div
                style={{
                  border: "1px solid #eef2f7",
                  borderRadius: 14,
                  padding: 14,
                  background: "#fcfcfd",
                }}
              >
                <div style={{ fontSize: 12, color: "#667085", fontWeight: 800 }}>Valor mensal</div>
                <div style={{ marginTop: 8, fontSize: 16, fontWeight: 900, color: "#111827" }}>
                  {metricDeltaLabel(diff.price.current, diff.price.target)}{" "}
                  {formatMoney(diff.price.target, targetPlan.currency_code)}
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#667085" }}>
                  Atual: {formatMoney(diff.price.current, currentPlan?.currency_code || targetPlan.currency_code)}
                </div>
              </div>

              <div
                style={{
                  border: "1px solid #eef2f7",
                  borderRadius: 14,
                  padding: 14,
                  background: "#fcfcfd",
                }}
              >
                <div style={{ fontSize: 12, color: "#667085", fontWeight: 800 }}>Limite por áudio</div>
                <div style={{ marginTop: 8, fontSize: 16, fontWeight: 900, color: "#111827" }}>
                  {metricDeltaLabel(diff.audio.current, diff.audio.target)}{" "}
                  {formatSeconds(diff.audio.target)}
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#667085" }}>
                  Atual: {formatSeconds(diff.audio.current)}
                </div>
              </div>

              <div
                style={{
                  border: "1px solid #eef2f7",
                  borderRadius: 14,
                  padding: 14,
                  background: "#fcfcfd",
                }}
              >
                <div style={{ fontSize: 12, color: "#667085", fontWeight: 800 }}>Capacidade mensal</div>
                <div style={{ marginTop: 8, fontSize: 16, fontWeight: 900, color: "#111827" }}>
                  {metricDeltaLabel(diff.monthly.current, diff.monthly.target)}{" "}
                  {formatSeconds(diff.monthly.target)}
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#667085" }}>
                  Atual: {formatSeconds(diff.monthly.current)}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              borderRadius: 16,
              padding: 16,
              background:
                kind === "upgrade"
                  ? "#f8fafc"
                  : kind === "downgrade"
                    ? "#fffaf0"
                    : "#fff5f5",
              border:
                kind === "upgrade"
                  ? "1px solid #e5e7eb"
                  : kind === "downgrade"
                    ? "1px solid #fed7aa"
                    : "1px solid #fecaca",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 900, color: "#111827" }}>
              Impacto desta decisão
            </div>
            <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6, color: "#475467" }}>
              {kind === "upgrade" && (
                <>
                  A confirmação amplia sua capacidade agora e reforça a continuidade da experiência.
                </>
              )}
              {kind === "downgrade" && (
                <>
                  A confirmação agenda a redução para o próximo ciclo, preservando o acesso atual até a virada.
                </>
              )}
              {kind === "cancel" && (
                <>
                  A confirmação encerra a renovação futura sem ruptura abrupta do ciclo já contratado.
                </>
              )}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 12,
              paddingTop: 2,
            }}
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              style={{
                border: "1px solid #d0d5dd",
                borderRadius: 12,
                padding: "12px 16px",
                background: "#ffffff",
                color: "#344054",
                cursor: busy ? "default" : "pointer",
                fontWeight: 900,
                fontSize: 14,
                minWidth: 128,
                opacity: busy ? 0.7 : 1,
              }}
            >
              Voltar
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              style={{
                border: "none",
                borderRadius: 12,
                padding: "12px 18px",
                background:
                  kind === "upgrade"
                    ? "#111827"
                    : kind === "downgrade"
                      ? "#b54708"
                      : "#b42318",
                color: "#ffffff",
                cursor: busy ? "default" : "pointer",
                fontWeight: 900,
                fontSize: 14,
                minWidth: 190,
                opacity: busy ? 0.8 : 1,
                boxShadow: "0 10px 20px rgba(15,23,42,0.16)",
              }}
            >
              {busy ? "Processando..." : getActionLabel(kind)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlansPage() {
  const token = useMemo(() => getTokenFromStorage(), []);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionResponse["subscription"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [changingPlanCode, setChangingPlanCode] = useState<string | null>(null);
  const [cancelingPendingChange, setCancelingPendingChange] = useState(false);
  const [pendingChange, setPendingChange] = useState<PlanChangeIntent>({
    open: false,
    currentPlan: null,
    targetPlan: null,
    kind: "upgrade",
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    setError(null);

    try {
      const [plansRes, usageRes, subscriptionRes] = await Promise.all([
        authFetch("/api/plans", token, { cache: "no-store" }),
        authFetch("/api/me/usage", token, { cache: "no-store" }),
        authFetch("/api/me/subscription", token, { cache: "no-store" }),
      ]);

      if (usageRes.status === 401 || subscriptionRes.status === 401) {
        console.error("[AUTH] Token inválido ou expirado ao carregar dados da página de planos.");
      }

      const plansJson = await plansRes.json().catch(() => null);
      const usageJson = await usageRes.json().catch(() => null);

      let subscriptionJson: SubscriptionResponse | null = null;

      if (subscriptionRes.status === 404) {
        subscriptionJson = {
          ok: true,
          subscription: null,
        };
      } else {
        subscriptionJson = await subscriptionRes.json().catch(() => null);
      }

      if (plansJson?.ok) {
        setPlans(Array.isArray(plansJson.items) ? plansJson.items : []);
      } else {
        setPlans([]);
      }

      if (usageRes.ok && usageJson?.ok) {
        setUsage(usageJson);
      } else {
        setUsage(null);
      }

      if (subscriptionRes.status === 404) {
        setSubscription(null);
      } else if (subscriptionRes.ok && subscriptionJson?.ok) {
        setSubscription(subscriptionJson.subscription || null);
      } else {
        setSubscription(null);
      }
    } catch (err) {
      console.error(err);
      setError("Não foi possível carregar os planos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, [token]);

  const currentPlanCode = String(usage?.plan?.code || subscription?.current_plan_code || "").toUpperCase();

  const currentPlan = useMemo(() => {
    return plans.find((plan) => String(plan.code || "").toUpperCase() === currentPlanCode) || null;
  }, [plans, currentPlanCode]);

  const pendingSubscriptionChange = subscription?.pending_change || null;
  const pendingNextPlanCode = String(pendingSubscriptionChange?.next_plan_code || "").toUpperCase();
  const pendingType = String(pendingSubscriptionChange?.type || "").toUpperCase();
  const pendingVisual = useMemo(() => getPendingVisual(pendingType), [pendingType]);

  const usagePercent = useMemo(() => {
    const consumed = Number(usage?.usage?.consumed_seconds || 0);
    const reserved = Number(usage?.usage?.reserved_seconds || 0);
    const monthly = Number(usage?.plan?.monthly_seconds || 0);
    if (!monthly || monthly <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(((consumed + reserved) / monthly) * 100)));
  }, [usage]);

  const statusPill = useMemo(() => getStatusPill(subscription), [subscription]);
  const pendingHeadline = useMemo(() => getPendingHeadline(subscription), [subscription]);
  const pendingSupportingText = useMemo(
    () => getPendingSupportingText(subscription),
    [subscription]
  );

  const renewalDateText = useMemo(() => {
    return subscription?.current_period_end ? formatDateOnly(subscription.current_period_end) : "data indisponível";
  }, [subscription?.current_period_end]);

  const effectiveDateText = useMemo(() => {
    return pendingSubscriptionChange?.effective_at
      ? formatDateOnly(pendingSubscriptionChange.effective_at)
      : "data indisponível";
  }, [pendingSubscriptionChange?.effective_at]);

  const usageTone = useMemo(
    () => getUsageTone(usagePercent, pendingType === "CANCEL_AT_PERIOD_END"),
    [usagePercent, pendingType]
  );

  const usageNarrative = useMemo(
    () => getUsageNarrative(usagePercent, pendingType === "CANCEL_AT_PERIOD_END"),
    [usagePercent, pendingType]
  );

  const usageFooterSignal = useMemo(
    () => getUsageFooterSignal(usagePercent, pendingType === "CANCEL_AT_PERIOD_END"),
    [usagePercent, pendingType]
  );

  const recommendation = useMemo(
    () =>
      buildRevenueRecommendation({
        plans,
        currentPlan,
        usage,
        subscription,
      }),
    [plans, currentPlan, usage, subscription]
  );

  const recommendationVisual = useMemo(
    () => getRecommendationVisual(recommendation?.tone || "safe"),
    [recommendation?.tone]
  );

  const recommendationTargetPlan = useMemo(() => {
    if (!recommendation?.targetPlanCode) return null;
    return getPlanByCode(plans, recommendation.targetPlanCode);
  }, [plans, recommendation?.targetPlanCode]);

  function openPlanConfirmation(targetPlan: PlanItem) {
    const kind = getChangeKind(currentPlan, targetPlan);

    setError(null);
    setSuccess(null);

    setPendingChange({
      open: true,
      currentPlan,
      targetPlan,
      kind,
    });
  }

  function closePlanConfirmation() {
    if (changingPlanCode) return;

    setPendingChange({
      open: false,
      currentPlan: null,
      targetPlan: null,
      kind: "upgrade",
    });
  }

  async function confirmPlanChange() {
    const targetPlan = pendingChange.targetPlan;
    if (!targetPlan) return;

    if (!token) {
      setError("Sessão expirada. Faça login novamente.");
      closePlanConfirmation();
      return;
    }

    setChangingPlanCode(targetPlan.code);
    setError(null);
    setSuccess(null);

    try {
      const res = await authFetch("/api/me/subscription/change", token, {
        method: "POST",
        body: JSON.stringify({
          plan_code: targetPlan.code,
        }),
      });

      if (res.status === 401) {
        console.error("[AUTH] Token inválido ou expirado ao alterar assinatura.");
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.ok) {
        throw new Error(json?.detail || json?.error || "Falha ao alterar plano.");
      }

      const responseSubscription = json?.subscription || null;
      const responsePending = responseSubscription?.pending_change || null;
      const effectiveAtText = responsePending?.effective_at
        ? ` em ${formatDateTime(responsePending.effective_at)}`
        : "";

      if (json?.action === "UPGRADE_IMMEDIATE" || pendingChange.kind === "upgrade") {
        setSuccess(`Upgrade confirmado. Seu plano agora é ${targetPlan.name}.`);
      } else if (json?.action === "DOWNGRADE_NEXT_CYCLE" || pendingChange.kind === "downgrade") {
        setSuccess(
          `Downgrade agendado para ${targetPlan.name}${effectiveAtText}. Sua experiência atual permanece preservada até a virada do ciclo.`
        );
      } else {
        setSuccess(
          `Cancelamento agendado${effectiveAtText}. Seu acesso atual será mantido até o fim do ciclo vigente.`
        );
      }

      closePlanConfirmation();
      await loadAll();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Não foi possível alterar o plano.");
    } finally {
      setChangingPlanCode(null);
    }
  }

  async function cancelPendingSubscriptionChange(customSuccess?: string) {
    if (!token) {
      setError("Sessão expirada. Faça login novamente.");
      return;
    }

    setCancelingPendingChange(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await authFetch("/api/me/subscription/pending-change/cancel", token, {
        method: "POST",
      });

      if (res.status === 401) {
        console.error("[AUTH] Token inválido ou expirado ao cancelar mudança agendada.");
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.ok) {
        throw new Error(json?.detail || json?.error || "Falha ao cancelar mudança agendada.");
      }

      setSuccess(
        customSuccess ||
          "Mudança agendada cancelada com sucesso. Sua assinatura atual permanece preservada."
      );
      await loadAll();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Não foi possível cancelar a mudança agendada."
      );
    } finally {
      setCancelingPendingChange(false);
    }
  }

  async function reactivateCurrentPlan() {
    await cancelPendingSubscriptionChange(
      "Plano reativado com sucesso. A continuidade da sua assinatura foi preservada."
    );
  }

  function handleRecommendationAction() {
    if (!recommendation) return;

    if (recommendation.tone === "recovery" || recommendation.targetKind == null) {
      void reactivateCurrentPlan();
      return;
    }

    if (recommendationTargetPlan) {
      openPlanConfirmation(recommendationTargetPlan);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f6f7fb",
        color: "#111827",
      }}
    >
      <ConfirmationModal
        open={pendingChange.open}
        currentPlan={pendingChange.currentPlan}
        targetPlan={pendingChange.targetPlan}
        kind={pendingChange.kind}
        busy={!!changingPlanCode}
        onCancel={closePlanConfirmation}
        onConfirm={confirmPlanChange}
      />

      <div
        style={{
          width: "100%",
          maxWidth: 1040,
          margin: "0 auto",
          padding: "10px 0 26px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ marginBottom: 18 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 12px",
              borderRadius: 999,
              background: "#ffffff",
              border: "1px solid #e5e7eb",
              fontSize: 12,
              fontWeight: 900,
              color: "#111827",
              marginBottom: 12,
            }}
          >
            <span>💸</span>
            <span>Revenue Engine HDUD</span>
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: 34,
              lineHeight: 1.1,
              fontWeight: 900,
            }}
          >
            Planos HDUD
          </h1>
          <div style={{ marginTop: 8, fontSize: 14, color: "#6b7280", maxWidth: 860 }}>
            A tela agora reage ao seu momento de uso, risco de interrupção e contexto de assinatura
            para recomendar evolução, recuperação e continuidade com linguagem premium da HDUD.
          </div>
        </div>

        {usage?.ok && (
          <div
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 24,
              padding: 20,
              background: "#ffffff",
              marginBottom: 18,
              boxShadow: "0 12px 28px rgba(15,23,42,0.06)",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.35fr) minmax(320px, 0.95fr)",
                gap: 18,
                alignItems: "stretch",
              }}
            >
              <div
                style={{
                  border: "1px solid #eef2f7",
                  borderRadius: 20,
                  padding: 18,
                  background: "linear-gradient(180deg, #ffffff 0%, #fafbff 100%)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 800 }}>
                    Seu plano atual
                  </div>

                  <div
                    style={{
                      borderRadius: 999,
                      padding: "6px 10px",
                      fontSize: 11,
                      fontWeight: 900,
                      background: statusPill.bg,
                      border: `1px solid ${statusPill.border}`,
                      color: statusPill.text,
                    }}
                  >
                    {statusPill.label}
                  </div>

                  <div
                    style={{
                      borderRadius: 999,
                      padding: "6px 10px",
                      fontSize: 11,
                      fontWeight: 900,
                      background: usageTone.bg,
                      border: `1px solid ${usageTone.border}`,
                      color: usageTone.color,
                    }}
                  >
                    {usageTone.label}
                  </div>
                </div>

                <div style={{ fontSize: 24, fontWeight: 900, marginTop: 8 }}>
                  {usage.plan?.name || usage.plan?.code}
                </div>

                {currentPlan && (
                  <div
                    style={{
                      marginTop: 10,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      borderRadius: 999,
                      padding: "8px 12px",
                      background: "#eef2ff",
                      border: "1px solid #c7d2fe",
                      color: "#1e3a8a",
                      fontSize: 12,
                      fontWeight: 900,
                      width: "fit-content",
                    }}
                  >
                    <span>✦</span>
                    <span>Você está aqui</span>
                  </div>
                )}

                <div style={{ marginTop: 10, fontSize: 14, color: "#374151", lineHeight: 1.65 }}>
                  {usageNarrative}
                </div>

                <div
                  style={{
                    marginTop: 14,
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 16,
                      background: "#f8fafc",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "#667085", fontWeight: 900 }}>
                      RESTANTE NO CICLO
                    </div>
                    <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "#111827" }}>
                      {formatSeconds(usage.usage?.remaining_seconds || 0)}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "#667085" }}>
                      considerando consumo + reserva do mês
                    </div>
                  </div>

                  <div
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 16,
                      background: "#ffffff",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "#667085", fontWeight: 900 }}>
                      LIMITE POR ÁUDIO
                    </div>
                    <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "#111827" }}>
                      {formatSeconds(usage.plan?.max_audio_seconds || 0)}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "#667085" }}>
                      teto operacional por gravação
                    </div>
                  </div>

                  <div
                    style={{
                      border: "1px solid #e5e7eb",
                      borderRadius: 16,
                      background: "#ffffff",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "#667085", fontWeight: 900 }}>
                      CAPACIDADE MENSAL
                    </div>
                    <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "#111827" }}>
                      {formatSeconds(usage.plan?.monthly_seconds || 0)}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "#667085" }}>
                      espaço total do ciclo
                    </div>
                  </div>
                </div>

                {subscription?.current_period_end && (
                  <div
                    style={{
                      marginTop: 14,
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        border: "1px solid #e5e7eb",
                        borderRadius: 16,
                        background: "#f8fafc",
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#667085", fontWeight: 900 }}>
                        FECHAMENTO DO CICLO
                      </div>
                      <div style={{ marginTop: 6, fontSize: 14, color: "#111827", fontWeight: 900 }}>
                        {renewalDateText}
                      </div>
                      <div style={{ marginTop: 3, fontSize: 12, color: "#667085" }}>
                        {formatDateTime(subscription.current_period_end)}
                      </div>
                    </div>

                    {subscription.current_period_start && (
                      <div
                        style={{
                          border: "1px solid #e5e7eb",
                          borderRadius: 16,
                          background: "#ffffff",
                          padding: "12px 14px",
                        }}
                      >
                        <div style={{ fontSize: 11, color: "#667085", fontWeight: 900 }}>
                          INÍCIO DO CICLO
                        </div>
                        <div style={{ marginTop: 6, fontSize: 14, color: "#111827", fontWeight: 900 }}>
                          {formatDateOnly(subscription.current_period_start)}
                        </div>
                        <div style={{ marginTop: 3, fontSize: 12, color: "#667085" }}>
                          {formatDateTime(subscription.current_period_start)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div
                style={{
                  border: `1px solid ${recommendationVisual.border}`,
                  borderRadius: 20,
                  padding: 18,
                  background: recommendationVisual.background,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    right: -28,
                    top: -28,
                    width: 130,
                    height: 130,
                    borderRadius: "50%",
                    background: recommendationVisual.soft,
                  }}
                />

                <div style={{ position: "relative", zIndex: 1 }}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      borderRadius: 999,
                      padding: "8px 12px",
                      fontSize: 11,
                      fontWeight: 900,
                      color: recommendationVisual.accent,
                      background: "#ffffff",
                      border: `1px solid ${recommendationVisual.border}`,
                    }}
                  >
                    <span>{recommendation?.badge || "Sistema vivo"}</span>
                  </div>

                  <div
                    style={{
                      marginTop: 14,
                      fontSize: 26,
                      lineHeight: 1.1,
                      fontWeight: 900,
                      color: "#111827",
                      maxWidth: 420,
                    }}
                  >
                    {recommendation?.title || "Recomendação indisponível"}
                  </div>

                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 14,
                      lineHeight: 1.7,
                      color: "#475467",
                      maxWidth: 460,
                    }}
                  >
                    {recommendation?.body || "A HDUD avalia seu momento para orientar a melhor decisão."}
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        border: "1px solid rgba(255,255,255,0.65)",
                        borderRadius: 14,
                        padding: 12,
                        background: "#ffffff",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#667085", fontWeight: 900 }}>
                        SINAL PRINCIPAL
                      </div>
                      <div style={{ marginTop: 6, fontSize: 14, fontWeight: 900, color: "#111827" }}>
                        {recommendation?.reason || "Sem sinal crítico"}
                      </div>
                    </div>

                    <div
                      style={{
                        border: "1px solid rgba(255,255,255,0.65)",
                        borderRadius: 14,
                        padding: 12,
                        background: "#ffffff",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#667085", fontWeight: 900 }}>
                        USO DO CICLO
                      </div>
                      <div style={{ marginTop: 6, fontSize: 14, fontWeight: 900, color: "#111827" }}>
                        {usagePercent}%
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleRecommendationAction}
                      disabled={
                        cancelingPendingChange ||
                        (!!recommendationTargetPlan && changingPlanCode === recommendationTargetPlan.code)
                      }
                      style={{
                        border: recommendation?.tone === "safe" ? `1px solid ${recommendationVisual.border}` : "none",
                        borderRadius: 14,
                        padding: "12px 16px",
                        background: recommendationVisual.buttonBg,
                        color: recommendationVisual.buttonText,
                        fontWeight: 900,
                        fontSize: 14,
                        cursor:
                          cancelingPendingChange ||
                          (!!recommendationTargetPlan && changingPlanCode === recommendationTargetPlan.code)
                            ? "default"
                            : "pointer",
                        boxShadow: "0 10px 20px rgba(15,23,42,0.08)",
                      }}
                    >
                      {cancelingPendingChange
                        ? "Processando..."
                        : recommendation?.cta || "Seguir com plano atual"}
                    </button>

                    {recommendation?.targetPlanName && recommendation?.targetKind === "upgrade" && (
                      <div style={{ fontSize: 12, color: "#667085", fontWeight: 700 }}>
                        Recomendado agora: <strong>{recommendation.targetPlanName}</strong>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  marginBottom: 8,
                  fontSize: 12,
                  color: "#667085",
                  fontWeight: 800,
                }}
              >
                <span>Uso do ciclo</span>
                <span>{usagePercent}%</span>
              </div>

              <div
                style={{
                  height: 12,
                  borderRadius: 999,
                  background: "#eef2f7",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${usagePercent}%`,
                    height: "100%",
                    borderRadius: 999,
                    background:
                      usagePercent >= 95
                        ? "#ef4444"
                        : usagePercent >= 80
                          ? "#f59e0b"
                          : "#111827",
                    transition: "width 220ms ease",
                  }}
                />
              </div>

              <div
                style={{
                  marginTop: 8,
                  fontSize: 12,
                  color: pendingType === "CANCEL_AT_PERIOD_END"
                    ? "#b42318"
                    : usagePercent >= 95
                      ? "#b42318"
                      : usagePercent >= 80
                        ? "#b54708"
                        : "#667085",
                  fontWeight: 800,
                }}
              >
                {usageFooterSignal}
              </div>
            </div>
          </div>
        )}

        {subscription?.pending_change && pendingHeadline && pendingSupportingText && (
          <div
            style={{
              border: `1px solid ${pendingVisual.border}`,
              background: pendingVisual.background,
              borderRadius: 22,
              padding: 18,
              marginBottom: 18,
              boxShadow: "0 18px 36px rgba(15,23,42,0.08)",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                right: -40,
                top: -40,
                width: 140,
                height: 140,
                borderRadius: "50%",
                background: pendingVisual.soft,
                opacity: 0.9,
              }}
            />

            <div style={{ position: "relative", zIndex: 1 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 900,
                    color: pendingVisual.accent,
                    letterSpacing: 0.3,
                  }}
                >
                  {pendingVisual.title}
                </div>

                <div
                  style={{
                    borderRadius: 999,
                    padding: "8px 12px",
                    fontSize: 12,
                    fontWeight: 900,
                    background: pendingVisual.pillBg,
                    border: `1px solid ${pendingVisual.pillBorder}`,
                    color: pendingVisual.accent,
                  }}
                >
                  {pendingSubscriptionChange?.status || "PENDING"}
                </div>
              </div>

              <div
                style={{
                  fontSize: 24,
                  lineHeight: 1.15,
                  fontWeight: 900,
                  color: "#111827",
                  marginBottom: 8,
                  maxWidth: 900,
                }}
              >
                {pendingHeadline}
              </div>

              <div style={{ fontSize: 14, lineHeight: 1.7, color: "#475467", maxWidth: 920 }}>
                {pendingSupportingText}
              </div>

              <div
                style={{
                  marginTop: 14,
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    border: `1px solid ${pendingVisual.pillBorder}`,
                    background: "#ffffff",
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 11, color: pendingVisual.accent, fontWeight: 900 }}>
                    DATA EFETIVA
                  </div>
                  <div style={{ marginTop: 4, fontSize: 15, color: "#111827", fontWeight: 900 }}>
                    {effectiveDateText}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "#667085" }}>
                    {formatDateTime(pendingSubscriptionChange?.effective_at)}
                  </div>
                </div>

                <div
                  style={{
                    border: `1px solid ${pendingVisual.pillBorder}`,
                    background: "#ffffff",
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 11, color: pendingVisual.accent, fontWeight: 900 }}>
                    FECHAMENTO DO CICLO ATUAL
                  </div>
                  <div style={{ marginTop: 4, fontSize: 15, color: "#111827", fontWeight: 900 }}>
                    {renewalDateText}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "#667085" }}>
                    {subscription?.current_period_end
                      ? formatDateTime(subscription.current_period_end)
                      : "data indisponível"}
                  </div>
                </div>

                <div
                  style={{
                    border: `1px solid ${pendingVisual.pillBorder}`,
                    background: "#ffffff",
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 11, color: pendingVisual.accent, fontWeight: 900 }}>
                    IMPACTO
                  </div>
                  <div style={{ marginTop: 4, fontSize: 15, color: "#111827", fontWeight: 900 }}>
                    {pendingType === "CANCEL_AT_PERIOD_END"
                      ? "Seu acesso será interrompido ao final do ciclo"
                      : `Mudança para ${pendingSubscriptionChange?.next_plan_name || pendingSubscriptionChange?.next_plan_code || "novo plano"}`}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "#667085" }}>
                    {pendingType === "CANCEL_AT_PERIOD_END"
                      ? "Após essa data, novos conteúdos não poderão ser criados."
                      : "Você ainda pode reverter esta decisão antes da efetivação."}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 16,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                {pendingType === "CANCEL_AT_PERIOD_END" && (
                  <button
                    type="button"
                    onClick={() => void reactivateCurrentPlan()}
                    disabled={cancelingPendingChange || !!changingPlanCode}
                    style={{
                      border: "none",
                      borderRadius: 12,
                      padding: "12px 16px",
                      background: "#111827",
                      color: "#ffffff",
                      cursor:
                        cancelingPendingChange || !!changingPlanCode ? "default" : "pointer",
                      fontWeight: 900,
                      fontSize: 14,
                      minWidth: 220,
                      opacity: cancelingPendingChange ? 0.8 : 1,
                      boxShadow: "0 10px 20px rgba(15,23,42,0.12)",
                    }}
                  >
                    {cancelingPendingChange ? "Mantendo plano..." : "Manter meu plano ativo"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    void cancelPendingSubscriptionChange(
                      pendingType === "DOWNGRADE_NEXT_CYCLE"
                        ? "Downgrade cancelado. Sua capacidade atual permanece preservada."
                        : undefined
                    )
                  }
                  disabled={cancelingPendingChange || !!changingPlanCode}
                  style={{
                    border: `1px solid ${pendingVisual.buttonBorder}`,
                    borderRadius: 12,
                    padding: "12px 16px",
                    background: pendingVisual.buttonBg,
                    color: pendingVisual.buttonText,
                    cursor: cancelingPendingChange || !!changingPlanCode ? "default" : "pointer",
                    fontWeight: 900,
                    fontSize: 14,
                    minWidth: 240,
                    opacity: cancelingPendingChange ? 0.8 : 1,
                    boxShadow: "0 10px 20px rgba(15,23,42,0.06)",
                  }}
                >
                  {cancelingPendingChange
                    ? "Processando mudança..."
                    : pendingType === "CANCEL_AT_PERIOD_END"
                      ? "Cancelar saída agendada"
                      : "Cancelar mudança agendada"}
                </button>

                <div style={{ fontSize: 12, color: "#667085", fontWeight: 700 }}>
                  ID da mudança:{" "}
                  <strong>{pendingSubscriptionChange?.change_id ?? "indisponível"}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              border: "1px solid #f3bcbc",
              background: "#fff5f5",
              color: "#a31212",
              borderRadius: 12,
              padding: "10px 12px",
              fontSize: 13,
              fontWeight: 700,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              border: "1px solid #cce6d0",
              background: "#f3fff5",
              color: "#145a20",
              borderRadius: 12,
              padding: "10px 12px",
              fontSize: 13,
              fontWeight: 700,
              marginBottom: 16,
            }}
          >
            {success}
          </div>
        )}

        {loading ? (
          <div style={{ color: "#6b7280" }}>Carregando planos...</div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            {plans.map((plan) => {
              const planCodeUpper = String(plan.code || "").toUpperCase();
              const isCurrent = currentPlanCode === planCodeUpper;
              const isFeatured = !!plan.is_featured;
              const kind = getChangeKind(currentPlan, plan);
              const isBusy = changingPlanCode === plan.code;

              const isPendingTarget =
                !!pendingSubscriptionChange &&
                !!pendingNextPlanCode &&
                pendingNextPlanCode === planCodeUpper;

              const isPendingCancelCard =
                !!pendingSubscriptionChange &&
                pendingType === "CANCEL_AT_PERIOD_END" &&
                planCodeUpper === "FREE";

              const disableByPending = isPendingTarget || isPendingCancelCard;

              const momentCopy = getCardMomentCopy({
                plan,
                currentPlan,
                usagePercent,
                subscription,
                isPendingTarget,
                isPendingCancelCard,
                recommendation,
              });

              const buttonDisabled =
                isCurrent || isBusy || disableByPending || cancelingPendingChange;

              const isRecommended =
                !!recommendation?.targetPlanCode &&
                recommendation.targetPlanCode.toUpperCase() === planCodeUpper &&
                recommendation.targetKind === "upgrade";

              const cardRole = getCardRole({
                plan,
                currentPlan,
                subscription,
                recommendation,
              });

              const pendingMiniCopy =
                isPendingTarget && pendingSubscriptionChange?.effective_at
                  ? `Já agendado para ${formatDateTime(pendingSubscriptionChange.effective_at)}`
                  : isPendingCancelCard && pendingSubscriptionChange?.effective_at
                    ? `Cancelamento já agendado para ${formatDateTime(
                        pendingSubscriptionChange.effective_at
                      )}`
                    : null;

              const mutedByCancellationContext =
                pendingType === "CANCEL_AT_PERIOD_END" &&
                !isCurrent &&
                !isRecommended &&
                cardRole === "secondary";

              return (
                <div
                  key={plan.plan_id}
                  style={{
                    border: isRecommended
                      ? "2px solid #1d4ed8"
                      : isPendingTarget || isPendingCancelCard
                        ? "2px solid #0f172a"
                        : isFeatured
                          ? "2px solid #0f172a"
                          : "1px solid #e5e7eb",
                    borderRadius: 22,
                    padding: 18,
                    background: "#ffffff",
                    boxShadow: isRecommended
                      ? "0 18px 36px rgba(29,78,216,0.14)"
                      : isPendingTarget || isPendingCancelCard
                        ? "0 16px 34px rgba(15,23,42,0.12)"
                        : isFeatured
                          ? "0 14px 30px rgba(15,23,42,0.12)"
                          : "0 10px 24px rgba(15,23,42,0.06)",
                    display: "grid",
                    gap: 12,
                    position: "relative",
                    overflow: "hidden",
                    opacity: mutedByCancellationContext ? 0.86 : 1,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      right: -28,
                      top: -28,
                      width: 120,
                      height: 120,
                      borderRadius: "50%",
                      background: isRecommended ? "#eff6ff" : "#f8fafc",
                      opacity: 0.9,
                    }}
                  />

                  <div style={{ position: "relative", zIndex: 1, display: "grid", gap: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <div>
                        <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700 }}>
                          {plan.marketing_label || "Plano"}
                        </div>
                        <div style={{ fontSize: 22, fontWeight: 900 }}>{plan.name}</div>
                      </div>

                      {(isCurrent || isFeatured || isPendingTarget || isPendingCancelCard || isRecommended) && (
                        <div
                          style={{
                            alignSelf: "start",
                            borderRadius: 999,
                            padding: "6px 10px",
                            fontSize: 11,
                            fontWeight: 900,
                            background: isCurrent
                              ? "#111827"
                              : isRecommended
                                ? "#1d4ed8"
                                : isPendingTarget || isPendingCancelCard
                                  ? "#111827"
                                  : "#0f172a",
                            color: "#ffffff",
                            boxShadow: isCurrent ? "0 8px 18px rgba(15,23,42,0.16)" : "none",
                          }}
                        >
                          {isCurrent
                            ? "Você está aqui"
                            : isRecommended
                              ? "Recomendado"
                              : isPendingTarget || isPendingCancelCard
                                ? "Agendado"
                                : "Mais popular"}
                        </div>
                      )}
                    </div>

                    <div style={{ fontSize: 28, fontWeight: 900, color: "#111827" }}>
                      {formatMoney(plan.price_cents, plan.currency_code)}
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#6b7280" }}>
                        {" "}
                        /mês
                      </span>
                    </div>

                    <div style={{ fontSize: 13, color: "#4b5563", minHeight: 36 }}>
                      {plan.description_short || "Plano HDUD."}
                    </div>

                    <div
                      style={{
                        borderTop: "1px solid #eef2f7",
                        paddingTop: 12,
                        display: "grid",
                        gap: 8,
                        fontSize: 13,
                        color: "#374151",
                      }}
                    >
                      <div>
                        Por áudio: <strong>{formatSeconds(plan.max_audio_seconds)}</strong>
                      </div>
                      <div>
                        Por mês: <strong>{formatSeconds(plan.monthly_seconds)}</strong>
                      </div>
                    </div>

                    {isCurrent ? (
                      <div
                        style={{
                          borderRadius: 14,
                          padding: "12px 13px",
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          fontSize: 12,
                          lineHeight: 1.55,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 900,
                            color: "#0f172a",
                            marginBottom: 4,
                          }}
                        >
                          Plano atual
                        </div>

                        <div style={{ color: "#475467" }}>
                          Você já está no melhor plano para o seu ritmo atual nesta jornada.
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          borderRadius: 14,
                          padding: "12px 13px",
                          background:
                            isRecommended
                              ? "#eff6ff"
                              : isPendingTarget || isPendingCancelCard
                                ? "#eef2ff"
                                : kind === "upgrade"
                                  ? "#f8fafc"
                                  : kind === "downgrade"
                                    ? "#fffaf0"
                                    : "#fff5f5",
                          border:
                            isRecommended
                              ? "1px solid #bfdbfe"
                              : isPendingTarget || isPendingCancelCard
                                ? "1px solid #c7d2fe"
                                : kind === "upgrade"
                                  ? "1px solid #e5e7eb"
                                  : kind === "downgrade"
                                    ? "1px solid #fed7aa"
                                    : "1px solid #fecaca",
                          fontSize: 12,
                          lineHeight: 1.55,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 900,
                            color: isRecommended
                              ? "#1d4ed8"
                              : isPendingTarget || isPendingCancelCard
                                ? "#3730a3"
                                : kind === "upgrade"
                                  ? "#0f172a"
                                  : kind === "downgrade"
                                    ? "#9a3412"
                                    : "#b42318",
                            marginBottom: 4,
                          }}
                        >
                          {pendingMiniCopy
                            ? "Mudança agendada"
                            : isRecommended
                              ? "Recomendação automática"
                              : momentCopy.eyebrow}
                        </div>

                        <div style={{ color: "#475467" }}>
                          {pendingMiniCopy ? pendingMiniCopy : momentCopy.body}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => openPlanConfirmation(plan)}
                      disabled={buttonDisabled}
                      style={{
                        border: "none",
                        borderRadius: 14,
                        padding: "12px 14px",
                        background: isCurrent
                          ? "#e5e7eb"
                          : isPendingTarget || isPendingCancelCard
                            ? "#cbd5e1"
                            : isRecommended
                              ? "#1d4ed8"
                              : kind === "upgrade"
                                ? "#111827"
                                : kind === "downgrade"
                                  ? "#b54708"
                                  : "#b42318",
                        color:
                          isCurrent || isPendingTarget || isPendingCancelCard ? "#475467" : "#ffffff",
                        cursor: buttonDisabled ? "default" : "pointer",
                        fontWeight: 900,
                        fontSize: 13,
                        marginTop: 4,
                        opacity: isBusy ? 0.7 : 1,
                        boxShadow:
                          !buttonDisabled && isRecommended
                            ? "0 10px 20px rgba(29,78,216,0.18)"
                            : "none",
                      }}
                    >
                      {isCurrent
                        ? "Plano atual"
                        : isBusy
                          ? "Processando..."
                          : isPendingTarget || isPendingCancelCard
                            ? "Já agendado"
                            : momentCopy.cta}
                    </button>

                    {!isCurrent && (
                      <div style={{ fontSize: 11, color: "#667085", fontWeight: 700 }}>
                        {pendingType === "CANCEL_AT_PERIOD_END" && cardRole === "secondary"
                          ? "Alternativa secundária diante da reativação principal."
                          : kind === "upgrade"
                            ? "Mudança imediata de capacidade."
                            : kind === "downgrade"
                              ? "Você terá menos minutos disponíveis por mês no próximo ciclo."
                              : "Sem corte abrupto no ciclo atual."}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}