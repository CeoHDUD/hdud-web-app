// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialEmptyState.tsx

import React, { type CSSProperties } from "react";
import EditorialButton from "./EditorialButton";

type EditorialEmptyStateProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  actionLabel?: React.ReactNode;
  onAction?: () => void;
  icon?: React.ReactNode;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon = "⌁",
  className = "",
  style,
}: EditorialEmptyStateProps) {
  return (
    <div
      className={`hdud-hes-empty-state ${className}`.trim()}
      style={{
        padding: 24,
        borderRadius: 20,
        border: "1px dashed var(--hdud-border)",
        background: "var(--hdud-tone-page-bg)",
        textAlign: "center",
        color: "var(--hdud-muted)",
        ...style,
      }}
    >
      <div
        aria-hidden
        style={{
          width: 44,
          height: 44,
          borderRadius: 999,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 12,
          background: "var(--hdud-surface-2)",
          border: "1px solid var(--hdud-border)",
          color: "var(--hdud-tone-accent)",
          fontSize: 24,
          fontWeight: 950,
        }}
      >
        {icon}
      </div>

      <div
        style={{
          color: "var(--hdud-text)",
          fontSize: 15,
          lineHeight: 1.3,
          fontWeight: 950,
        }}
      >
        {title}
      </div>

      {description ? (
        <div
          style={{
            margin: "8px auto 0",
            maxWidth: 520,
            color: "var(--hdud-muted)",
            fontSize: 13,
            lineHeight: 1.45,
            fontWeight: 760,
          }}
        >
          {description}
        </div>
      ) : null}

      {actionLabel && onAction ? (
        <div style={{ marginTop: 14, display: "flex", justifyContent: "center" }}>
          <EditorialButton variant="primary" onClick={onAction}>
            {actionLabel}
          </EditorialButton>
        </div>
      ) : null}
    </div>
  );
}
