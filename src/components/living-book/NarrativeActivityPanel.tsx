// C:\HDUD_DATA\hdud-web-app\src\components\living-book\NarrativeActivityPanel.tsx

import type { CSSProperties } from "react";

export type RecentActivityItem = {
  id: string;
  type: "memory" | "chapter";
  title: string;
  fragment?: string | null;
  atIso?: string | null;
  actor?: string | null;
  isOwner?: boolean;
};

type Props = {
  items: RecentActivityItem[];
  isWide?: boolean;
  onOpenTimeline?: () => void;
  onNewMemory?: () => void;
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

  if (sec < 60) return `há ${sec}s`;

  const min = Math.floor(sec / 60);
  if (min < 60) return `há ${min} min`;

  const hour = Math.floor(min / 60);
  if (hour < 24) return `há ${hour}h`;

  const day = Math.floor(hour / 24);
  if (day < 30) return `há ${day}d`;

  const month = Math.floor(day / 30);
  if (month < 12) return `há ${month}m`;

  const year = Math.floor(month / 12);
  return `há ${year}a`;
}

function resolveActivityLabel(item: RecentActivityItem): string {
  if (item.type === "chapter") return "Capítulo publicado";
  return "Memória publicada";
}

function clampText(value?: string | null, max = 120): string {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export default function NarrativeActivityPanel({ items, isWide = true, onOpenTimeline, onNewMemory }: Props) {
  const visibleItems = Array.isArray(items) ? items.slice(0, 4) : [];

  const sectionStyle: CSSProperties = {
    width: "100%",
    maxWidth: 860,
    margin: "10px auto 0",
    boxSizing: "border-box",
    border: "1px solid var(--hdud-border)",
    background:
      "radial-gradient(circle at 94% 8%, color-mix(in srgb, var(--hdud-tone-accent) 7%, transparent) 0%, transparent 28%), var(--hdud-card)",
    borderRadius: 24,
    boxShadow: "var(--hdud-shadow-0)",
    padding: isWide ? 18 : 14,
    overflow: "hidden",
  };

  const headerStyle: CSSProperties = {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  };

  const eyebrowStyle: CSSProperties = {
    fontSize: 11,
    fontWeight: 950,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "color-mix(in srgb, var(--hdud-text) 66%, transparent)",
  };

  const titleStyle: CSSProperties = {
    margin: "5px 0 0",
    fontSize: isWide ? 22 : 19,
    lineHeight: 1.08,
    letterSpacing: "-0.05em",
    fontWeight: 980,
    color: "var(--hdud-text)",
  };

  const subtitleStyle: CSSProperties = {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 1.42,
    fontWeight: 720,
    color: "color-mix(in srgb, var(--hdud-text) 66%, transparent)",
    maxWidth: 560,
  };

  const listStyle: CSSProperties = {
    display: "grid",
    gap: 9,
    marginTop: 14,
  };

  const emptyStyle: CSSProperties = {
    marginTop: 14,
    borderRadius: 18,
    border: "1px dashed var(--hdud-border)",
    background: "color-mix(in srgb, var(--hdud-surface) 82%, transparent)",
    padding: isWide ? 16 : 14,
  };

  return (
    <section className="hdud-card hdud-living-book-narrative-activity" style={sectionStyle}>
      <div style={headerStyle}>
        <div style={{ minWidth: 0 }}>
          <div style={eyebrowStyle}>Atividade recente</div>
          <h2 style={titleStyle}>Sua história em movimento.</h2>
          <div style={subtitleStyle}>
            As últimas publicações ajudam o autor a perceber continuidade, não métricas frias.
          </div>
        </div>

        {onOpenTimeline ? (
          <button
            type="button"
            className="hdud-btn"
            onClick={onOpenTimeline}
            style={{
              borderRadius: 14,
              padding: "9px 12px",
              border: "1px solid var(--hdud-border)",
              background: "var(--hdud-surface-2)",
              fontSize: 12,
              fontWeight: 900,
              whiteSpace: "nowrap",
            }}
          >
            Ver timeline
          </button>
        ) : null}
      </div>

      {visibleItems.length ? (
        <div style={listStyle}>
          {visibleItems.map((item, index) => (
            <div
              key={item.id || `${item.type}-${index}`}
              style={{
                display: "grid",
                gridTemplateColumns: "auto minmax(0, 1fr) auto",
                gap: 11,
                alignItems: "start",
                borderRadius: 18,
                border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
                background: "color-mix(in srgb, var(--hdud-surface) 74%, transparent)",
                padding: isWide ? "12px 13px" : "11px 12px",
              }}
            >
              <div
                aria-hidden
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "color-mix(in srgb, var(--hdud-tone-accent) 10%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--hdud-tone-accent) 16%, transparent)",
                  color: "var(--hdud-tone-accent-text)",
                  fontSize: 13,
                  fontWeight: 950,
                }}
              >
                {item.type === "chapter" ? "C" : "M"}
              </div>

              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 950, opacity: 0.66, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {resolveActivityLabel(item)}
                </div>
                <div style={{ marginTop: 3, fontSize: 14, fontWeight: 950, color: "var(--hdud-text)", lineHeight: 1.18 }}>
                  {item.title || (item.type === "chapter" ? "Capítulo publicado" : "Memória publicada")}
                </div>
                {item.fragment ? (
                  <div style={{ marginTop: 4, fontSize: 12, fontWeight: 720, color: "color-mix(in srgb, var(--hdud-text) 62%, transparent)", lineHeight: 1.36 }}>
                    {clampText(item.fragment)}
                  </div>
                ) : null}
              </div>

              <div style={{ fontSize: 11, fontWeight: 850, opacity: 0.62, whiteSpace: "nowrap", paddingTop: 2 }}>
                {formatRelativePtBR(item.atIso)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={emptyStyle}>
          <div style={{ fontSize: 14, fontWeight: 950, color: "var(--hdud-text)" }}>Ainda não há atividade recente.</div>
          <div style={{ marginTop: 5, fontSize: 12, fontWeight: 730, color: "color-mix(in srgb, var(--hdud-text) 64%, transparent)", lineHeight: 1.38 }}>
            Publique uma memória para que o Livro Vivo comece a refletir movimento real.
          </div>
          {onNewMemory ? (
            <button
              type="button"
              className="hdud-btn hdud-btn-primary"
              onClick={onNewMemory}
              style={{ marginTop: 11, borderRadius: 14, padding: "9px 12px", fontSize: 12, fontWeight: 900 }}
            >
              Criar memória
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}
