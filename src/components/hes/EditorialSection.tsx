// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialSection.tsx

import React, { type CSSProperties } from "react";

type EditorialSectionProps = {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
  contentStyle?: CSSProperties;
};

export default function EditorialSection({
  title,
  subtitle,
  actions,
  children,
  className = "",
  style,
  contentStyle,
}: EditorialSectionProps) {
  const hasHeader = !!title || !!subtitle || !!actions;

  return (
    <section
      className={`hdud-hes-section ${className}`.trim()}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        width: "100%",
        minWidth: 0,
        ...style,
      }}
    >
      {hasHeader ? (
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ minWidth: 0 }}>
            {title ? (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  aria-hidden
                  style={{
                    color: "var(--hdud-tone-accent)",
                    fontSize: 22,
                    lineHeight: 1,
                    fontWeight: 950,
                  }}
                >
                  ⌁
                </span>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 13,
                    fontWeight: 980,
                    letterSpacing: "0.08em",
                    color: "color-mix(in srgb, var(--hdud-text) 82%, transparent)",
                  }}
                >
                  {title}
                </h2>
              </div>
            ) : null}

            {subtitle ? (
              <div
                style={{
                  marginTop: title ? 7 : 0,
                  color: "var(--hdud-muted)",
                  fontSize: 13,
                  fontWeight: 780,
                  lineHeight: 1.45,
                }}
              >
                {subtitle}
              </div>
            ) : null}
          </div>

          {actions ? (
            <div style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {actions}
            </div>
          ) : null}
        </div>
      ) : null}

      <div style={{ minWidth: 0, width: "100%", ...contentStyle }}>{children}</div>
    </section>
  );
}
