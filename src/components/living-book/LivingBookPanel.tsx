// C:\HDUD_DATA\hdud-web-app\src\components\dashboard\LivingBookPanel.tsx

import type { CSSProperties } from "react";

export type LivingBookPanelProps = {
  memoryCount: number;
  chapterCount: number;
  publishedCount: number;
  latestActivityIso?: string | null;
  isWide?: boolean;
  onOpenBook?: () => void;
  onOpenChapters?: () => void;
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
  if (!ms) return "aguardando novas páginas";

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

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export default function LivingBookPanel({
  memoryCount,
  chapterCount,
  publishedCount,
  latestActivityIso,
  isWide = true,
  onOpenBook,
  onOpenChapters,
}: LivingBookPanelProps) {
  const safeMemories = Math.max(0, Number(memoryCount || 0));
  const safeChapters = Math.max(0, Number(chapterCount || 0));
  const safePublished = Math.max(0, Number(publishedCount || 0));

  const progress = clampPercent(Math.min(100, safeChapters * 12 + safeMemories * 2));
  const latestLabel = formatRelativePtBR(latestActivityIso);

  const shell: CSSProperties = {
    width: "100%",
    maxWidth: 860,
    margin: "12px auto 0",
    boxSizing: "border-box",
    borderRadius: 24,
    border: "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
    background:
      "radial-gradient(circle at 92% 12%, color-mix(in srgb, var(--hdud-tone-accent) 10%, transparent) 0%, transparent 34%), var(--hdud-card)",
    boxShadow: "var(--hdud-shadow-0)",
    overflow: "hidden",
  };

  const inner: CSSProperties = {
    display: "grid",
    gridTemplateColumns: isWide ? "minmax(0, 1fr) auto" : "1fr",
    gap: isWide ? 18 : 14,
    alignItems: "center",
    padding: isWide ? 18 : 14,
  };

  const eyebrow: CSSProperties = {
    fontSize: 11,
    fontWeight: 950,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    color: "color-mix(in srgb, var(--hdud-text) 62%, transparent)",
  };

  const title: CSSProperties = {
    margin: "7px 0 0",
    fontSize: isWide ? 26 : 22,
    lineHeight: 1.05,
    letterSpacing: "-0.055em",
    fontWeight: 980,
    color: "var(--hdud-text)",
  };

  const subtitle: CSSProperties = {
    marginTop: 7,
    maxWidth: 560,
    fontSize: 13,
    lineHeight: 1.45,
    fontWeight: 720,
    color: "color-mix(in srgb, var(--hdud-text) 70%, transparent)",
  };

  const statsGrid: CSSProperties = {
    display: "grid",
    gridTemplateColumns: isWide ? "repeat(3, minmax(86px, 1fr))" : "repeat(3, minmax(0, 1fr))",
    gap: 8,
    marginTop: 14,
  };

  const statCard: CSSProperties = {
    borderRadius: 16,
    border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
    background: "color-mix(in srgb, var(--hdud-surface) 86%, transparent)",
    padding: "10px 11px",
    minWidth: 0,
  };

  const statValue: CSSProperties = {
    fontSize: 20,
    lineHeight: 1,
    fontWeight: 980,
    letterSpacing: "-0.045em",
    color: "var(--hdud-text)",
  };

  const statLabel: CSSProperties = {
    marginTop: 5,
    fontSize: 11,
    fontWeight: 820,
    color: "var(--hdud-muted)",
  };

  const progressBox: CSSProperties = {
    minWidth: isWide ? 220 : 0,
    borderRadius: 20,
    border: "1px solid color-mix(in srgb, var(--hdud-tone-accent) 16%, var(--hdud-border))",
    background: "color-mix(in srgb, var(--hdud-tone-accent-soft) 52%, var(--hdud-card))",
    padding: 14,
  };

  const barTrack: CSSProperties = {
    marginTop: 11,
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
    background: "color-mix(in srgb, var(--hdud-border) 70%, transparent)",
  };

  const barFill: CSSProperties = {
    width: `${progress}%`,
    height: "100%",
    borderRadius: 999,
    background: "linear-gradient(90deg, var(--hdud-tone-accent) 0%, color-mix(in srgb, var(--hdud-tone-accent) 70%, #ffffff) 100%)",
  };

  const actions: CSSProperties = {
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
    marginTop: 13,
  };

  return (
    <section className="hdud-card" style={shell} aria-label="Livro Vivo">
      <div style={inner}>
        <div style={{ minWidth: 0 }}>
          <div style={eyebrow}>Livro Vivo</div>
          <h2 style={title}>Sua história já possui forma.</h2>
          <div style={subtitle}>
            Memórias publicadas alimentam capítulos, capítulos organizam a trajetória, e o Livro Vivo começa a aparecer como consequência natural.
          </div>

          <div style={statsGrid}>
            <div style={statCard}>
              <div style={statValue}>{safeMemories}</div>
              <div style={statLabel}>memórias</div>
            </div>
            <div style={statCard}>
              <div style={statValue}>{safeChapters}</div>
              <div style={statLabel}>capítulos</div>
            </div>
            <div style={statCard}>
              <div style={statValue}>{safePublished}</div>
              <div style={statLabel}>publicações</div>
            </div>
          </div>
        </div>

        <div style={progressBox}>
          <div style={{ fontSize: 12, fontWeight: 950, color: "var(--hdud-text)" }}>Progresso narrativo</div>
          <div style={barTrack} aria-hidden>
            <div style={barFill} />
          </div>
          <div style={{ marginTop: 9, fontSize: 12, fontWeight: 780, color: "var(--hdud-muted)", lineHeight: 1.35 }}>
            Última atualização: {latestLabel}.
          </div>

          <div style={actions}>
            <button className="hdud-btn hdud-btn-primary" type="button" onClick={onOpenBook} style={{ borderRadius: 13, padding: "8px 11px" }}>
              Abrir Livro
            </button>
            <button
              className="hdud-btn"
              type="button"
              onClick={onOpenChapters}
              style={{ borderRadius: 13, padding: "8px 11px", border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)" }}
            >
              Capítulos
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
