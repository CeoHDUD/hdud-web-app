import React, { type CSSProperties } from "react";

type Props = {
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
};

export default function IdentityPage({
  children,
  className = "",
  style,
  ariaLabel,
}: Props) {
  return (
    <div
      className={`hdud-page hdud-identity-page ${className}`.trim()}
      style={style}
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}
