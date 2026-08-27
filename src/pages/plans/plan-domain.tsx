// C:\HDUD_DATA\hdud-web-app\src\pages\PlansPage.tsx
// GO LIVE 004.8 — HES Account/Auth Completion — Plano & Uso FULL


export type PlanItem = {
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
  ai_policy?: {
    monthly_external_ai_budget_usd: number | null;
    warning_pct: number;
    critical_pct: number;
    block_pct: number;
    hard_stop: boolean;
    allow_overage: boolean;
    overage_mode: string;
  } | null;
};

export type UsageResponse = {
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

export type SubscriptionPendingChange = {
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

export type SubscriptionResponse = {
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

export type ChangeKind = "upgrade" | "downgrade" | "cancel";

export type PlanChangeIntent = {
  open: boolean;
  currentPlan: PlanItem | null;
  targetPlan: PlanItem | null;
  kind: ChangeKind;
};

export type RevenueRecommendation = {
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

export function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

export function authFetch(url: string, token?: string | null, options: RequestInit = {}) {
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

export function formatSeconds(sec: number) {
  if (!sec || sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m} min`;
  return `${m}m ${s}s`;
}

export function formatMoney(priceCents: number, currencyCode = "BRL") {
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

export function formatDateTime(dateInput?: string | null) {
  if (!dateInput) return "data indisponível";

  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "data indisponível";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(d);
}

export function formatDateOnly(dateInput?: string | null) {
  if (!dateInput) return "data indisponível";

  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "data indisponível";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
  }).format(d);
}


export function planRank(plan: PlanItem | null | undefined) {
  if (!plan) return 0;

  const price = Number(plan.price_cents || 0);
  const monthly = Number(plan.monthly_seconds || 0);
  const perAudio = Number(plan.max_audio_seconds || 0);

  return price * 1000000 + monthly * 1000 + perAudio;
}

export function getChangeKind(currentPlan: PlanItem | null, targetPlan: PlanItem | null): ChangeKind {
  if (!targetPlan) return "upgrade";

  const targetCode = String(targetPlan.code || "").trim().toUpperCase();
  if (["FREE", "CANCEL", "CANCELLED", "CANCELED"].includes(targetCode)) {
    return "cancel";
  }

  return planRank(targetPlan) >= planRank(currentPlan) ? "upgrade" : "downgrade";
}

export function getModalTitle(kind: ChangeKind) {
  if (kind === "upgrade") return "Confirmar evolução de plano";
  if (kind === "downgrade") return "Confirmar downgrade de plano";
  return "Confirmar cancelamento";
}

export function getModalLead(kind: ChangeKind) {
  if (kind === "upgrade") {
    return "Seu acesso será ampliado imediatamente.";
  }
  if (kind === "downgrade") {
    return "Seu plano será reduzido no próximo ciclo.";
  }
  return "Seu acesso atual será mantido até o fim do ciclo vigente.";
}

export function getModalSupportingText(kind: ChangeKind) {
  if (kind === "upgrade") {
    return "Ao confirmar, a HDUD amplia sua capacidade agora para manter seu ritmo narrativo sem interrupções.";
  }
  if (kind === "downgrade") {
    return "Ao confirmar, a HDUD agenda a redução com previsibilidade. Seu ciclo atual segue preservado até a virada.";
  }
  return "Ao confirmar, a renovação futura é encerrada, mas seu acesso permanece disponível até o fechamento do período atual.";
}

export function getActionLabel(kind: ChangeKind) {
  if (kind === "upgrade") return "Confirmar upgrade";
  if (kind === "downgrade") return "Confirmar downgrade";
  return "Confirmar cancelamento";
}

export function metricDeltaLabel(currentValue: number, targetValue: number) {
  if (targetValue > currentValue) return "↑";
  if (targetValue < currentValue) return "↓";
  return "•";
}

export function buildDifferenceSummary(currentPlan: PlanItem | null, targetPlan: PlanItem | null) {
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

export function getPendingHeadline(subscription: SubscriptionResponse["subscription"]) {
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

export function getPendingSupportingText(subscription: SubscriptionResponse["subscription"]) {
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

export function getStatusPill(subscription: SubscriptionResponse["subscription"]) {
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

export function getPendingVisual(pendingType: string) {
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

export function getUsageTone(usagePercent: number, hasPendingCancellation: boolean) {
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

export function getUsageNarrative(usagePercent: number, hasPendingCancellation: boolean) {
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

export function getUsageFooterSignal(usagePercent: number, hasPendingCancellation: boolean) {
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

export function getNextHigherPlan(currentPlan: PlanItem | null, plans: PlanItem[]) {
  if (!currentPlan) return null;

  const sorted = [...plans].sort((a, b) => planRank(a) - planRank(b));
  const currentRank = planRank(currentPlan);

  return sorted.find((plan) => planRank(plan) > currentRank) || null;
}

export function getPlanByCode(plans: PlanItem[], code?: string | null) {
  const planCode = String(code || "").toUpperCase();
  if (!planCode) return null;
  return plans.find((plan) => String(plan.code || "").toUpperCase() === planCode) || null;
}

export function buildRevenueRecommendation(params: {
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

export function getRecommendationVisual(tone: RevenueRecommendation["tone"]) {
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

export function getCardRole(params: {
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

export function getCardMomentCopy(params: {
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

export function ConfirmationModal({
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
          background: "var(--hdud-surface)",
          borderRadius: 24,
          border: "1px solid var(--hdud-border)",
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
              color: "var(--hdud-text)",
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
                border: "1px solid var(--hdud-border)",
                borderRadius: 18,
                padding: 16,
                background: "var(--hdud-surface-2)",
              }}
            >
              <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 800 }}>
                Plano atual
              </div>
              <div style={{ marginTop: 6, fontSize: 22, fontWeight: 900, color: "var(--hdud-text)" }}>
                {currentPlan?.name || "Plano atual"}
              </div>
              <div style={{ marginTop: 10, fontSize: 13, color: "var(--hdud-muted)", display: "grid", gap: 6 }}>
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
              <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 800 }}>
                Novo plano
              </div>
              <div style={{ marginTop: 6, fontSize: 22, fontWeight: 900, color: "var(--hdud-text)" }}>
                {targetPlan.name}
              </div>
              <div style={{ marginTop: 10, fontSize: 13, color: "var(--hdud-muted)", display: "grid", gap: 6 }}>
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
              border: "1px solid color-mix(in srgb, var(--hdud-border) 84%, transparent)",
              borderRadius: 18,
              padding: 18,
              background: "var(--hdud-surface)",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 900, color: "var(--hdud-text)", marginBottom: 12 }}>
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
                  border: "1px solid color-mix(in srgb, var(--hdud-border) 84%, transparent)",
                  borderRadius: 14,
                  padding: 14,
                  background: "color-mix(in srgb, var(--hdud-surface-2) 90%, transparent)",
                }}
              >
                <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 800 }}>Valor mensal</div>
                <div style={{ marginTop: 8, fontSize: 16, fontWeight: 900, color: "var(--hdud-text)" }}>
                  {metricDeltaLabel(diff.price.current, diff.price.target)}{" "}
                  {formatMoney(diff.price.target, targetPlan.currency_code)}
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "var(--hdud-muted)" }}>
                  Atual: {formatMoney(diff.price.current, currentPlan?.currency_code || targetPlan.currency_code)}
                </div>
              </div>

              <div
                style={{
                  border: "1px solid color-mix(in srgb, var(--hdud-border) 84%, transparent)",
                  borderRadius: 14,
                  padding: 14,
                  background: "color-mix(in srgb, var(--hdud-surface-2) 90%, transparent)",
                }}
              >
                <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 800 }}>Limite por áudio</div>
                <div style={{ marginTop: 8, fontSize: 16, fontWeight: 900, color: "var(--hdud-text)" }}>
                  {metricDeltaLabel(diff.audio.current, diff.audio.target)}{" "}
                  {formatSeconds(diff.audio.target)}
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "var(--hdud-muted)" }}>
                  Atual: {formatSeconds(diff.audio.current)}
                </div>
              </div>

              <div
                style={{
                  border: "1px solid color-mix(in srgb, var(--hdud-border) 84%, transparent)",
                  borderRadius: 14,
                  padding: 14,
                  background: "color-mix(in srgb, var(--hdud-surface-2) 90%, transparent)",
                }}
              >
                <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 800 }}>Capacidade mensal</div>
                <div style={{ marginTop: 8, fontSize: 16, fontWeight: 900, color: "var(--hdud-text)" }}>
                  {metricDeltaLabel(diff.monthly.current, diff.monthly.target)}{" "}
                  {formatSeconds(diff.monthly.target)}
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "var(--hdud-muted)" }}>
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
            <div style={{ fontSize: 13, fontWeight: 900, color: "var(--hdud-text)" }}>
              Impacto desta decisão
            </div>
            <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.6, color: "var(--hdud-muted)" }}>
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
                background: "var(--hdud-surface)",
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
