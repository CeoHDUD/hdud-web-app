// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialToolbar.tsx

import React, { type CSSProperties } from "react";

type EditorialToolbarProps = {
  children: React.ReactNode;
  align?: "left" | "right" | "between";
  wrap?: boolean;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialToolbar({
  children,
  align = "between",
  wrap = true,
  className = "",
  style,
}: EditorialToolbarProps) {
  return (
    <div
      className={`hdud-hes-toolbar ${className}`.trim()}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "space-between",
        gap: 10,
        flexWrap: wrap ? "wrap" : "nowrap",
        minWidth: 0,
        width: "100%",
        ...style,
      }}
    >
      {children}
    </div>
  );
}
