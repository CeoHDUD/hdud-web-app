import React, { type CSSProperties } from "react";
import EditorialButton from "./EditorialButton";

type Props = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actionLabel?: React.ReactNode;
  onAction?: () => void;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialLoadingState({
  title = "Carregando experiência",
  description = "A HDUD está preparando este conteúdo.",
  actionLabel,
  onAction,
  className = "",
  style,
}: Props) {
  return (
    <section
      className={`hdud-hes-loading-state ${className}`.trim()}
      role="status"
      aria-live="polite"
      style={{
        width: "100%",
        boxSizing: "border-box",
        padding: 28,
        borderRadius: 22,
        border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
        background: "var(--hdud-tone-page-bg)",
        textAlign: "center",
        ...style,
      }}
    >
      <div aria-hidden style={{ fontSize: 28, lineHeight: 1, marginBottom: 12 }}>◌</div>
      <div style={{ color: "var(--hdud-text)", fontSize: 16, fontWeight: 950 }}>{title}</div>
      {description ? (
        <div style={{ margin: "8px auto 0", maxWidth: 560, color: "var(--hdud-muted)", fontSize: 13, lineHeight: 1.5, fontWeight: 760 }}>
          {description}
        </div>
      ) : null}
      {actionLabel && onAction ? (
        <div style={{ marginTop: 16, display: "flex", justifyContent: "center" }}>
          <EditorialButton variant="primary" onClick={onAction}>{actionLabel}</EditorialButton>
        </div>
      ) : null}
    </section>
  );
}
