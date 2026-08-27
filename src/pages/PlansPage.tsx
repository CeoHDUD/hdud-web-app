// C:\HDUD_DATA\hdud-web-app\src\pages\PlansPage.tsx
// GO LIVE 004.9 — Identity Experience System — Plano & Uso FULL

import { useEffect, useMemo, useState } from "react";
import { IdentityPage } from "../components/identity";
import { useHdudTheme, type HdudPalette } from "../theme/ThemeProvider";
import {
  type PlanItem,
  type UsageResponse,
  type SubscriptionResponse,
  type PlanChangeIntent,
  getTokenFromStorage,
  authFetch,
  formatSeconds,
  formatMoney,
  formatDateTime,
  formatDateOnly,
  getChangeKind,
  getPendingHeadline,
  getPendingSupportingText,
  getStatusPill,
  getPendingVisual,
  getUsageTone,
  getUsageNarrative,
  getUsageFooterSignal,
  getPlanByCode,
  buildRevenueRecommendation,
  getRecommendationVisual,
  getCardRole,
  getCardMomentCopy,
  ConfirmationModal,
} from "./plans/plan-domain";

function formatCycleDate(dateInput?: string | null, subtractOneDay = false) {
  if (!dateInput) return "data indisponível";

  const raw = String(dateInput).trim();
  const isoDate = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);

  let d: Date;

  if (isoDate) {
    const [, y, m, day] = isoDate;
    d = new Date(Date.UTC(Number(y), Number(m) - 1, Number(day)));
  } else {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return "data indisponível";
    d = new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
  }

  if (subtractOneDay) {
    d.setUTCDate(d.getUTCDate() - 1);
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

type PlanFeatureUsage = {
  code?: string | null;
  name?: string | null;
  enforcement_mode?: string | null;
  value_type?: string | null;
  unit_code?: string | null;
  reset_policy?: string | null;
  bool_value?: boolean | null;
  int_value?: number | null;
  string_value?: string | null;
  consumed_value?: number | null;
  reserved_value?: number | null;
  remaining_value?: number | null;
};


function featureByCode(usage: UsageResponse | null, code: string): PlanFeatureUsage | null {
  const rows = Array.isArray((usage as any)?.features) ? ((usage as any).features as PlanFeatureUsage[]) : [];
  return rows.find((row) => String(row?.code || "").toUpperCase() === String(code || "").toUpperCase()) || null;
}

function nonNegativeNumber(value: unknown) {
  const n = Number(value || 0);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function quotaNumbers(feature: PlanFeatureUsage | null) {
  const total = nonNegativeNumber(feature?.int_value);
  const consumed = nonNegativeNumber(feature?.consumed_value);
  const reserved = nonNegativeNumber(feature?.reserved_value);
  const remaining =
    feature?.remaining_value != null
      ? nonNegativeNumber(feature.remaining_value)
      : Math.max(0, total - consumed - reserved);
  return { total, consumed, reserved, remaining };
}

type ComparisonPlanCode = "FREE" | "BASIC" | "PRO" | "PLUS" | "PREMIUM";

type ComparisonPlan = {
  code: ComparisonPlanCode;
  name: string;
  priceLabel: string;
  subtitle: string;
  accent: string;
  soft: string;
};

const COMPARISON_PLANS: ComparisonPlan[] = [
  { code: "FREE", name: "Free", priceLabel: "R$ 0", subtitle: "Para começar sua jornada", accent: "#16355f", soft: "#f8fafc" },
  { code: "BASIC", name: "Basic", priceLabel: "R$ 29,90", subtitle: "Mais espaço para sua história", accent: "#1655b8", soft: "#f3f7ff" },
  { code: "PRO", name: "Pro", priceLabel: "R$ 49,90", subtitle: "Dê forma completa ao seu legado", accent: "#24753d", soft: "#f3faf5" },
  { code: "PLUS", name: "Plus", priceLabel: "R$ 99,90", subtitle: "Exporte e compartilhe seu legado", accent: "#7c4a94", soft: "#fbf6fd" },
  { code: "PREMIUM", name: "Premium", priceLabel: "R$ 149,90", subtitle: "A experiência máxima da HDUD", accent: "#c88418", soft: "#fff9ed" },
];

const COMPARISON_ROWS: Array<{
  section?: string;
  label: string;
  values: Record<ComparisonPlanCode, string | boolean>;
}> = [
  { section: "FRANQUIAS MENSAIS (CRESCENTES)", label: "Áudio para Transcrição", values: { FREE: "5 min", BASIC: "30 min", PRO: "120 min", PLUS: "300 min", PREMIUM: "600 min" } },
  { label: "Gerações de Histórias com IA", values: { FREE: "1", BASIC: "5", PRO: "20", PLUS: "50", PREMIUM: "100" } },
  { label: "Gerações de Capítulos com IA", values: { FREE: "1", BASIC: "5", PRO: "20", PLUS: "50", PREMIUM: "100" } },
  { label: "Regenerações (Histórias/Capítulos)", values: { FREE: "1", BASIC: "5", PRO: "20", PLUS: "50", PREMIUM: "100" } },
  { label: "Tamanho Máx. por Arquivo (upload)", values: { FREE: "2 MB", BASIC: "5 MB", PRO: "10 MB", PLUS: "30 MB", PREMIUM: "50 MB" } },
  { label: "Armazenamento", values: { FREE: "Ilimitado", BASIC: "Ilimitado", PRO: "Ilimitado", PLUS: "Ilimitado", PREMIUM: "Ilimitado" } },
  { label: "Acervo de Memórias", values: { FREE: "Ilimitado", BASIC: "Ilimitado", PRO: "Ilimitado", PLUS: "Ilimitado", PREMIUM: "Ilimitado" } },
  { section: "RECURSOS & FUNCIONALIDADES", label: "Registrar Memórias (texto/áudio)", values: { FREE: true, BASIC: true, PRO: true, PLUS: true, PREMIUM: true } },
  { label: "Classificação Inteligente (MEI Local)", values: { FREE: true, BASIC: true, PRO: true, PLUS: true, PREMIUM: true } },
  { label: "Mapa da Vida (linhas do tempo)", values: { FREE: "Básico", BASIC: "Básico", PRO: "Completo", PLUS: "Completo", PREMIUM: "Completo" } },
  { label: "Mensagens & Notificações", values: { FREE: true, BASIC: true, PRO: true, PLUS: true, PREMIUM: true } },
  { label: "Conexões & Rede HDUD", values: { FREE: true, BASIC: true, PRO: true, PLUS: true, PREMIUM: true } },
  { label: "Livro / Book Assembly (montagem)", values: { FREE: false, BASIC: false, PRO: true, PLUS: true, PREMIUM: true } },
  { label: "Gerar PDF do Livro", values: { FREE: false, BASIC: false, PRO: false, PLUS: true, PREMIUM: true } },
  { label: "Temas & Layouts de Livro", values: { FREE: false, BASIC: false, PRO: "Básico", PLUS: "Avançado", PREMIUM: "Premium" } },
  { label: "Privacidade & Segurança HDUD", values: { FREE: true, BASIC: true, PRO: true, PLUS: true, PREMIUM: true } },
  { label: "Suporte", values: { FREE: "Central de Ajuda", BASIC: "Central de Ajuda", PRO: "E-mail", PLUS: "Prioritário (E-mail)", PREMIUM: "Prioritário (E-mail + Chat)" } },
];

type ComparisonTheme = {
  overlay: string;
  panel: string;
  header: string;
  headerText: string;
  headerMuted: string;
  text: string;
  muted: string;
  border: string;
  softPanel: string;
  sectionBg: string;
  sectionText: string;
  shadow: string;
};

const COMPARISON_THEMES: Record<HdudPalette, ComparisonTheme> = {
  origem: { overlay: "rgba(28,38,53,.28)", panel: "#fffdf8", header: "linear-gradient(135deg,#fffaf0,#fbf2e4)", headerText: "#10213a", headerMuted: "#5d6d82", text: "#10213a", muted: "#667085", border: "#eadbc3", softPanel: "#fffaf2", sectionBg: "#f4eadb", sectionText: "#10213a", shadow: "0 28px 90px rgba(72,57,39,.24)" },
  "jardim-vivo": { overlay: "rgba(27,54,43,.24)", panel: "#fbfff9", header: "linear-gradient(135deg,#eff9f1,#fff9ee)", headerText: "#10213a", headerMuted: "#64726a", text: "#10213a", muted: "#64726a", border: "#cfe6d5", softPanel: "#f7fcf8", sectionBg: "#e8f4eb", sectionText: "#183d2b", shadow: "0 28px 90px rgba(45,84,59,.20)" },
  editorial: { overlay: "rgba(44,38,34,.24)", panel: "#fffdf9", header: "linear-gradient(135deg,#f8f1e9,#fffdf9)", headerText: "#171c27", headerMuted: "#6b6b70", text: "#171c27", muted: "#6b6b70", border: "#e3d6ca", softPanel: "#fffaf6", sectionBg: "#f2e8df", sectionText: "#252525", shadow: "0 28px 90px rgba(70,57,48,.18)" },
  aurora: { overlay: "rgba(61,49,91,.22)", panel: "#fbf9ff", header: "linear-gradient(135deg,#f3edff,#fffaff)", headerText: "#17182b", headerMuted: "#6e687b", text: "#17182b", muted: "#6e687b", border: "#ddd0ff", softPanel: "#fdfbff", sectionBg: "#eee7ff", sectionText: "#342a55", shadow: "0 28px 90px rgba(72,54,111,.20)" },
  terra: { overlay: "rgba(75,45,33,.22)", panel: "#fffaf6", header: "linear-gradient(135deg,#fbece3,#fff8f1)", headerText: "#201915", headerMuted: "#74665f", text: "#201915", muted: "#74665f", border: "#edcabc", softPanel: "#fff8f3", sectionBg: "#f6e3d9", sectionText: "#4b3025", shadow: "0 28px 90px rgba(91,55,39,.20)" },
  noturno: { overlay: "rgba(2,10,22,.80)", panel: "#0b2139", header: "linear-gradient(135deg,#172b3f,#0b2139)", headerText: "#f5f1e8", headerMuted: "#aab5c1", text: "#f5f1e8", muted: "#aab5c1", border: "#29435e", softPanel: "#102943", sectionBg: "#172f49", sectionText: "#d8aa4d", shadow: "0 30px 90px rgba(0,0,0,.48)" },
};

function ComparisonValue({ value, textColor }: { value: string | boolean; textColor: string }) {
  if (typeof value === "boolean") {
    return (
      <span
        aria-label={value ? "Incluído" : "Não incluído"}
        style={{
          display: "inline-grid",
          placeItems: "center",
          width: 20,
          height: 20,
          borderRadius: "50%",
          background: value ? "#198b49" : "#dc3028",
          color: "#ffffff",
          fontSize: 12,
          fontWeight: 950,
          lineHeight: 1,
        }}
      >
        {value ? "✓" : "×"}
      </span>
    );
  }
  return <strong style={{ color: textColor, fontSize: 10.8, fontWeight: 850 }}>{value}</strong>;
}

function PlansComparisonModal({
  open,
  currentPlanCode,
  plans,
  onClose,
  onSelectPlan,
}: {
  open: boolean;
  currentPlanCode: string;
  plans: PlanItem[];
  onClose: () => void;
  onSelectPlan: (plan: PlanItem) => void;
}) {
  const { palette } = useHdudTheme();
  const theme = COMPARISON_THEMES[palette];
  const isNight = palette === "noturno";

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const planBackground = (plan: ComparisonPlan) =>
    isNight
      ? `color-mix(in srgb, ${plan.accent} 20%, ${theme.panel})`
      : `linear-gradient(180deg, ${plan.soft} 0%, color-mix(in srgb, ${plan.soft} 72%, ${theme.panel}) 100%)`;

  const planCellBackground = (plan: ComparisonPlan) =>
    isNight
      ? `color-mix(in srgb, ${plan.accent} 10%, ${theme.panel})`
      : `color-mix(in srgb, ${plan.soft} 70%, ${theme.panel})`;

  const columnTemplate = "300px repeat(5, minmax(145px, 1fr))";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Comparativo dos planos HDUD"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: theme.overlay,
        backdropFilter: "blur(5px)",
        padding: "28px 36px",
        boxSizing: "border-box",
        overflow: "auto",
        display: "grid",
        placeItems: "center",
      }}
    >
      <div
        onMouseDown={(event) => event.stopPropagation()}
        style={{
          width: "min(1660px, calc(100vw - 72px))",
          minWidth: 1120,
          maxHeight: "calc(100vh - 56px)",
          overflow: "auto",
          boxSizing: "border-box",
          borderRadius: 18,
          background: theme.panel,
          border: `1px solid ${theme.border}`,
          boxShadow: theme.shadow,
          color: theme.text,
          fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <div
          style={{
            width: "100%",
            overflow: "hidden",
            borderRadius: 18,
            background: theme.panel,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: columnTemplate,
              borderBottom: `1px solid ${theme.border}`,
            }}
          >
            <div
              style={{
                minHeight: 118,
                padding: "14px 30px",
                background: theme.softPanel,
                display: "flex",
                alignItems: "center",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                <div aria-label="HDUD" style={{ width: 34, height: 34, flexShrink: 0, display: "grid", placeItems: "center", color: isNight ? theme.headerText : "#0b4f87" }}>
                  <span aria-hidden="true" style={{ display: "inline-block", width: 29, height: 29, border: "3px solid currentColor", borderRadius: "50%", boxSizing: "border-box", position: "relative" }}>
                    <span style={{ position: "absolute", inset: 5, border: "3px solid currentColor", borderRadius: "50%" }} />
                    <span style={{ position: "absolute", width: 8, height: 3, right: -5, top: 12, background: "currentColor", borderRadius: 999 }} />
                  </span>
                </div>
                <div style={{ width: 1, height: 40, background: theme.border, flexShrink: 0 }} />
                <div style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 26, lineHeight: 1, fontWeight: 800, color: theme.headerText, whiteSpace: "nowrap" }}>Planos</div>
              </div>
            </div>

            {COMPARISON_PLANS.map((plan) => {
              const isCurrent = currentPlanCode === plan.code;
              return (
                <div key={plan.code} style={{ minHeight: 118, padding: "13px 9px 10px", textAlign: "center", background: planBackground(plan), color: isNight ? theme.headerText : theme.text, borderTop: "none", borderLeft: `1px solid ${theme.border}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
                  <div style={{ fontSize: 16.5, fontWeight: 950, textTransform: "uppercase", color: isNight ? theme.headerText : plan.accent }}>{plan.name}</div>
                  <div style={{ marginTop: 8, fontSize: 11.8, lineHeight: 1.3, minHeight: 31, maxWidth: 182, fontWeight: 760 }}>
                    {plan.code === "FREE" ? "Comece sua história" : plan.code === "PRO" ? "Construa seu livro" : plan.code === "PLUS" ? "Exporte seu legado" : plan.code === "PREMIUM" ? "Experiência completa HDUD" : plan.subtitle}
                  </div>
                  {plan.code === "BASIC" && <div style={{ marginTop: 6, borderRadius: 999, padding: "4px 12px", background: plan.accent, color: "#fff", fontSize: 10.5, fontWeight: 900 }}>Menos de R$ 1 por dia</div>}
                  {isCurrent && <div style={{ marginTop: 6, borderRadius: 999, padding: "3px 11px", border: `1px solid ${plan.accent}`, color: isNight ? theme.headerText : plan.accent, fontSize: 10, fontWeight: 900 }}>SEU PLANO</div>}
                </div>
              );
            })}
          </div>

          {COMPARISON_ROWS.map((row, index) => (
            <div key={`${row.label}-${index}`}>
              {row.section && <div style={{ padding: "3px 20px", background: theme.sectionBg, color: theme.sectionText, fontSize: 10.5, fontWeight: 950, letterSpacing: 0.28, borderBottom: `1px solid ${theme.border}` }}>{row.section}</div>}
              <div style={{ display: "grid", gridTemplateColumns: columnTemplate, borderBottom: `1px solid ${theme.border}` }}>
                <div style={{ minHeight: 23, padding: "3px 20px", fontSize: 10.8, lineHeight: 1.2, fontWeight: 760, color: theme.text, background: theme.panel, display: "flex", alignItems: "center", boxSizing: "border-box" }}>{row.label}</div>
                {COMPARISON_PLANS.map((plan) => <div key={plan.code} style={{ minHeight: 23, padding: "2px 8px", textAlign: "center", background: planCellBackground(plan), borderLeft: `1px solid ${theme.border}`, display: "grid", placeItems: "center", boxSizing: "border-box" }}><ComparisonValue value={row.values[plan.code]} textColor={isNight ? theme.headerText : theme.text} /></div>)}
              </div>
            </div>
          ))}

          <div style={{ display: "grid", gridTemplateColumns: columnTemplate, borderTop: `1px solid ${theme.border}` }}>
            <div style={{ padding: "6px 20px 7px", background: theme.softPanel, color: theme.text }}>
              <div style={{ fontSize: 11.5, fontWeight: 950 }}>VALOR MENSAL</div>
              <div style={{ marginTop: 2, fontSize: 10, color: theme.muted }}>Cancele quando quiser.</div>
            </div>
            {COMPARISON_PLANS.map((plan) => {
              const livePlan = plans.find((item) => String(item.code || "").toUpperCase() === plan.code) || null;
              const isCurrent = currentPlanCode === plan.code;
              return (
                <div key={plan.code} style={{ padding: "5px 12px 7px", textAlign: "center", background: planCellBackground(plan), borderLeft: `1px solid ${theme.border}` }}>
                  <div style={{ fontSize: 18.5, fontWeight: 950, color: isNight ? theme.headerText : plan.accent }}>{plan.priceLabel}</div>
                  <button type="button" disabled={isCurrent || !livePlan} onClick={() => { if (!livePlan) return; onClose(); onSelectPlan(livePlan); }} style={{ marginTop: 4, width: "100%", border: isCurrent ? `1px solid ${theme.border}` : "none", borderRadius: 10, padding: "5px 8px", background: isCurrent ? theme.softPanel : plan.accent, color: isCurrent ? theme.muted : "#ffffff", fontWeight: 900, fontSize: 10.5, cursor: isCurrent || !livePlan ? "default" : "pointer", opacity: !livePlan ? 0.5 : 1 }}>
                    {isCurrent ? "Plano atual" : livePlan ? plan.code === "FREE" ? "Usar plano Free" : `Escolher ${plan.name}` : "Indisponível"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ width: "100%", padding: "9px 18px 10px", borderTop: `1px solid ${theme.border}`, textAlign: "center", color: theme.muted, fontSize: 9.5, boxSizing: "border-box", background: theme.panel }}>
          As franquias mensais não acumulam. Ao virar o ciclo, o saldo zera e uma nova franquia mensal é liberada.
        </div>
      </div>
    </div>
  );
}


export default function PlansPage() {
  const token = useMemo(() => getTokenFromStorage(), []);
  const [comparisonOpen, setComparisonOpen] = useState(false);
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
        setPlans(
          Array.isArray(plansJson.items)
            ? plansJson.items.filter((plan: PlanItem) => {
                const code = String(plan?.code || "").trim().toUpperCase();
                const name = String(plan?.name || "").trim().toUpperCase();
                return code !== "INTERNAL" && code !== "INTERNAL_PLAN" && name !== "INTERNAL PLAN";
              })
            : []
        );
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

  const monthlyQuotaSnapshot = useMemo(() => {
    const audioFeature = featureByCode(usage, "AUDIO_TRANSCRIPTION_SECONDS");
    const storyFeature = featureByCode(usage, "STORY_AI_GENERATION_COUNT");
    const chapterFeature = featureByCode(usage, "CHAPTER_AI_GENERATION_COUNT");
    const regenerationFeature = featureByCode(usage, "AI_REGENERATION_COUNT");

    const audio = quotaNumbers(audioFeature);
    const story = quotaNumbers(storyFeature);
    const chapter = quotaNumbers(chapterFeature);
    const regeneration = quotaNumbers(regenerationFeature);

    // Compatibilidade com o contrato legado de áudio enquanto o backend
    // continua retornando o primeiro resultset histórico.
    if (!audio.total) {
      audio.total = nonNegativeNumber(usage?.plan?.monthly_seconds);
      audio.consumed = nonNegativeNumber(usage?.usage?.consumed_seconds);
      audio.reserved = nonNegativeNumber(usage?.usage?.reserved_seconds);
      audio.remaining = nonNegativeNumber(usage?.usage?.remaining_seconds);
    }

    return { audio, story, chapter, regeneration };
  }, [usage]);



  const statusPill = useMemo(() => getStatusPill(subscription), [subscription]);
  const pendingHeadline = useMemo(() => getPendingHeadline(subscription), [subscription]);
  const pendingSupportingText = useMemo(
    () => getPendingSupportingText(subscription),
    [subscription]
  );

  const renewalDateText = useMemo(() => {
    return subscription?.current_period_end
      ? formatCycleDate(subscription.current_period_end, true)
      : "data indisponível";
  }, [subscription?.current_period_end]);

  const cycleStartDateText = useMemo(() => {
    return subscription?.current_period_start
      ? formatCycleDate(subscription.current_period_start)
      : "data indisponível";
  }, [subscription?.current_period_start]);

  const effectiveDateText = useMemo(() => {
    return pendingSubscriptionChange?.effective_at
      ? formatDateOnly(pendingSubscriptionChange.effective_at)
      : "data indisponível";
  }, [pendingSubscriptionChange?.effective_at]);

  const shouldShowCycleDates = !!subscription?.current_period_end;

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
    <IdentityPage
      className="hdud-plans-hes-page"
      style={{
        minHeight: "100vh",
        width: "100%",
        color: "var(--hdud-text)",
        background:
          "radial-gradient(920px 420px at 8% 0%, color-mix(in srgb, var(--hdud-accent-bg) 74%, transparent) 0%, transparent 58%), radial-gradient(760px 360px at 100% 2%, color-mix(in srgb, var(--hdud-warn-bg) 40%, transparent) 0%, transparent 66%), var(--hdud-bg)",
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

      <PlansComparisonModal
        open={comparisonOpen}
        currentPlanCode={currentPlanCode}
        plans={plans}
        onClose={() => setComparisonOpen(false)}
        onSelectPlan={openPlanConfirmation}
      />

      <div
        style={{
          width: "100%",
          maxWidth: 1120,
          margin: "0 auto",
          padding: "10px 0 32px",
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 30,
            border: "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 96%, transparent), color-mix(in srgb, var(--hdud-surface-2) 98%, transparent))",
            boxShadow:
              "0 26px 78px color-mix(in srgb, var(--hdud-shadow-2) 20%, transparent), inset 0 1px 0 rgba(255,255,255,0.26)",
            padding: 12,
            marginBottom: 18,
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background:
                "radial-gradient(680px 260px at 14% 0%, color-mix(in srgb, var(--hdud-accent-bg) 70%, transparent), transparent 72%), radial-gradient(560px 220px at 92% 4%, color-mix(in srgb, var(--hdud-warn-bg) 48%, transparent), transparent 76%)",
              opacity: 0.92,
            }}
          />
          <div style={{ position: "relative", zIndex: 1 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 12px",
              borderRadius: 999,
              background: "color-mix(in srgb, var(--hdud-accent-bg) 88%, transparent)",
              border: "1px solid var(--hdud-accent-border)",
              fontSize: 12,
              fontWeight: 950,
              color: "var(--hdud-text)",
              marginBottom: 12,
            }}
          >
            <span>✦</span>
            <span>Plano & Uso</span>
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: 34,
              lineHeight: 1.1,
              fontWeight: 900,
            }}
          >
            Plano & Uso
          </h1>
          <div style={{ marginTop: 10, fontSize: 15, lineHeight: 1.65, color: "var(--hdud-muted)", maxWidth: 860, fontWeight: 650 }}>
            A HDUD acompanha sua capacidade de voz, seu ciclo atual e os sinais de continuidade para proteger o ritmo da sua história.
          </div>
          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              onClick={() => setComparisonOpen(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                border: "1px solid var(--hdud-border)",
                borderRadius: 14,
                padding: "11px 15px",
                background: "var(--hdud-surface)",
                color: "var(--hdud-text)",
                fontSize: 13,
                fontWeight: 900,
                cursor: "pointer",
                boxShadow: "0 8px 20px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent)",
              }}
            >
              <span aria-hidden="true">◫</span>
              Veja nossos planos
            </button>
          </div>
          </div>
        </div>



        {usage?.ok && (
          <div
            style={{
              border: "1px solid var(--hdud-border)",
              borderRadius: 24,
              padding: 20,
              background: "var(--hdud-surface)",
              marginBottom: 18,
              boxShadow: "0 18px 48px color-mix(in srgb, var(--hdud-shadow-2) 12%, transparent)",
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
                  border: "1px solid color-mix(in srgb, var(--hdud-border) 84%, transparent)",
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
                  <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 800 }}>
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
                      border: "1px solid var(--hdud-border)",
                      borderRadius: 16,
                      background: "var(--hdud-surface-2)",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 }}>
                      RESTANTE NO CICLO
                    </div>
                    <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "var(--hdud-text)" }}>
                      {formatSeconds(usage.usage?.remaining_seconds || 0)}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "var(--hdud-muted)" }}>
                      considerando consumo + reserva do mês
                    </div>
                  </div>

                  <div
                    style={{
                      border: "1px solid var(--hdud-border)",
                      borderRadius: 16,
                      background: "var(--hdud-surface)",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 }}>
                      LIMITE POR ÁUDIO
                    </div>
                    <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "var(--hdud-text)" }}>
                      {formatSeconds(usage.plan?.max_audio_seconds || 0)}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "var(--hdud-muted)" }}>
                      teto operacional por gravação
                    </div>
                  </div>

                  <div
                    style={{
                      border: "1px solid var(--hdud-border)",
                      borderRadius: 16,
                      background: "var(--hdud-surface)",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 }}>
                      CAPACIDADE MENSAL
                    </div>
                    <div style={{ marginTop: 6, fontSize: 18, fontWeight: 900, color: "var(--hdud-text)" }}>
                      {formatSeconds(usage.plan?.monthly_seconds || 0)}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "var(--hdud-muted)" }}>
                      espaço total do ciclo
                    </div>
                  </div>
                </div>

                {shouldShowCycleDates && (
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
                        border: "1px solid var(--hdud-border)",
                        borderRadius: 16,
                        background: "var(--hdud-surface-2)",
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 }}>
                        FECHAMENTO DO CICLO
                      </div>
                      <div style={{ marginTop: 6, fontSize: 14, color: "var(--hdud-text)", fontWeight: 900 }}>
                        {renewalDateText}
                      </div>
                    </div>

                    {subscription.current_period_start && (
                      <div
                        style={{
                          border: "1px solid var(--hdud-border)",
                          borderRadius: 16,
                          background: "var(--hdud-surface)",
                          padding: "12px 14px",
                        }}
                      >
                        <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 }}>
                          INÍCIO DO CICLO
                        </div>
                        <div style={{ marginTop: 6, fontSize: 14, color: "var(--hdud-text)", fontWeight: 900 }}>
                          {cycleStartDateText}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div
                  style={{
                    marginTop: 14,
                    borderTop: "1px solid var(--hdud-border)",
                    paddingTop: 14,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      alignItems: "baseline",
                      marginBottom: 10,
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 950, letterSpacing: 0.18 }}>
                      FRANQUIAS MENSAIS
                    </div>
                    <div style={{ fontSize: 11, color: "var(--hdud-muted)" }}>
                      renovadas a cada ciclo · não acumulativas
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                      gap: 10,
                    }}
                  >
                    {[
                      {
                        key: "audio",
                        label: "Áudio / transcrição",
                        total: monthlyQuotaSnapshot.audio.total,
                        consumed: monthlyQuotaSnapshot.audio.consumed + monthlyQuotaSnapshot.audio.reserved,
                        remaining: monthlyQuotaSnapshot.audio.remaining,
                        formatter: (value: number) => formatSeconds(value),
                      },
                      {
                        key: "story",
                        label: "Histórias com IA",
                        total: monthlyQuotaSnapshot.story.total,
                        consumed: monthlyQuotaSnapshot.story.consumed + monthlyQuotaSnapshot.story.reserved,
                        remaining: monthlyQuotaSnapshot.story.remaining,
                        formatter: (value: number) => String(Math.round(value)),
                      },
                      {
                        key: "chapter",
                        label: "Capítulos com IA",
                        total: monthlyQuotaSnapshot.chapter.total,
                        consumed: monthlyQuotaSnapshot.chapter.consumed + monthlyQuotaSnapshot.chapter.reserved,
                        remaining: monthlyQuotaSnapshot.chapter.remaining,
                        formatter: (value: number) => String(Math.round(value)),
                      },
                      {
                        key: "regeneration",
                        label: "Regenerações",
                        total: monthlyQuotaSnapshot.regeneration.total,
                        consumed: monthlyQuotaSnapshot.regeneration.consumed + monthlyQuotaSnapshot.regeneration.reserved,
                        remaining: monthlyQuotaSnapshot.regeneration.remaining,
                        formatter: (value: number) => String(Math.round(value)),
                      },
                    ].map((item) => {
                      const pct = item.total > 0 ? Math.max(0, Math.min(100, Math.round((item.consumed / item.total) * 100))) : 0;
                      return (
                        <div
                          key={item.key}
                          style={{
                            border: "1px solid var(--hdud-border)",
                            borderRadius: 14,
                            background: "var(--hdud-surface)",
                            padding: "11px 12px",
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 10.5,
                              lineHeight: 1.25,
                              color: "var(--hdud-muted)",
                              fontWeight: 900,
                              minHeight: 27,
                            }}
                          >
                            {item.label.toUpperCase()}
                          </div>
                          <div style={{ marginTop: 4, display: "flex", alignItems: "baseline", gap: 5, minWidth: 0 }}>
                            <strong style={{ fontSize: 18, color: "var(--hdud-text)", whiteSpace: "nowrap" }}>
                              {item.formatter(item.remaining)}
                            </strong>
                            <span style={{ fontSize: 10.5, color: "var(--hdud-muted)", whiteSpace: "nowrap" }}>
                              restante
                            </span>
                          </div>
                          <div style={{ marginTop: 5, fontSize: 10.5, color: "var(--hdud-muted)" }}>
                            {item.formatter(item.consumed)} usados · {item.formatter(item.total)} / mês
                          </div>
                          <div
                            aria-label={`${pct}% utilizado`}
                            style={{
                              marginTop: 8,
                              height: 5,
                              borderRadius: 999,
                              overflow: "hidden",
                              background: "var(--hdud-surface-2)",
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: "100%",
                                borderRadius: 999,
                                background:
                                  pct >= 90
                                    ? "#b42318"
                                    : pct >= 75
                                      ? "#b7791f"
                                      : "#2f7d4c",
                                transition: "width .2s ease",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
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
                      background: "var(--hdud-surface)",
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
                      color: "var(--hdud-text)",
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
                      color: "var(--hdud-muted)",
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
                        background: "var(--hdud-surface)",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 }}>
                        SINAL PRINCIPAL
                      </div>
                      <div style={{ marginTop: 6, fontSize: 14, fontWeight: 900, color: "var(--hdud-text)" }}>
                        {recommendation?.reason || "Sem sinal crítico"}
                      </div>
                    </div>

                    <div
                      style={{
                        border: "1px solid rgba(255,255,255,0.65)",
                        borderRadius: 14,
                        padding: 12,
                        background: "var(--hdud-surface)",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 }}>
                        USO DO CICLO
                      </div>
                      <div style={{ marginTop: 6, fontSize: 14, fontWeight: 900, color: "var(--hdud-text)" }}>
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
                      <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 700 }}>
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
                  color: "var(--hdud-muted)",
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
                  background: "color-mix(in srgb, var(--hdud-border) 48%, transparent)",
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
              boxShadow: "0 22px 58px color-mix(in srgb, var(--hdud-shadow-2) 14%, transparent)",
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
                  color: "var(--hdud-text)",
                  marginBottom: 8,
                  maxWidth: 900,
                }}
              >
                {pendingHeadline}
              </div>

              <div style={{ fontSize: 14, lineHeight: 1.7, color: "var(--hdud-muted)", maxWidth: 920 }}>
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
                    background: "var(--hdud-surface)",
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 11, color: pendingVisual.accent, fontWeight: 900 }}>
                    DATA EFETIVA
                  </div>
                  <div style={{ marginTop: 4, fontSize: 15, color: "var(--hdud-text)", fontWeight: 900 }}>
                    {effectiveDateText}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "var(--hdud-muted)" }}>
                    {formatDateTime(pendingSubscriptionChange?.effective_at)}
                  </div>
                </div>

                <div
                  style={{
                    border: `1px solid ${pendingVisual.pillBorder}`,
                    background: "var(--hdud-surface)",
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 11, color: pendingVisual.accent, fontWeight: 900 }}>
                    FECHAMENTO DO CICLO ATUAL
                  </div>
                  <div style={{ marginTop: 4, fontSize: 15, color: "var(--hdud-text)", fontWeight: 900 }}>
                    {renewalDateText}
                  </div>
                </div>

                <div
                  style={{
                    border: `1px solid ${pendingVisual.pillBorder}`,
                    background: "var(--hdud-surface)",
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 11, color: pendingVisual.accent, fontWeight: 900 }}>
                    IMPACTO
                  </div>
                  <div style={{ marginTop: 4, fontSize: 15, color: "var(--hdud-text)", fontWeight: 900 }}>
                    {pendingType === "CANCEL_AT_PERIOD_END"
                      ? "Seu acesso será interrompido ao final do ciclo"
                      : `Mudança para ${pendingSubscriptionChange?.next_plan_name || pendingSubscriptionChange?.next_plan_code || "novo plano"}`}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 12, color: "var(--hdud-muted)" }}>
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

                <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 700 }}>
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
          <div style={{ color: "var(--hdud-muted)" }}>Carregando planos...</div>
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
                    background: "var(--hdud-surface)",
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
                        <div style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 700 }}>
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

                    <div style={{ fontSize: 28, fontWeight: 900, color: "var(--hdud-text)" }}>
                      {formatMoney(plan.price_cents, plan.currency_code)}
                      <span style={{ fontSize: 13, fontWeight: 700, color: "var(--hdud-muted)" }}>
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
                          background: "var(--hdud-surface-2)",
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

                        <div style={{ color: "var(--hdud-muted)" }}>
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

                        <div style={{ color: "var(--hdud-muted)" }}>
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
                      <div style={{ fontSize: 11, color: "var(--hdud-muted)", fontWeight: 700 }}>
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
    </IdentityPage>
  );
}
