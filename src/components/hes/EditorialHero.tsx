// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialHero.tsx

import React, { type CSSProperties } from "react";

type EditorialHeroMetric = {
  label: string;
  value: React.ReactNode;
};

type EditorialHeroProps = {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  metrics?: EditorialHeroMetric[];
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialHero({
  eyebrow,
  title,
  subtitle,
  metrics = [],
  actions,
  children,
  className = "",
  style,
}: EditorialHeroProps) {
  return (
    <>
      <style>{`
        @media (max-width: 760px) {
          .hdud-hes-hero {
            align-items: flex-start !important;
            flex-direction: column !important;
            padding: 18px 18px 16px !important;
          }

          .hdud-hes-hero-title {
            font-size: 22px !important;
          }

          .hdud-hes-hero-actions {
            width: 100% !important;
          }

          .hdud-hes-hero-actions > * {
            width: 100% !important;
          }
        }
      `}</style>

      <section
        className={`hdud-hes-hero ${className}`.trim()}
        style={{
          padding: "20px 22px 18px",
          borderRadius: 24,
          border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
          background:
            "radial-gradient(520px 180px at 8% 0%, color-mix(in srgb, var(--hdud-accent-bg) 36%, transparent), transparent 72%), linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 99%, var(--hdud-surface)), color-mix(in srgb, var(--hdud-surface-2) 96%, var(--hdud-surface)))",
          boxShadow:
            "0 18px 44px color-mix(in srgb, var(--hdud-shadow-2) 11%, transparent), inset 0 1px 0 rgba(255,255,255,0.38)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 18,
          ...style,
        }}
      >
        <div style={{ minWidth: 0 }}>
          {eyebrow ? (
            <div
              style={{
                marginBottom: 8,
                fontSize: 11,
                fontWeight: 950,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--hdud-muted)",
              }}
            >
              {eyebrow}
            </div>
          ) : null}

          <h1
            className="hdud-hes-hero-title"
            style={{
              margin: 0,
              fontWeight: 980,
              fontSize: 24,
              letterSpacing: "-0.06em",
              lineHeight: 1.05,
              color: "var(--hdud-text)",
            }}
          >
            {title}
          </h1>

          {subtitle ? (
            <div
              style={{
                marginTop: 7,
                fontSize: 15,
                opacity: 0.74,
                fontWeight: 800,
                color: "var(--hdud-text)",
                lineHeight: 1.35,
              }}
            >
              {subtitle}
            </div>
          ) : null}

          {metrics.length ? (
            <div
              style={{
                marginTop: 13,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 10,
                fontSize: 12,
                fontWeight: 950,
                color: "var(--hdud-muted)",
              }}
            >
              {metrics.map((metric, index) => (
                <React.Fragment key={`${metric.label}-${index}`}>
                  {index > 0 ? <span style={{ color: "var(--hdud-tone-accent)" }}>•</span> : null}
                  <span title={metric.label}>{metric.value}</span>
                </React.Fragment>
              ))}
            </div>
          ) : null}

          {children}
        </div>

        {actions ? (
          <div
            className="hdud-hes-hero-actions"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 10,
              flexWrap: "wrap",
              flexShrink: 0,
            }}
          >
            {actions}
          </div>
        ) : null}
      </section>
    </>
  );
}
