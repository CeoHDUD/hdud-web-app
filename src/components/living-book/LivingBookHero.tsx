// C:\HDUD_DATA\hdud-web-app\src\components\living-book\LivingBookHero.tsx

import type { CSSProperties } from "react";

export type LivingBookHeroProps = {
  displayName: string;
  publishedCount: number;
  networkCount: number;
  memoryCount: number;
  chapterCount: number;
  isWide?: boolean;
  onContinueWriting: () => void;
  onNewMemory: () => void;
  onOpenBook: () => void;
};

function greetingLabel() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function firstName(value: string) {
  const clean = String(value || "").trim();
  if (!clean) return "Autor";
  return clean.split(/\s+/)[0] || clean;
}

function StatPill({ label, value }: { label: string; value: number }) {
  return (
    <div
      style={{
        borderRadius: 999,
        padding: "8px 11px",
        border: "1px solid color-mix(in srgb, var(--hdud-border) 76%, transparent)",
        background: "color-mix(in srgb, var(--hdud-surface-2) 86%, transparent)",
        display: "inline-flex",
        alignItems: "baseline",
        gap: 7,
        minHeight: 34,
      }}
    >
      <strong style={{ fontSize: 14, fontWeight: 980, color: "var(--hdud-text)", lineHeight: 1 }}>{value}</strong>
      <span style={{ fontSize: 11, fontWeight: 820, color: "var(--hdud-muted)", lineHeight: 1 }}>{label}</span>
    </div>
  );
}

export default function LivingBookHero({
  displayName,
  publishedCount,
  networkCount,
  memoryCount,
  chapterCount,
  isWide = true,
  onContinueWriting,
  onNewMemory,
  onOpenBook,
}: LivingBookHeroProps) {
  const cardStyle: CSSProperties = {
    width: "100%",
    maxWidth: 860,
    margin: "0 auto 12px",
    boxSizing: "border-box",
    borderRadius: isWide ? 26 : 22,
    border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
    background:
      "radial-gradient(circle at 92% 8%, color-mix(in srgb, var(--hdud-tone-accent) 10%, transparent) 0%, transparent 34%), linear-gradient(135deg, color-mix(in srgb, var(--hdud-card) 96%, transparent) 0%, color-mix(in srgb, var(--hdud-surface) 88%, transparent) 100%)",
    boxShadow: "var(--hdud-shadow-1), inset 0 1px 0 rgba(255,255,255,0.46)",
    padding: isWide ? "22px 22px 20px" : "18px 16px 16px",
    overflow: "hidden",
    position: "relative",
  };

  const layoutStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: isWide ? "minmax(0, 1fr) auto" : "1fr",
    gap: isWide ? 18 : 14,
    alignItems: "end",
  };

  const actionsStyle: CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: isWide ? "flex-end" : "flex-start",
    gap: 8,
    flexWrap: "wrap",
  };

  return (
    <section className="hdud-card" style={cardStyle} aria-label="Resumo narrativo do Livro Vivo">
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: "0 0 auto 0",
          height: 3,
          background: "linear-gradient(90deg, var(--hdud-tone-accent) 0%, color-mix(in srgb, var(--hdud-tone-accent) 8%, transparent) 100%)",
        }}
      />

      <div style={layoutStyle}>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              borderRadius: 999,
              padding: "6px 9px",
              border: "1px solid color-mix(in srgb, var(--hdud-tone-accent) 18%, transparent)",
              background: "color-mix(in srgb, var(--hdud-tone-accent) 7%, transparent)",
              color: "var(--hdud-tone-accent-text)",
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            <span aria-hidden style={{ width: 7, height: 7, borderRadius: 999, background: "var(--hdud-tone-accent)" }} />
            Livro Vivo
          </div>

          <h1
            style={{
              margin: "14px 0 0",
              color: "var(--hdud-text)",
              fontSize: isWide ? 34 : 28,
              lineHeight: 1.02,
              letterSpacing: "-0.07em",
              fontWeight: 980,
            }}
          >
            {greetingLabel()}, {firstName(displayName)}.
          </h1>

          <p
            style={{
              margin: "9px 0 0",
              maxWidth: 620,
              color: "color-mix(in srgb, var(--hdud-text) 72%, transparent)",
              fontSize: isWide ? 15 : 14,
              lineHeight: 1.5,
              fontWeight: 720,
            }}
          >
            Sua história continua acontecendo. Continue escrevendo, publique novas memórias e acompanhe o que já ganhou forma no seu Livro Vivo.
          </p>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
            <StatPill label="publicações" value={publishedCount} />
            <StatPill label="memórias" value={memoryCount} />
            <StatPill label="capítulos" value={chapterCount} />
            <StatPill label="da rede" value={networkCount} />
          </div>
        </div>

        <div style={actionsStyle}>
          <button
            type="button"
            className="hdud-btn hdud-btn-primary"
            onClick={onContinueWriting}
            style={{ padding: "10px 13px", borderRadius: 14, boxShadow: "var(--hdud-shadow-0)", fontWeight: 950 }}
          >
            Continuar escrevendo
          </button>

          <button
            type="button"
            className="hdud-btn"
            onClick={onNewMemory}
            style={{
              padding: "10px 13px",
              borderRadius: 14,
              background: "var(--hdud-surface-2)",
              border: "1px solid var(--hdud-border)",
              fontWeight: 920,
            }}
          >
            Nova memória
          </button>

          <button
            type="button"
            className="hdud-btn"
            onClick={onOpenBook}
            style={{
              padding: "10px 13px",
              borderRadius: 14,
              background: "transparent",
              border: "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
              fontWeight: 920,
            }}
          >
            Construir livro
          </button>
        </div>
      </div>
    </section>
  );
}
