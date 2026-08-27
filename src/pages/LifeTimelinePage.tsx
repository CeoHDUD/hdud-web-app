// C:\HDUD_DATA\hdud-web-app\src\pages\LifeTimelinePage.tsx

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

function useIsWide(minWidth = 1180) {
  const [wide, setWide] = React.useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia(`(min-width: ${minWidth}px)`).matches;
  });

  React.useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${minWidth}px)`);
    const onChange = () => setWide(mq.matches);
    onChange();

    if ((mq as any).addEventListener) {
      (mq as any).addEventListener("change", onChange);
    } else {
      (mq as any).addListener(onChange);
    }

    return () => {
      if ((mq as any).removeEventListener) {
        (mq as any).removeEventListener("change", onChange);
      } else {
        (mq as any).removeListener(onChange);
      }
    };
  }, [minWidth]);

  return wide;
}

type Tone = "origin" | "turning" | "affection" | "creation";

type TimelineSource = {
  id: string;
  type: "memory" | "chapter" | "book";
  title: string;
  href?: string;
  relation?: string;
  score?: number;
};

type TimelineMoment = {
  id: string;
  year: string;
  eyebrow: string;
  title: string;
  text: string;
  tone: Tone;
  gravity?: "hero" | "major" | "normal" | "orbital";
  isTurningPoint: boolean;
  isIrreversible: boolean;
  causalityReason: string;
  evidence: string[];
  reverberations: string[];
  memories: TimelineSource[];
  chapters: TimelineSource[];
  books: TimelineSource[];
  signals: string[];
};

type TimelineEra = {
  id: string;
  period: string;
  title: string;
  subtitle: string;
  continuity: string;
  tone: Tone;
  startYear?: number | null;
  endYear?: number | null;
  moments: TimelineMoment[];
  signals: string[];
};

type SelectedNode = {
  era: TimelineEra;
  moment: TimelineMoment;
};

type ApiTimelineItem = {
  id?: string | number;
  type?: string;
  source_id?: string | number;
  year?: number | string;
  title?: string;
  note?: string;
  date?: string;
  memory_id?: number | string | null;
  chapter_id?: number | string | null;
  narrative_line_label?: string;
  entity_key?: string;
  meta?: {
    nav?: string | null;
    chapter_nav?: string | null;
    memory_id?: number | string | null;
    chapter_id?: number | string | null;
    resolved_chapter_title?: string | null;
    chapter_title?: string | null;
    chapter_relation?: string | null;
    editorial_score?: number;
    significance_score?: number;
    emotional_weight?: number;
    source_mode?: string | null;
    narrative_line_label?: string | null;
    book_id?: number | string | null;
    book_title?: string | null;
    book_nav?: string | null;
  };
};

function safeNav(v?: string | null) {
  const s = String(v || "").trim();
  if (!s || s === "/") return undefined;
  return s;
}

function asNumber(v: unknown) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function idFromNav(nav?: string | null, kind?: "memory" | "chapter") {
  const s = safeNav(nav);
  if (!s) return null;

  const pattern =
    kind === "chapter" ? /\/chapters\/(\d+)/i : /\/memories\/(\d+)/i;

  const match = s.match(pattern);
  return match?.[1] ? asNumber(match[1]) : null;
}

function yearFromDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return String(d.getFullYear());
}

function yearNumber(value?: string | number | null) {
  const raw = String(value || "").trim();
  if (!raw || raw.toLowerCase() === "agora") return null;
  const match = raw.match(/(19|20)\d{2}/);
  return match?.[0] ? Number(match[0]) : null;
}

function humanPeriod(start?: number | null, end?: number | null) {
  if (start && end) return `${start} → ${end}`;
  if (start && !end) return `${start} → Atual`;
  return "Tempo narrativo";
}

const LIFE_ERA_DEFS: Array<Omit<TimelineEra, "moments"> & { min?: number; max?: number }> = [
  {
    id: "formation",
    period: "Formação",
    title: "A vida começa a formar seus primeiros padrões.",
    subtitle: "A fase onde origem, repertório e primeiras escolhas constroem a base autobiográfica.",
    continuity: "Esta era organiza os primeiros sinais de identidade, autonomia e pertencimento.",
    tone: "origin",
    startYear: null,
    endYear: 1999,
    max: 1999,
    signals: ["origem", "formação", "primeiros padrões"],
  },
  {
    id: "construction",
    period: "Construção",
    title: "A trajetória começa a ganhar estrutura.",
    subtitle: "Escolhas profissionais, vínculos e responsabilidades começam a criar direção.",
    continuity: "Esta era conecta trabalho, amadurecimento e compromissos que passam a sustentar o caminho.",
    tone: "turning",
    startYear: 2000,
    endYear: 2014,
    min: 2000,
    max: 2014,
    signals: ["carreira", "direção", "responsabilidade"],
  },
  {
    id: "consolidation",
    period: "Consolidação",
    title: "A vida revela o que permaneceu.",
    subtitle: "Afetos, carreira e identidade entram em uma fase de densidade e permanência.",
    continuity: "Esta era mostra quais vínculos e decisões atravessaram o tempo e continuaram produzindo sentido.",
    tone: "affection",
    startYear: 2015,
    endYear: 2023,
    min: 2015,
    max: 2023,
    signals: ["permanência", "afetos", "densidade"],
  },
  {
    id: "legacy",
    period: "Ruptura e Legado",
    title: "A vida deixa de ser apenas vivida e começa a ser organizada.",
    subtitle: "Travessias, reconstruções e criação passam a converter experiência em legado.",
    continuity: "Esta era conecta eventos irreversíveis, consciência de finitude e a construção da HDUD.",
    tone: "creation",
    startYear: 2024,
    endYear: null,
    min: 2024,
    signals: ["ruptura", "legado", "HDUD"],
  },
];

function resolveEraDefinition(moment: TimelineMoment) {
  const y = yearNumber(moment.year);
  if (y == null) return LIFE_ERA_DEFS[LIFE_ERA_DEFS.length - 1];
  return (
    LIFE_ERA_DEFS.find((era) => {
      const minOk = era.min == null || y >= era.min;
      const maxOk = era.max == null || y <= era.max;
      return minOk && maxOk;
    }) || LIFE_ERA_DEFS[LIFE_ERA_DEFS.length - 1]
  );
}

function compactText(value: unknown, fallback: string, max = 190) {
  const s = String(value || "").replace(/\s+/g, " ").trim() || fallback;
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function toneTokens(tone: Tone) {
  switch (tone) {
    case "turning":
      return {
        accent: "#b45309",
        soft: "rgba(180,83,9,0.08)",
        border: "rgba(180,83,9,0.18)",
      };
    case "affection":
      return {
        accent: "#be185d",
        soft: "rgba(190,24,93,0.08)",
        border: "rgba(190,24,93,0.18)",
      };
    case "creation":
      return {
        accent: "#6d28d9",
        soft: "rgba(109,40,217,0.08)",
        border: "rgba(109,40,217,0.18)",
      };
    case "origin":
    default:
      return {
        accent: "#4f46e5",
        soft: "rgba(79,70,229,0.08)",
        border: "rgba(79,70,229,0.18)",
      };
  }
}

function resolveTone(item: ApiTimelineItem): Tone {
  const text = `${item.entity_key || ""} ${item.narrative_line_label || ""} ${
    item.title || ""
  } ${item.note || ""}`.toLowerCase();

  if (
    text.includes("bruna") ||
    text.includes("família") ||
    text.includes("familia") ||
    text.includes("afeto") ||
    text.includes("parceria") ||
    text.includes("casamento") ||
    text.includes("pai")
  ) {
    return "affection";
  }

  if (
    text.includes("hdud") ||
    text.includes("produto") ||
    text.includes("capítulo") ||
    text.includes("capitulo") ||
    text.includes("criação")
  ) {
    return "creation";
  }

  if (
    text.includes("mudança") ||
    text.includes("mudanca") ||
    text.includes("travessia") ||
    text.includes("turning") ||
    text.includes("acidente")
  ) {
    return "turning";
  }

  return "origin";
}

function resolveGravity(
  item: ApiTimelineItem,
): "hero" | "major" | "normal" | "orbital" {
  const text = `${item.title || ""} ${item.note || ""} ${
    item.entity_key || ""
  } ${item.narrative_line_label || ""}`.toLowerCase();

  if (
    text.includes("hdud") ||
    text.includes("casamento") ||
    text.includes("pai") ||
    text.includes("filho") ||
    text.includes("acidente") ||
    text.includes("reconstrução") ||
    text.includes("reconstrucao") ||
    text.includes("noite que tudo começou") ||
    text.includes("tudo começou")
  ) {
    return "hero";
  }

  if (
    text.includes("amor") ||
    text.includes("família") ||
    text.includes("familia") ||
    text.includes("carreira") ||
    text.includes("mudança") ||
    text.includes("mudanca") ||
    text.includes("bruna") ||
    text.includes("permanência") ||
    text.includes("permanencia")
  ) {
    return "major";
  }

  if (
    text.includes("amizade") ||
    text.includes("trabalho") ||
    text.includes("lembrança") ||
    text.includes("lembranca")
  ) {
    return "orbital";
  }

  return "normal";
}

function resolveTurningPoint(item: ApiTimelineItem, gravity: TimelineMoment["gravity"]) {
  const text = `${item.title || ""} ${item.note || ""} ${item.entity_key || ""} ${
    item.narrative_line_label || ""
  }`.toLowerCase();

  const score = Number(item.meta?.significance_score ?? item.meta?.editorial_score ?? 0);

  return (
    gravity === "hero" ||
    score >= 80 ||
    text.includes("turning") ||
    text.includes("virada") ||
    text.includes("ruptura") ||
    text.includes("irrevers") ||
    text.includes("nascimento") ||
    text.includes("filho") ||
    text.includes("casamento") ||
    text.includes("cirurgia") ||
    text.includes("acidente") ||
    text.includes("reconstrução") ||
    text.includes("reconstrucao") ||
    text.includes("hdud")
  );
}

function resolveIrreversible(item: ApiTimelineItem, isTurningPoint: boolean) {
  const text = `${item.title || ""} ${item.note || ""} ${item.entity_key || ""} ${
    item.narrative_line_label || ""
  }`.toLowerCase();

  return (
    isTurningPoint &&
    (text.includes("irrevers") ||
      text.includes("nascimento") ||
      text.includes("filho") ||
      text.includes("casamento") ||
      text.includes("morte") ||
      text.includes("perda") ||
      text.includes("cirurgia") ||
      text.includes("acidente") ||
      text.includes("hdud"))
  );
}

function resolveCausalityReason(item: ApiTimelineItem, isTurningPoint: boolean) {
  const label = item.narrative_line_label || item.meta?.narrative_line_label;
  if (isTurningPoint) {
    return "Este ponto altera o rumo da trajetória e passa a reorganizar eventos posteriores.";
  }
  if (label) return `Este evento reforça a linha narrativa: ${label}.`;
  return "Este evento mantém continuidade com os sinais narrativos próximos na timeline.";
}

function normalizeMoment(item: ApiTimelineItem): TimelineMoment {
  const tone = resolveTone(item);
  const gravity = resolveGravity(item);
  const type = String(item.type || "").toLowerCase();

  const memoryId =
    asNumber(item.memory_id) ||
    asNumber(item.meta?.memory_id) ||
    (type === "memory" ? asNumber(item.source_id) : null) ||
    idFromNav(item.meta?.nav, "memory");

  const chapterId =
    asNumber(item.chapter_id) ||
    asNumber(item.meta?.chapter_id) ||
    (type === "chapter" ? asNumber(item.source_id) : null) ||
    idFromNav(item.meta?.chapter_nav, "chapter");

  const memoryHref = memoryId ? `/memories/${memoryId}` : safeNav(item.meta?.nav);

  const chapterHref = chapterId
    ? `/chapters?openChapterId=${chapterId}`
    : safeNav(item.meta?.chapter_nav);

  const score = item.meta?.editorial_score;
  const title = compactText(item.title, "Continuidade autobiográfica", 90);
  const note = compactText(
    item.note,
    "Este ponto representa um eixo narrativo identificado pela timeline.",
    220
  );

  const sourceMode = item.meta?.source_mode || "timeline";
  const entity =
    item.entity_key ||
    `${type || "event"}:${item.source_id || memoryId || chapterId || title}`;

  const label =
    item.narrative_line_label ||
    item.meta?.narrative_line_label ||
    "Continuidade";

  return {
    id: String(item.id || item.source_id || entity || `${title}-${Math.random()}`),
    year: String(item.year || yearFromDate(item.date) || "Agora"),
    eyebrow: label,
    title,
    text: note,
    tone,
    gravity,
    isTurningPoint: resolveTurningPoint(item, gravity),
    isIrreversible: resolveIrreversible(item, resolveTurningPoint(item, gravity)),
    causalityReason: resolveCausalityReason(item, resolveTurningPoint(item, gravity)),
    evidence: [
      `Fonte retornada pelo runtime: ${sourceMode}.`,
      entity ? `Entidade narrativa: ${entity}.` : "Entidade narrativa detectada.",
      score != null ? `Score editorial: ${score}.` : "Score editorial não informado.",
    ],
    reverberations: [
      "Este nó conecta a leitura da timeline com uma fonte real.",
      "A evidência permite sair da interpretação e abrir o conteúdo original.",
      "A continuidade autobiográfica passa a ser navegável.",
    ],
    memories: memoryId
      ? [
          {
            id: String(memoryId),
            type: "memory",
            title,
            href: memoryHref,
            relation: item.meta?.chapter_relation || "memória vinculada ao nó",
            score,
          },
        ]
      : [],
    chapters:
      chapterId || item.meta?.resolved_chapter_title || item.meta?.chapter_title
        ? [
            {
              id: String(chapterId || `chapter-${title}`),
              type: "chapter",
              title:
                item.meta?.resolved_chapter_title ||
                item.meta?.chapter_title ||
                `Capítulo #${chapterId}`,
              href: chapterHref,
              relation: item.meta?.chapter_relation || "capítulo relacionado ao nó",
              score,
            },
          ]
        : [],
    books:
      item.meta?.book_id || item.meta?.book_title || item.meta?.book_nav
        ? [
            {
              id: String(item.meta?.book_id || `book-${title}`),
              type: "book",
              title: item.meta?.book_title || "Livro em construção",
              href: safeNav(item.meta?.book_nav) || (item.meta?.book_id ? `/books/${item.meta.book_id}` : undefined),
              relation: "livro relacionado ao arco narrativo",
              score,
            },
          ]
        : [],
    signals: [
      isFinite(Number(item.meta?.significance_score))
        ? `significância ${item.meta?.significance_score}`
        : entity || "continuidade",
      sourceMode,
      label,
    ],
  };
}

function Pill({ label, active }: { label: string; active?: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        width: "fit-content",
        padding: "10px 14px",
        borderRadius: 999,
        border: active
          ? "1px solid rgba(79,70,229,0.22)"
          : "1px solid rgba(15,23,42,0.08)",
        background: active ? "rgba(79,70,229,0.08)" : "rgba(255,255,255,0.82)",
        backdropFilter: "blur(10px)",
        fontSize: 11,
        fontWeight: 900,
        whiteSpace: "nowrap",
        maxWidth: "100%",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
    >
      {label}
    </span>
  );
}

function Surface({ children, height }: { children: React.ReactNode; height?: number }) {
  return (
    <section
      className="hdud-life-surface"
      style={{
        position: "relative",
        overflow: "hidden",
        minHeight: height || 280,
        borderRadius: 32,
        border: "1px solid rgba(15,23,42,0.07)",
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.985) 0%, rgba(248,250,252,0.955) 100%)",
        boxShadow: "0 30px 110px rgba(15,23,42,0.06)",
      }}
    >
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at top right, rgba(79,70,229,0.045), transparent 36%)",
          pointerEvents: "none",
        }}
      />
      <div style={{ position: "relative", zIndex: 2 }}>{children}</div>
    </section>
  );
}

function SectionLabel({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <div
        style={{
          fontSize: 11,
          fontWeight: 950,
          letterSpacing: 1.25,
          textTransform: "uppercase",
          opacity: 0.66,
        }}
      >
        {title}
      </div>

      <div
        style={{
          marginTop: 10,
          fontSize: 15,
          lineHeight: 1.72,
          opacity: 0.8,
          fontWeight: 700,
          maxWidth: 760,
        }}
      >
        {subtitle}
      </div>
    </>
  );
}

function gravityStyles(
  gravity?: TimelineMoment["gravity"],
) {
  // Gravidade deve criar hierarquia, não estourar layout.
  // Mantém os cards elegantes e respirando, sem repetir textos longos dentro do card.
  switch (gravity) {
    case "hero":
      return {
        minHeight: 218,
        title: 28,
        spacing: 22,
        scale: 1,
      };

    case "major":
      return {
        minHeight: 202,
        title: 26,
        spacing: 21,
        scale: 1,
      };

    case "orbital":
      return {
        minHeight: 176,
        title: 22,
        spacing: 20,
        scale: 1,
      };

    case "normal":
    default:
      return {
        minHeight: 188,
        title: 24,
        spacing: 21,
        scale: 1,
      };
  }
}

function MomentCard({
  moment,
  onOpen,
  active,
  dimmed,
}: {
  moment: TimelineMoment;
  onOpen: () => void;
  active?: boolean;
  dimmed?: boolean;
}) {
  const tone = toneTokens(moment.tone);
  const gravity = gravityStyles(moment.gravity);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="hdud-life-node-button"
      style={{
        appearance: "none",
        width: "100%",
        minHeight: gravity.minHeight,
        textAlign: "left",
        borderRadius: 30,
        padding: gravity.spacing,
        border: active
          ? `1px solid ${tone.border}`
          : "1px solid rgba(15,23,42,0.07)",
        background: active ? tone.soft : "rgba(255,255,255,0.84)",
        boxShadow: active
          ? `0 24px 70px rgba(15,23,42,0.10), 0 0 0 8px ${tone.soft}`
          : "0 18px 48px rgba(15,23,42,0.045)",
        cursor: "pointer",
        color: "inherit",
        opacity: dimmed ? 0.42 : 1,
        transform: active ? "translateY(-2px)" : `scale(${gravity.scale})`,
        transition: "all .28s ease",
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(120deg, transparent, rgba(255,255,255,0.18), transparent)",
          animation: "hdudNarrativeFlow 6s linear infinite",
          pointerEvents: "none",
        }}
      />

      {moment.gravity === "hero" && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            width: 240,
            height: 240,
            top: -100,
            right: -80,
            borderRadius: 999,
            background: tone.accent,
            opacity: 0.08,
            filter: "blur(50px)",
            pointerEvents: "none",
          }}
        />
      )}

      <div style={{ position: "relative", zIndex: 2 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            color: tone.accent,
            fontSize: 11,
            fontWeight: 950,
            letterSpacing: 0.85,
            textTransform: "uppercase",
          }}
        >
          <span>{moment.year}</span>
          <span style={{ opacity: 0.36 }}>—</span>
          <span>{moment.eyebrow}</span>

          {moment.isTurningPoint && (
            <span
              style={{
                padding: "5px 8px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.76)",
                border: "1px solid rgba(255,255,255,0.5)",
                fontSize: 10,
              }}
            >
              Turning Point
            </span>
          )}

          {moment.isIrreversible && (
            <span
              style={{
                padding: "5px 8px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.76)",
                border: "1px solid rgba(255,255,255,0.5)",
                fontSize: 10,
              }}
            >
              Irreversível
            </span>
          )}
        </div>

        <div
          style={{
            marginTop: 18,
            fontSize: gravity.title,
            lineHeight: 1.04,
            fontWeight: 1000,
            letterSpacing: -1.35,
            maxWidth: 560,
            wordBreak: "normal",
            overflowWrap: "break-word",
          }}
        >
          {moment.title}
        </div>

        <div
          style={{
            marginTop: 18,
            fontSize: 14,
            lineHeight: 1.85,
            fontWeight: 700,
            opacity: 0.74,
            maxWidth: 560,
          }}
        >
          {moment.text}
        </div>

        <div style={{ marginTop: 22, display: "flex", gap: 10, flexWrap: "wrap" }}>
          {moment.signals.slice(0, 3).map((signal, i) => (
            <Pill key={`${moment.id}-${signal}`} label={signal} active={i === 0} />
          ))}
        </div>

        <div
          style={{
            marginTop: 22,
            fontSize: 11,
            fontWeight: 950,
            letterSpacing: 0.8,
            textTransform: "uppercase",
            color: tone.accent,
            opacity: 0.82,
          }}
        >
          Abrir evidências →
        </div>
      </div>
    </button>
  );
}

function EraMap({ eras }: { eras: TimelineEra[] }) {
  return (
    <Surface height={260}>
      <div style={{ padding: 34 }}>
        <SectionLabel
          title="Mapa de Eras"
          subtitle="Eras reais da vida organizam a leitura emocional por tempo, virada e consequência."
        />

        <div
          className="hdud-life-era-map-grid"
          style={{
            marginTop: 30,
            display: "grid",
            gridTemplateColumns: "repeat(4,minmax(0,1fr))",
            gap: 16,
          }}
        >
          {eras.map((era, index) => {
            const tone = toneTokens(era.tone);

            return (
              <div
                key={era.id}
                style={{
                  position: "relative",
                  borderRadius: 24,
                  padding: 22,
                  minHeight: 150,
                  border: `1px solid ${tone.border}`,
                  background:
                    "linear-gradient(180deg, rgba(255,255,255,0.86), rgba(255,255,255,0.64))",
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 4,
                    borderRadius: 999,
                    background: tone.accent,
                    opacity: 0.9,
                  }}
                />

                <div
                  style={{
                    marginTop: 20,
                    fontSize: 12,
                    fontWeight: 950,
                    letterSpacing: 1,
                    textTransform: "uppercase",
                    color: tone.accent,
                  }}
                >
                  {String(index + 1).padStart(2, "0")} · {humanPeriod(era.startYear, era.endYear)}
                </div>

                <div
                  style={{
                    marginTop: 12,
                    fontSize: 19,
                    lineHeight: 1.18,
                    letterSpacing: -0.8,
                    fontWeight: 1000,
                  }}
                >
                  {era.period}
                </div>

                <div
                  style={{
                    marginTop: 14,
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <Pill label={`${era.moments.length} eventos`} />
                  <Pill label={`${era.moments.filter((x) => x.isTurningPoint).length} viradas`} active />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Surface>
  );
}

function EcgTimeline({
  eras,
  activeMomentId,
  onOpenMoment,
}: {
  eras: TimelineEra[];
  activeMomentId?: string | null;
  onOpenMoment: (era: TimelineEra, moment: TimelineMoment) => void;
}) {
  const nodes = eras.flatMap((era) => era.moments.map((moment) => ({ era, moment }))).slice(0, 18);
  if (!nodes.length) return null;

  return (
    <Surface height={300}>
      <div style={{ padding: 34 }}>
        <SectionLabel
          title="Linha de Pulso"
          subtitle="A timeline deixa de ser uma lista e passa a mostrar o pulso autobiográfico: eventos, viradas e pontos irreversíveis."
        />

        <div
          style={{
            marginTop: 34,
            overflowX: "auto",
            padding: "22px 4px 18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", minWidth: 760 }}>
            {nodes.map(({ era, moment }, index) => {
              const tone = toneTokens(moment.tone);
              const active = activeMomentId === moment.id;

              return (
                <React.Fragment key={`${era.id}-${moment.id}`}>
                  <button
                    type="button"
                    onClick={() => onOpenMoment(era, moment)}
                    style={{
                      width: moment.isTurningPoint ? 34 : 22,
                      height: moment.isTurningPoint ? 34 : 22,
                      borderRadius: 999,
                      border: `2px solid ${tone.accent}`,
                      background: moment.isTurningPoint ? tone.accent : "white",
                      boxShadow: active
                        ? `0 0 0 12px ${tone.soft}, 0 0 34px ${tone.accent}`
                        : moment.isTurningPoint
                          ? `0 0 0 8px ${tone.soft}`
                          : `0 0 0 5px ${tone.soft}`,
                      cursor: "pointer",
                      flex: "0 0 auto",
                    }}
                    aria-label={`Abrir ${moment.title}`}
                  />

                  {index < nodes.length - 1 && (
                    <div
                      aria-hidden
                      style={{
                        position: "relative",
                        flex: "0 0 92px",
                        height: 42,
                        margin: "0 8px",
                      }}
                    >
                      <svg
                        width="100%"
                        height="42"
                        viewBox="0 0 92 42"
                        preserveAspectRatio="none"
                        style={{ display: "block" }}
                      >
                        <path
                          d="M0 22 L24 22 L34 8 L48 34 L62 22 L92 22"
                          fill="none"
                          stroke="rgba(79,70,229,0.34)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </Surface>
  );
}

function CausalityChain({
  eras,
  onOpenMoment,
}: {
  eras: TimelineEra[];
  onOpenMoment: (era: TimelineEra, moment: TimelineMoment) => void;
}) {
  const chain = eras
    .flatMap((era) => era.moments.map((moment) => ({ era, moment })))
    .filter(({ moment }) => moment.isTurningPoint || moment.isIrreversible)
    .slice(0, 5);

  if (chain.length < 2) return null;

  return (
    <Surface height={320}>
      <div style={{ padding: 34 }}>
        <SectionLabel
          title="Causalidade"
          subtitle="Os grandes pontos da vida começam a formar uma sequência de consequência: o que mudou, o que permaneceu e o que nasceu depois."
        />

        <div style={{ marginTop: 30, display: "grid", gap: 14 }}>
          {chain.map(({ era, moment }, index) => {
            const tone = toneTokens(moment.tone);
            return (
              <React.Fragment key={`cause-${moment.id}`}>
                <button
                  type="button"
                  onClick={() => onOpenMoment(era, moment)}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "auto minmax(0,1fr)",
                    gap: 16,
                    alignItems: "center",
                    borderRadius: 24,
                    border: `1px solid ${tone.border}`,
                    background: tone.soft,
                    padding: 18,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 999,
                      background: tone.accent,
                      boxShadow: `0 0 0 8px ${tone.soft}`,
                    }}
                  />
                  <div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 950,
                        letterSpacing: 1,
                        textTransform: "uppercase",
                        color: tone.accent,
                      }}
                    >
                      {moment.year} · {moment.isIrreversible ? "Evento irreversível" : "Turning point"}
                    </div>
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: 20,
                        lineHeight: 1.15,
                        fontWeight: 1000,
                        letterSpacing: -0.8,
                      }}
                    >
                      {moment.title}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.6, fontWeight: 750, opacity: 0.72 }}>
                      {moment.causalityReason}
                    </div>
                  </div>
                </button>

                {index < chain.length - 1 && (
                  <div
                    style={{
                      paddingLeft: 27,
                      fontSize: 22,
                      fontWeight: 1000,
                      color: "rgba(79,70,229,0.55)",
                    }}
                  >
                    ↓
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </Surface>
  );
}

function NarrativeConnectionFlow({
  eras,
  activeMomentId,
}: {
  eras: TimelineEra[];
  activeMomentId?: string | null;
}) {
  const moments = eras.flatMap((x) => x.moments).slice(0, 12);
  const heroMoments = moments.filter((x) => x.gravity === "hero");

  if (!moments.length) return null;

  return (
    <Surface height={250}>
      <div style={{ padding: 34, position: "relative", overflow: "hidden" }}>
        <SectionLabel
          title="Fluxo Narrativo"
          subtitle="A trajetória começa a revelar continuidade visual entre eventos, memórias e capítulos."
        />

        {heroMoments.length > 0 && (
          <div
            style={{
              marginTop: 18,
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {heroMoments.slice(0, 4).map((moment) => (
              <Pill key={moment.id} label={`Turning Point · ${moment.title}`} active />
            ))}
          </div>
        )}

        <div
          style={{
            marginTop: 42,
            display: "flex",
            alignItems: "flex-start",
            overflowX: "auto",
            padding: "0 2px 12px",
          }}
        >
          {moments.map((moment, index) => {
            const tone = toneTokens(moment.tone);
            const active = activeMomentId === moment.id;
            const dimmed = !!activeMomentId && !active;

            return (
              <React.Fragment key={moment.id}>
                <div
                  style={{
                    minWidth: 210,
                    opacity: dimmed ? 0.42 : 1,
                    transform: active ? "scale(1.035)" : "scale(1)",
                    transition: "all .28s ease",
                  }}
                >
                  <div
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 999,
                      background: tone.accent,
                      boxShadow: active
                        ? `0 0 0 12px ${tone.soft}, 0 0 38px ${tone.accent}`
                        : `0 0 0 6px ${tone.soft}`,
                    }}
                  />

                  <div
                    style={{
                      marginTop: 22,
                      fontSize: 12,
                      fontWeight: 950,
                      letterSpacing: 1,
                      textTransform: "uppercase",
                      color: tone.accent,
                    }}
                  >
                    {moment.year}
                  </div>

                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 19,
                      lineHeight: 1.12,
                      letterSpacing: -0.9,
                      fontWeight: 1000,
                      maxWidth: 170,
                    }}
                  >
                    {moment.title}
                  </div>

                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12,
                      lineHeight: 1.6,
                      opacity: 0.64,
                      fontWeight: 700,
                      maxWidth: 170,
                    }}
                  >
                    {moment.eyebrow}
                  </div>
                </div>

                {index < moments.length - 1 && (
                  <div
                    style={{
                      flex: "0 0 110px",
                      height: 2,
                      marginTop: 8,
                      background:
                        "linear-gradient(90deg, rgba(79,70,229,0.36), rgba(79,70,229,0.08))",
                      overflow: "hidden",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "40%",
                        background:
                          "linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)",
                        animation: "hdudFlow 2.8s linear infinite",
                      }}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </Surface>
  );
}

function EraSection({
  era,
  index,
  onOpenMoment,
  activeMomentId,
}: {
  era: TimelineEra;
  index: number;
  onOpenMoment: (moment: TimelineMoment) => void;
  activeMomentId?: string | null;
}) {
  const tone = toneTokens(era.tone);
  const reverse = index % 2 === 1;
  const visibleMoments = era.moments.slice(0, 3);

  return (
    <Surface>
      <div
        className="hdud-life-era-section-grid"
        style={{
          padding: 34,
          display: "grid",
          gridTemplateColumns: "minmax(0,0.95fr) minmax(0,1.05fr)",
          gap: 30,
          alignItems: "start",
        }}
      >
        <div style={{ order: reverse ? 2 : 1 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "9px 12px",
              borderRadius: 999,
              border: `1px solid ${tone.border}`,
              background: tone.soft,
              color: tone.accent,
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: 1,
              textTransform: "uppercase",
            }}
          >
            {era.period} · {humanPeriod(era.startYear, era.endYear)}
          </div>

          <div
            style={{
              marginTop: 26,
              fontSize: 40,
              lineHeight: 0.98,
              letterSpacing: -2.5,
              fontWeight: 1000,
              maxWidth: 480,
            }}
          >
            {era.title}
          </div>

          <div
            style={{
              marginTop: 22,
              maxWidth: 500,
              fontSize: 16,
              lineHeight: 1.86,
              opacity: 0.76,
              fontWeight: 700,
            }}
          >
            {era.subtitle}
          </div>

          <div
            style={{
              marginTop: 26,
              borderRadius: 24,
              padding: 20,
              border: "1px solid rgba(15,23,42,0.07)",
              background: "rgba(255,255,255,0.72)",
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 950,
                letterSpacing: 1,
                textTransform: "uppercase",
                opacity: 0.62,
              }}
            >
              Continuidade narrativa
            </div>

            <div
              style={{
                marginTop: 14,
                fontSize: 14,
                lineHeight: 1.9,
                fontWeight: 700,
                opacity: 0.74,
              }}
            >
              {era.continuity}
            </div>
          </div>

          <div style={{ marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap" }}>
            {era.signals.map((signal, i) => (
              <Pill key={signal} label={signal} active={i === 0} />
            ))}
          </div>
        </div>

        <div
          style={{
            order: reverse ? 1 : 2,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {visibleMoments.map((moment) => (
            <MomentCard
              key={moment.id}
              moment={moment}
              active={activeMomentId === moment.id}
              dimmed={!!activeMomentId && activeMomentId !== moment.id}
              onOpen={() => onOpenMoment(moment)}
            />
          ))}
        </div>
      </div>
    </Surface>
  );
}

function NarrativeSourceCard({ source }: { source: TimelineSource }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => {
        if (source.href) navigate(source.href);
      }}
      style={{
        width: "100%",
        textAlign: "left",
        borderRadius: 22,
        padding: 18,
        border: "1px solid rgba(15,23,42,0.08)",
        background: "rgba(255,255,255,0.82)",
        cursor: source.href ? "pointer" : "default",
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 950,
          letterSpacing: 1,
          textTransform: "uppercase",
          opacity: 0.62,
        }}
      >
        {source.type === "memory"
          ? "Memória relacionada"
          : source.type === "chapter"
            ? "Capítulo relacionado"
            : "Livro relacionado"}
      </div>

      <div
        style={{
          marginTop: 12,
          fontSize: 18,
          lineHeight: 1.2,
          letterSpacing: -0.8,
          fontWeight: 1000,
        }}
      >
        {source.title}
      </div>

      {source.relation && (
        <div
          style={{
            marginTop: 12,
            fontSize: 13,
            lineHeight: 1.6,
            fontWeight: 700,
            opacity: 0.7,
          }}
        >
          {source.relation}
        </div>
      )}

      {source.score !== undefined && (
        <div style={{ marginTop: 12, fontSize: 11, fontWeight: 900, opacity: 0.72 }}>
          Score editorial: {source.score}
        </div>
      )}

      {source.href ? (
        <div
          style={{
            marginTop: 14,
            fontSize: 11,
            fontWeight: 950,
            color: "#4f46e5",
            textTransform: "uppercase",
            letterSpacing: 0.8,
          }}
        >
          Abrir →
        </div>
      ) : (
        <div style={{ marginTop: 14, fontSize: 11, fontWeight: 850, opacity: 0.5 }}>
          Sem rota vinculada
        </div>
      )}
    </button>
  );
}

function NarrativeNodeDrawer({
  node,
  onClose,
}: {
  node: SelectedNode | null;
  onClose: () => void;
}) {
  if (!node) return null;

  const tone = toneTokens(node.moment.tone);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(15,23,42,0.22)",
        backdropFilter: "blur(10px)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(620px, calc(100vw - 28px))",
          height: "100vh",
          overflowY: "auto",
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.99), rgba(248,250,252,0.97))",
          borderLeft: "1px solid rgba(15,23,42,0.08)",
          boxShadow: "-30px 0 120px rgba(15,23,42,0.18)",
          padding: 34,
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 14 }}>
          <div
            style={{
              display: "inline-flex",
              padding: "9px 12px",
              borderRadius: 999,
              border: `1px solid ${tone.border}`,
              background: tone.soft,
              color: tone.accent,
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: 1,
              textTransform: "uppercase",
            }}
          >
            Nó narrativo · {node.era.period}
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              border: "1px solid rgba(15,23,42,0.08)",
              background: "white",
              cursor: "pointer",
              fontWeight: 1000,
            }}
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        <div
          style={{
            marginTop: 34,
            color: tone.accent,
            fontSize: 12,
            fontWeight: 950,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          {node.moment.year} — {node.moment.eyebrow}
        </div>

        <div
          style={{
            marginTop: 16,
            fontSize: 54,
            lineHeight: 0.94,
            letterSpacing: -3,
            fontWeight: 1000,
          }}
        >
          {node.moment.title}
        </div>

        <div
          style={{
            marginTop: 24,
            fontSize: 15,
            lineHeight: 1.9,
            opacity: 0.74,
            fontWeight: 700,
          }}
        >
          {node.moment.text}
        </div>

        <div
          style={{
            marginTop: 32,
            borderRadius: 24,
            padding: 22,
            border: "1px solid rgba(15,23,42,0.08)",
            background: "rgba(255,255,255,0.72)",
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: 1,
              textTransform: "uppercase",
              opacity: 0.62,
            }}
          >
            Memória → Capítulo → Livro
          </div>

          <div
            style={{
              marginTop: 18,
              display: "grid",
              gap: 12,
              fontSize: 14,
              fontWeight: 900,
            }}
          >
            <div>Memórias vinculadas: {node.moment.memories.length}</div>
            <div>Capítulos vinculados: {node.moment.chapters.length}</div>
            <div>Livros vinculados: {node.moment.books.length}</div>
          </div>
        </div>

        <div
          style={{
            marginTop: 32,
            borderRadius: 24,
            padding: 24,
            border: `1px solid ${tone.border}`,
            background: tone.soft,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(120deg, transparent, rgba(255,255,255,0.30), transparent)",
              animation: "hdudFlow 4s linear infinite",
              pointerEvents: "none",
            }}
          />

          <div style={{ position: "relative", zIndex: 2 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 950,
                letterSpacing: 1,
                textTransform: "uppercase",
                opacity: 0.66,
              }}
            >
              Continuidade causal
            </div>

            <div
              style={{
                marginTop: 16,
                display: "flex",
                alignItems: "center",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    background: tone.accent,
                    boxShadow: `0 0 18px ${tone.accent}`,
                  }}
                />

                <div style={{ fontSize: 14, fontWeight: 900 }}>{node.moment.year}</div>
              </div>

              <div
                style={{
                  width: 80,
                  height: 2,
                  background:
                    "linear-gradient(90deg, rgba(79,70,229,0.45), rgba(79,70,229,0.12))",
                }}
              />

              <div
                style={{
                  fontSize: 13,
                  lineHeight: 1.7,
                  fontWeight: 800,
                  opacity: 0.72,
                  maxWidth: 320,
                }}
              >
                {node.moment.causalityReason}
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 40 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: 1,
              textTransform: "uppercase",
              opacity: 0.62,
            }}
          >
            Fontes reais da narrativa
          </div>

          <div style={{ marginTop: 18, display: "grid", gap: 14 }}>
            {node.moment.memories.map((memory) => (
              <NarrativeSourceCard key={`memory-${memory.id}`} source={memory} />
            ))}

            {node.moment.chapters.map((chapter) => (
              <NarrativeSourceCard key={`chapter-${chapter.id}`} source={chapter} />
            ))}

            {node.moment.books.map((book) => (
              <NarrativeSourceCard key={`book-${book.id}`} source={book} />
            ))}

            {!node.moment.memories.length &&
              !node.moment.chapters.length &&
              !node.moment.books.length && (
              <div
                style={{
                  borderRadius: 22,
                  padding: 18,
                  border: "1px dashed rgba(15,23,42,0.14)",
                  fontSize: 14,
                  lineHeight: 1.8,
                  fontWeight: 700,
                  opacity: 0.7,
                }}
              >
                Nenhuma fonte narrativa vinculada.
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 36 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: 1,
              textTransform: "uppercase",
              opacity: 0.62,
            }}
          >
            Por que este nó foi associado
          </div>

          <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
            {node.moment.evidence.map((item) => (
              <div
                key={item}
                style={{
                  borderRadius: 18,
                  padding: "14px 16px",
                  border: "1px solid rgba(15,23,42,0.07)",
                  background: "rgba(255,255,255,0.76)",
                  fontSize: 13,
                  lineHeight: 1.6,
                  fontWeight: 800,
                }}
              >
                {item}
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 36 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: 1,
              textTransform: "uppercase",
              opacity: 0.62,
            }}
          >
            Reverberações futuras
          </div>

          <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
            {node.moment.reverberations.map((item) => (
              <div
                key={item}
                style={{
                  borderRadius: 18,
                  padding: "14px 16px",
                  border: `1px solid ${tone.border}`,
                  background: tone.soft,
                  fontSize: 13,
                  lineHeight: 1.6,
                  fontWeight: 800,
                }}
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function LifeTimelinePage() {
  const navigate = useNavigate();
  const isWide = useIsWide();

  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null);
  const [timelineMoments, setTimelineMoments] = useState<TimelineMoment[]>([]);

  useEffect(() => {
    let active = true;

    async function loadTimeline() {
      try {
        setLoading(true);

        const token =
          localStorage.getItem("HDUD_TOKEN") ||
          localStorage.getItem("token") ||
          localStorage.getItem("auth_token");

        const response = await fetch("/api/timeline?limit=80", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!response.ok) throw new Error("Erro ao carregar timeline.");

        const data = await response.json();
        const items: ApiTimelineItem[] = Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data)
            ? data
            : [];

        const normalized = items.map(normalizeMoment);

        if (active) setTimelineMoments(normalized);
      } catch (err) {
        console.error(err);
        if (active) setTimelineMoments([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadTimeline();

    return () => {
      active = false;
    };
  }, []);

  const eras = useMemo<TimelineEra[]>(() => {
    const grouped = new Map<string, TimelineMoment[]>();

    timelineMoments.forEach((moment) => {
      const def = resolveEraDefinition(moment);
      const list = grouped.get(def.id) || [];
      list.push(moment);
      grouped.set(def.id, list);
    });

    return LIFE_ERA_DEFS.map((def) => {
      const moments = (grouped.get(def.id) || []).sort((a, b) => {
        const ay = yearNumber(a.year) ?? 9999;
        const by = yearNumber(b.year) ?? 9999;
        if (ay !== by) return ay - by;
        if (a.isTurningPoint !== b.isTurningPoint) return a.isTurningPoint ? -1 : 1;
        return a.title.localeCompare(b.title);
      });

      return {
        id: def.id,
        period: def.period,
        title: def.title,
        subtitle: def.subtitle,
        continuity: def.continuity,
        tone: def.tone,
        startYear: def.startYear,
        endYear: def.endYear,
        signals: def.signals,
        moments,
      };
    }).filter((era) => era.moments.length > 0);
  }, [timelineMoments]);

  const styles = useMemo(() => {
    return `
      .hdud-life-surface {
        transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
      }

      .hdud-life-surface:hover {
        transform: translateY(-2px);
        box-shadow: 0 36px 120px rgba(15,23,42,0.10);
        border-color: rgba(79,70,229,0.13);
      }

      .hdud-life-node-button {
        transition: transform .16s ease, box-shadow .16s ease, border-color .16s ease, background .16s ease, opacity .16s ease;
      }

      .hdud-life-node-button:hover {
        transform: translateY(-2px);
        box-shadow: 0 24px 70px rgba(15,23,42,0.08);
        border-color: rgba(79,70,229,0.18);
        background: rgba(255,255,255,0.94);
      }

      .hdud-life-orb {
        position:absolute;
        border-radius:999px;
        filter:blur(84px);
        opacity:.22;
        pointer-events:none;
      }

      .hdud-life-node-button * {
        box-sizing: border-box;
      }

      @keyframes hdudFlow {
        0% { transform: translateX(-120%); }
        100% { transform: translateX(340%); }
      }

      @keyframes hdudNarrativeFlow {
        0% { transform: translateX(-140%); }
        100% { transform: translateX(280%); }
      }

      @media (max-width: 980px) {
        .hdud-life-era-map-grid,
        .hdud-life-era-section-grid {
          grid-template-columns: 1fr !important;
        }
      }
    `;
  }, []);

  return (
    <div className="hdud-page" style={{ minHeight: "100%" }}>
      <style>{styles}</style>

      <NarrativeNodeDrawer node={selectedNode} onClose={() => setSelectedNode(null)} />

      <div
        style={{
          width: "100%",
          maxWidth: 1320,
          margin: "0 auto",
          padding: isWide ? "20px 0 80px" : "14px 14px 40px",
          boxSizing: "border-box",
        }}
      >
        <Surface height={isWide ? 445 : 390}>
          <div
            style={{
              position: "relative",
              minHeight: isWide ? 445 : 390,
              padding: isWide ? "46px 60px 44px" : "30px 22px",
              boxSizing: "border-box",
            }}
          >
            <div
              className="hdud-life-orb"
              style={{
                width: 430,
                height: 430,
                top: -190,
                right: -110,
                background: "#4f46e5",
              }}
            />

            <div
              className="hdud-life-orb"
              style={{
                width: 320,
                height: 320,
                bottom: -140,
                left: -110,
                background: "#0ea5e9",
              }}
            />

            <div style={{ position: "relative", zIndex: 2, maxWidth: 980 }}>
              <div
                style={{
                  display: "inline-flex",
                  padding: "10px 15px",
                  borderRadius: 999,
                  border: "1px solid rgba(79,70,229,0.18)",
                  background: "rgba(79,70,229,0.08)",
                  fontSize: 11,
                  fontWeight: 950,
                  letterSpacing: 1.2,
                  textTransform: "uppercase",
                }}
              >
                Life Timeline
              </div>

              <div
                style={{
                  marginTop: 26,
                  fontSize: isWide ? 58 : 36,
                  lineHeight: 0.96,
                  letterSpacing: isWide ? -3.4 : -1.8,
                  fontWeight: 1000,
                  maxWidth: 960,
                }}
              >
                Sua vida agora aparece como narrativa cinematográfica.
              </div>

              <div
                style={{
                  marginTop: 24,
                  maxWidth: 740,
                  fontSize: isWide ? 18 : 15,
                  lineHeight: 1.9,
                  opacity: 0.78,
                  fontWeight: 700,
                }}
              >
                Eras, turning points, eventos irreversíveis e navegação Memória → Capítulo → Livro organizam a vida como experiência, não como lista.
              </div>

              <div style={{ marginTop: 28, display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Pill label="Eras da Vida" active />
                <Pill label="Turning Points" active />
                <Pill label="Fluxo Causal" />
              </div>

              <div style={{ marginTop: 34, display: "flex", gap: 14, flexWrap: "wrap" }}>
                <button
                  className="hdud-btn hdud-btn-primary"
                  style={{
                    borderRadius: 18,
                    padding: "14px 22px",
                    fontWeight: 950,
                  }}
                  onClick={() => navigate("/memories")}
                >
                  Escrever memória
                </button>

                <button
                  className="hdud-btn"
                  style={{
                    borderRadius: 18,
                    padding: "14px 22px",
                    border: "1px solid rgba(15,23,42,0.08)",
                    background: "rgba(255,255,255,0.82)",
                    fontWeight: 950,
                  }}
                  onClick={() => navigate("/chapters")}
                >
                  Abrir capítulos
                </button>
              </div>
            </div>
          </div>
        </Surface>

        {loading && (
          <div style={{ marginTop: 34 }}>
            <Surface height={220}>
              <div style={{ padding: 40, fontSize: 16, fontWeight: 800 }}>
                Carregando timeline narrativa...
              </div>
            </Surface>
          </div>
        )}

        {!loading && eras.length === 0 && (
          <div style={{ marginTop: 34 }}>
            <Surface height={220}>
              <div style={{ padding: 40, fontSize: 16, fontWeight: 800 }}>
                Nenhum nó narrativo encontrado.
              </div>
            </Surface>
          </div>
        )}

        {!loading && eras.length > 0 && (
          <>
            <div style={{ marginTop: 26 }}>
              <EraMap eras={eras} />
            </div>

            <div style={{ marginTop: 26 }}>
              <EcgTimeline
                eras={eras}
                activeMomentId={selectedNode?.moment?.id || null}
                onOpenMoment={(era, moment) => setSelectedNode({ era, moment })}
              />
            </div>

            <div style={{ marginTop: 26 }}>
              <CausalityChain
                eras={eras}
                onOpenMoment={(era, moment) => setSelectedNode({ era, moment })}
              />
            </div>

            <div style={{ marginTop: 26, display: "grid", gap: 26 }}>
              {eras.map((era, index) => (
                <EraSection
                  key={era.id}
                  era={era}
                  index={index}
                  activeMomentId={selectedNode?.moment?.id || null}
                  onOpenMoment={(moment) => setSelectedNode({ era, moment })}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}