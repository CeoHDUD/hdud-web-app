// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialPanel.tsx

import React, { type CSSProperties } from "react";

type EditorialPanelProps = {
  children: React.ReactNode;
  variant?: "default" | "soft" | "flat" | "empty";
  padding?: number | string;
  radius?: number;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
};

export default function EditorialPanel({
  children,
  variant = "default",
  padding = 18,
  radius = 24,
  className = "",
  style,
  onClick,
}: EditorialPanelProps) {
  const isEmpty = variant === "empty";
  const isFlat = variant === "flat";
  const isSoft = variant === "soft";

  const panelStyle: CSSProperties = {
    border: isEmpty ? "1px dashed var(--hdud-border)" : "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)",
    background: isEmpty
      ? "var(--hdud-tone-page-bg)"
      : isFlat
        ? "var(--hdud-tone-page-bg)"
        : isSoft
          ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 99%, var(--hdud-surface)), color-mix(in srgb, var(--hdud-surface-2) 94%, var(--hdud-surface)))"
          : "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 99%, var(--hdud-surface)), color-mix(in srgb, var(--hdud-surface-2) 95%, var(--hdud-surface)))",
    borderRadius: radius,
    padding,
    boxShadow: isEmpty || isFlat
      ? "none"
      : "0 18px 46px color-mix(in srgb, var(--hdud-shadow-2) 11%, transparent), inset 0 1px 0 rgba(255,255,255,0.36)",
    minWidth: 0,
    width: "100%",
    boxSizing: "border-box",
    cursor: onClick ? "pointer" : undefined,
    ...style,
  };

  return (
    <div className={`hdud-hes-panel ${className}`.trim()} style={panelStyle} onClick={onClick}>
      {children}
    </div>
  );
}
