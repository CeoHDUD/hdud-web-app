// C:\HDUD_DATA\hdud-web-app\src\components\dashboard\ContinueWritingPanel.tsx

import type { CSSProperties } from "react";

export type ContinueWritingTarget = {
  type: "memory" | "chapter" | "empty";
  title: string;
  fragment?: string | null;
  atIso?: string | null;
};

export type ContinueWritingPanelProps = {
  target: ContinueWritingTarget;
  isWide?: boolean;
  onOpenTarget: () => void;
  onNewMemory: () => void;
};

function safeDateMs(value?: string | null): number | null {
  if (!value) return null;

  const d1 = new Date(value);
  if (!Number.isNaN(d1.getTime())) return d1.getTime();

  const d2 = new Date(String(value).replace(" ", "T"));
  if (!Number.isNaN(d2.getTime())) return d2.getTime();

  return null;
}

function formatRelativePtBR(value?: string | null) {
  const ms = safeDateMs(value);
  if (!ms) return "agora";

  const diff = Date.now() - ms;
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

function targetLabel(type: ContinueWritingTarget["type"]) {
  if (type === "chapter") return "Último capítulo";
  if (type === "memory") return "Última memória";
  return "Comece sua próxima memória";
}

function actionLabel(type: ContinueWritingTarget["type"]) {
  if (type === "chapter") return "Abrir capítulo";
  if (type === "memory") return "Continuar memória";
  return "Criar memória";
}

export default function ContinueWritingPanel({
  target,
  isWide = true,
  onOpenTarget,
  onNewMemory,
}: ContinueWritingPanelProps) {
  const isEmpty = target.type === "empty";

  const sectionStyle: CSSProperties = {
    width: "100%",
    maxWidth: 860,
    margin: "0 auto 12px",
    boxSizing: "border-box",
    borderRadius: isWide ? 22 : 20,
    border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
    background: "linear-gradient(135deg, color-mix(in srgb, var(--hdud-card) 96%, transparent) 0%, color-mix(in srgb, var(--hdud-surface) 88%, transparent) 100%)",
    boxShadow: "var(--hdud-shadow-0), inset 0 1px 0 rgba(255,255,255,0.40)",
    padding: isWide ? "16px 16px" : "14px 13px",
  };

  const layoutStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: isWide ? "minmax(0, 1fr) auto" : "1fr",
    gap: isWide ? 14 : 12,
    alignItems: "center",
  };

  return (
    <section className="hdud-card" style={sectionStyle} aria-label="Continue de onde parou">
      <div style={layoutStyle}>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              color: "var(--hdud-tone-accent-text)",
              fontSize: 11,
              fontWeight: 950,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            <span
              aria-hidden
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                background: "var(--hdud-tone-accent)",
                boxShadow: "0 0 0 4px color-mix(in srgb, var(--hdud-tone-accent) 10%, transparent)",
              }}
            />
            {targetLabel(target.type)}
          </div>

          <h2
            style={{
              margin: "8px 0 0",
              color: "var(--hdud-text)",
              fontSize: isWide ? 21 : 19,
              lineHeight: 1.12,
              letterSpacing: "-0.045em",
              fontWeight: 980,
            }}
          >
            {target.title}
          </h2>

          <div
            style={{
              marginTop: 6,
              color: "color-mix(in srgb, var(--hdud-text) 68%, transparent)",
              fontSize: 13,
              lineHeight: 1.42,
              fontWeight: 720,
              maxWidth: 620,
            }}
          >
            {isEmpty
              ? "A HDUD está pronta para receber o próximo trecho da sua história."
              : target.fragment || "Continue exatamente do último ponto vivo da sua narrativa."}
          </div>

          {!isEmpty ? (
            <div style={{ marginTop: 7, color: "var(--hdud-muted)", fontSize: 12, fontWeight: 820 }}>
              Atualizado {formatRelativePtBR(target.atIso)}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: isWide ? "flex-end" : "flex-start" }}>
          <button
            type="button"
            className="hdud-btn hdud-btn-primary"
            onClick={isEmpty ? onNewMemory : onOpenTarget}
            style={{ padding: "9px 12px", borderRadius: 13, boxShadow: "var(--hdud-shadow-0)", fontWeight: 950 }}
          >
            {actionLabel(target.type)}
          </button>

          {!isEmpty ? (
            <button
              type="button"
              className="hdud-btn"
              onClick={onNewMemory}
              style={{
                padding: "9px 12px",
                borderRadius: 13,
                background: "var(--hdud-surface-2)",
                border: "1px solid var(--hdud-border)",
                fontWeight: 920,
              }}
            >
              Nova memória
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
