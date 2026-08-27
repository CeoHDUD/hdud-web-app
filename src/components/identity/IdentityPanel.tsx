import React, { type CSSProperties } from "react";

type Props = {
  children: React.ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: "section" | "article" | "aside" | "div";
  ariaLabel?: string;
};

export default function IdentityPanel({ children, className = "", style, as = "section", ariaLabel }: Props) {
  const Tag = as;
  return (
    <Tag className={`hdud-identity-panel ${className}`.trim()} style={style} aria-label={ariaLabel}>
      {children}
    </Tag>
  );
}
