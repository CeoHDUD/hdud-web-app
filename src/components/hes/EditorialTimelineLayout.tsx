// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialTimelineLayout.tsx

import React, { type CSSProperties } from "react";

export type EditorialTimelineItem = {
  id?: string | number;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  active?: boolean;
  marker?: React.ReactNode;
  onClick?: () => void;
};

type EditorialTimelineLayoutProps = {
  items?: EditorialTimelineItem[];
  children?: React.ReactNode;
  empty?: React.ReactNode;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialTimelineLayout({
  items,
  children,
  empty,
  className = "",
  style,
}: EditorialTimelineLayoutProps) {
  const hasItems = Array.isArray(items) && items.length > 0;

  if (children) {
    return (
      <div className={`hdud-hes-timeline ${className}`.trim()} style={{ display: "flex", flexDirection: "column", gap: 10, ...style }}>
        {children}
      </div>
    );
  }

  if (!hasItems) {
    return (
      <div className={`hdud-hes-timeline ${className}`.trim()} style={{ ...style }}>
        {empty || null}
      </div>
    );
  }

  return (
    <div className={`hdud-hes-timeline ${className}`.trim()} style={{ display: "flex", flexDirection: "column", gap: 10, ...style }}>
      {items!.map((item, index) => (
        <button
          key={item.id ?? index}
          type="button"
          onClick={item.onClick}
          disabled={!item.onClick}
          style={{
            appearance: "none",
            width: "100%",
            textAlign: "left",
            border: item.active
              ? "1px solid color-mix(in srgb, var(--hdud-tone-accent) 26%, var(--hdud-border))"
              : "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
            background: item.active
              ? "color-mix(in srgb, var(--hdud-tone-accent) 8%, var(--hdud-tone-page-bg))"
              : "var(--hdud-tone-page-bg)",
            borderRadius: 18,
            padding: "13px 14px",
            cursor: item.onClick ? "pointer" : "default",
            display: "grid",
            gridTemplateColumns: "auto minmax(0, 1fr)",
            gap: 12,
            alignItems: "start",
            boxShadow: item.active ? "var(--hdud-shadow-0)" : "none",
          }}
        >
          <span
            aria-hidden
            style={{
              width: 28,
              height: 28,
              borderRadius: 999,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: item.active ? "var(--hdud-tone-accent-soft)" : "var(--hdud-surface-2)",
              border: "1px solid var(--hdud-border)",
              color: "var(--hdud-tone-accent-text)",
              fontWeight: 950,
              fontSize: 12,
            }}
          >
            {item.marker ?? index + 1}
          </span>

          <span style={{ minWidth: 0 }}>
            <span
              style={{
                display: "block",
                color: "var(--hdud-text)",
                fontSize: 13,
                lineHeight: 1.3,
                fontWeight: 930,
              }}
            >
              {item.title}
            </span>

            {item.subtitle ? (
              <span
                style={{
                  display: "block",
                  marginTop: 5,
                  color: "var(--hdud-muted)",
                  fontSize: 12,
                  lineHeight: 1.35,
                  fontWeight: 760,
                }}
              >
                {item.subtitle}
              </span>
            ) : null}

            {item.meta ? (
              <span
                style={{
                  display: "block",
                  marginTop: 7,
                  color: "color-mix(in srgb, var(--hdud-muted) 78%, transparent)",
                  fontSize: 11,
                  lineHeight: 1.25,
                  fontWeight: 820,
                }}
              >
                {item.meta}
              </span>
            ) : null}
          </span>
        </button>
      ))}
    </div>
  );
}
