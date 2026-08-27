// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialButton.tsx

import React, { type CSSProperties } from "react";

type EditorialButtonProps = {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary" | "ghost";
  title?: string;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialButton({
  children,
  onClick,
  disabled,
  type = "button",
  variant = "secondary",
  title,
  className = "",
  style,
}: EditorialButtonProps) {
  const isPrimary = variant === "primary";
  const isGhost = variant === "ghost";

  return (
    <button
      type={type}
      className={`hdud-hes-button ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        appearance: "none",
        border: isPrimary
          ? "1px solid var(--hdud-tone-accent-border)"
          : isGhost
            ? "1px solid transparent"
            : "1px solid var(--hdud-border)",
        background: isPrimary
          ? "linear-gradient(180deg, var(--hdud-tone-accent-soft) 0%, var(--hdud-tone-accent-soft-2) 100%)"
          : isGhost
            ? "transparent"
            : "var(--hdud-surface-2)",
        color: isPrimary ? "var(--hdud-tone-accent-text)" : "var(--hdud-text)",
        minHeight: 46,
        borderRadius: 16,
        padding: "10px 14px",
        fontSize: 14,
        fontWeight: 950,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.68 : 1,
        boxShadow: isPrimary ? "var(--hdud-shadow-0)" : "none",
        transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease, background 160ms ease",
        ...style,
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        e.currentTarget.style.transform = "translateY(-1px)";
        e.currentTarget.style.boxShadow = isPrimary ? "var(--hdud-shadow-1)" : "var(--hdud-shadow-0)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = isPrimary ? "var(--hdud-shadow-0)" : "none";
      }}
    >
      {children}
    </button>
  );
}
