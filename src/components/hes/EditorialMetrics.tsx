// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialMetrics.tsx

import React, { type CSSProperties } from "react";

export type EditorialMetricItem = {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
};

type EditorialMetricsProps = {
  items: EditorialMetricItem[];
  columns?: number;
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialMetrics({
  items,
  columns,
  compact = false,
  className = "",
  style,
}: EditorialMetricsProps) {
  const count = Math.max(1, columns || Math.min(3, Math.max(1, items.length)));

  return (
    <div
      className={`hdud-hes-metrics ${className}`.trim()}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
        gap: compact ? 8 : 10,
        width: "100%",
        minWidth: 0,
        ...style,
      }}
    >
      {items.map((item, index) => (
        <div
          key={index}
          style={{
            border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
            borderRadius: compact ? 14 : 18,
            padding: compact ? "10px 9px" : "13px 10px",
            background: "var(--hdud-tone-page-bg)",
            textAlign: "center",
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontSize: compact ? 17 : 20,
              fontWeight: 980,
              lineHeight: 1,
              color: "var(--hdud-text)",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {item.value}
          </div>

          <div
            style={{
              marginTop: 6,
              fontSize: 11,
              fontWeight: 850,
              color: "var(--hdud-muted)",
              lineHeight: 1.25,
            }}
          >
            {item.label}
          </div>

          {item.hint ? (
            <div
              style={{
                marginTop: 5,
                fontSize: 10,
                fontWeight: 760,
                color: "color-mix(in srgb, var(--hdud-muted) 78%, transparent)",
                lineHeight: 1.25,
              }}
            >
              {item.hint}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
