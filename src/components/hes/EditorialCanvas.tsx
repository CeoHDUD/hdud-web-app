// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialCanvas.tsx

import React, { type CSSProperties } from "react";

type EditorialCanvasProps = {
  children: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  variant?: "page" | "manuscript" | "plain";
  className?: string;
  style?: CSSProperties;
  bodyStyle?: CSSProperties;
};

export default function EditorialCanvas({
  children,
  title,
  subtitle,
  actions,
  footer,
  variant = "page",
  className = "",
  style,
  bodyStyle,
}: EditorialCanvasProps) {
  const hasHeader = !!title || !!subtitle || !!actions;
  const isPlain = variant === "plain";
  const isManuscript = variant === "manuscript";

  return (
    <article
      className={`hdud-hes-canvas ${className}`.trim()}
      style={{
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        borderRadius: isPlain ? 0 : isManuscript ? 30 : 26,
        border: isPlain ? "0" : "1px solid color-mix(in srgb, var(--hdud-border) 64%, transparent)",
        background: isPlain
          ? "transparent"
          : isManuscript
            ? "var(--hdud-tone-page-bg)"
            : "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 99%, var(--hdud-surface)), color-mix(in srgb, var(--hdud-surface-2) 95%, var(--hdud-surface)))",
        boxShadow: isPlain ? "none" : "0 18px 46px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent), inset 0 1px 0 rgba(255,255,255,0.28)",
        overflow: "hidden",
        ...style,
      }}
    >
      {hasHeader ? (
        <header
          style={{
            padding: isManuscript ? "22px 24px 10px" : "18px 20px 10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 14,
            flexWrap: "wrap",
            borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 42%, transparent)",
          }}
        >
          <div style={{ minWidth: 0 }}>
            {title ? (
              <h2
                style={{
                  margin: 0,
                  color: "var(--hdud-text)",
                  fontSize: isManuscript ? 22 : 18,
                  lineHeight: 1.08,
                  letterSpacing: "-0.045em",
                  fontWeight: 980,
                }}
              >
                {title}
              </h2>
            ) : null}

            {subtitle ? (
              <div
                style={{
                  marginTop: 7,
                  color: "var(--hdud-muted)",
                  fontSize: 13,
                  lineHeight: 1.45,
                  fontWeight: 780,
                }}
              >
                {subtitle}
              </div>
            ) : null}
          </div>

          {actions ? (
            <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
              {actions}
            </div>
          ) : null}
        </header>
      ) : null}

      <div
        style={{
          padding: isPlain ? 0 : isManuscript ? "24px" : "20px",
          minWidth: 0,
          ...bodyStyle,
        }}
      >
        {children}
      </div>

      {footer ? (
        <footer
          style={{
            padding: "12px 20px 16px",
            borderTop: "1px solid color-mix(in srgb, var(--hdud-border) 42%, transparent)",
            color: "var(--hdud-muted)",
            fontSize: 12,
            fontWeight: 780,
          }}
        >
          {footer}
        </footer>
      ) : null}
    </article>
  );
}
