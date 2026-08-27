// C:\HDUD_DATA\hdud-web-app\src\components\dashboard\SinceLastVisitPanel.tsx

import type { CSSProperties } from "react";

export type SinceLastVisitEvent = {
  id: string;
  type: "memory" | "chapter" | "network" | "system";
  title: string;
  fragment?: string | null;
  atIso?: string | null;
  actor?: string | null;
  isOwner?: boolean;
};

export type SinceLastVisitPanelProps = {
  events?: SinceLastVisitEvent[];
  isWide?: boolean;
  onNewMemory?: () => void;
  onOpenTimeline?: () => void;
};

function safeDateMs(value?: string | null): number | null {
  if (!value) return null;

  const d1 = new Date(value);
  if (!Number.isNaN(d1.getTime())) return d1.getTime();

  const d2 = new Date(String(value).replace(" ", "T"));
  if (!Number.isNaN(d2.getTime())) return d2.getTime();

  return null;
}

function formatRelativePtBR(value?: string | null): string {
  const ms = safeDateMs(value);
  if (!ms) return "agora";

  const diff = Math.max(0, Date.now() - ms);
  const sec = Math.max(1, Math.floor(diff / 1000));

  if (sec < 60) return "agora";

  const min = Math.floor(sec / 60);
  if (min < 60) return `há ${min}min`;

  const hour = Math.floor(min / 60);
  if (hour < 24) return `há ${hour}h`;

  const day = Math.floor(hour / 24);
  if (day < 30) return `há ${day}d`;

  const month = Math.floor(day / 30);
  if (month < 12) return `há ${month}m`;

  const year = Math.floor(month / 12);
  return `há ${year}a`;
}

function normalizeEvents(events?: SinceLastVisitEvent[]): SinceLastVisitEvent[] {
  if (!Array.isArray(events)) return [];

  const seen = new Set<string>();
  const out: SinceLastVisitEvent[] = [];

  for (const event of events) {
    const id = String(event?.id || "").trim();
    const title = String(event?.title || "").trim();
    const type =
      event?.type === "chapter"
        ? "chapter"
        : event?.type === "network"
          ? "network"
          : event?.type === "system"
            ? "system"
            : event?.type === "memory"
              ? "memory"
              : null;

    if (!id || !title || !type || seen.has(id)) continue;

    seen.add(id);
    out.push({
      ...event,
      id,
      title,
      type,
      fragment: String(event?.fragment || "").trim() || null,
      atIso: event?.atIso || null,
      actor: String(event?.actor || "").trim() || null,
      isOwner: !!event?.isOwner,
    });
  }

  return out.slice(0, 4);
}

function eventTypeLabel(type: SinceLastVisitEvent["type"]): string {
  if (type === "chapter") return "Capítulo";
  if (type === "network") return "Rede";
  if (type === "system") return "Sistema";
  return "Memória";
}

function eventMarker(type: SinceLastVisitEvent["type"]): string {
  if (type === "chapter") return "✍️";
  if (type === "network") return "🤝";
  if (type === "system") return "✓";
  return "📖";
}

const shell: CSSProperties = {
  width: "100%",
  maxWidth: 860,
  margin: "12px auto 0",
  borderRadius: 18,
  border: "1px solid var(--hdud-border)",
  background: "var(--hdud-card)",
  boxShadow: "var(--hdud-shadow-0)",
  padding: 18,
  boxSizing: "border-box",
  display: "grid",
  gap: 14,
};

const eyebrow: CSSProperties = {
  fontSize: 12,
  fontWeight: 950,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  opacity: 0.76,
};

const title: CSSProperties = {
  margin: 0,
  fontSize: 20,
  lineHeight: 1.12,
  letterSpacing: "-0.035em",
  fontWeight: 980,
  color: "var(--hdud-text)",
};

const body: CSSProperties = {
  margin: 0,
  color: "var(--hdud-muted)",
  fontSize: 14,
  lineHeight: 1.55,
  fontWeight: 650,
};

const eventShell: CSSProperties = {
  borderRadius: 16,
  border: "1px solid var(--hdud-border)",
  background: "color-mix(in srgb, var(--hdud-surface-2) 72%, transparent)",
  padding: 12,
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr)",
  gap: 10,
  alignItems: "start",
};

const marker: CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 999,
  display: "grid",
  placeItems: "center",
  border: "1px solid var(--hdud-border)",
  background: "var(--hdud-card)",
  fontSize: 14,
  fontWeight: 950,
  color: "var(--hdud-text)",
  flex: "0 0 auto",
};

const badge: CSSProperties = {
  borderRadius: 999,
  padding: "3px 7px",
  border: "1px solid var(--hdud-border)",
  background: "var(--hdud-card)",
  fontSize: 10,
  fontWeight: 900,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  opacity: 0.78,
};

export default function SinceLastVisitPanel({
  events,
  isWide = true,
  onNewMemory,
  onOpenTimeline,
}: SinceLastVisitPanelProps) {
  const normalized = normalizeEvents(events);
  const hasEvents = normalized.length > 0;

  return (
    <section className="hdud-card" style={shell} aria-labelledby="hdud-since-last-visit-title">
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        <div style={{ minWidth: 0, maxWidth: isWide ? 580 : "100%" }}>
          <div style={eyebrow}>Desde sua última visita</div>
          <h2 id="hdud-since-last-visit-title" style={{ ...title, marginTop: 6 }}>
            {hasEvents ? "Seu Livro Vivo recebeu novos sinais." : "Nenhuma novidade desde seu último acesso."}
          </h2>
          <p style={{ ...body, marginTop: 8 }}>
            {hasEvents ? "Acompanhe apenas atividades reais do seu ecossistema narrativo." : "Continue escrevendo seu Livro Vivo."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end" }}>
          {onOpenTimeline ? (
            <button
              type="button"
              className="hdud-btn"
              onClick={onOpenTimeline}
              style={{
                whiteSpace: "nowrap",
                background: "var(--hdud-surface-2)",
                border: "1px solid var(--hdud-border)",
              }}
            >
              Ver timeline
            </button>
          ) : null}

          {onNewMemory ? (
            <button type="button" className="hdud-btn hdud-btn-primary" onClick={onNewMemory} style={{ whiteSpace: "nowrap" }}>
              Continuar escrevendo
            </button>
          ) : null}
        </div>
      </div>

      {hasEvents ? (
        <div style={{ display: "grid", gap: 10 }}>
          {normalized.map((event) => (
            <article key={event.id} style={eventShell}>
              <div style={marker}>{eventMarker(event.type)}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 14, lineHeight: 1.25 }}>{event.title}</strong>
                  <span style={badge}>
                    {eventTypeLabel(event.type)} · {formatRelativePtBR(event.atIso)}
                  </span>
                  {event.isOwner ? <span style={badge}>Você</span> : event.actor ? <span style={badge}>{event.actor}</span> : null}
                </div>

                {event.fragment ? <p style={{ ...body, marginTop: 5, fontSize: 13 }}>{event.fragment}</p> : null}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}
