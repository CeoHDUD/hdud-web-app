// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialInspectorLayout.tsx

import React, { type CSSProperties } from "react";

type EditorialInspectorLayoutProps = {
  children: React.ReactNode;
  inspector?: React.ReactNode;
  inspectorWidth?: number;
  gap?: number;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialInspectorLayout({
  children,
  inspector,
  inspectorWidth = 360,
  gap = 18,
  className = "",
  style,
}: EditorialInspectorLayoutProps) {
  const hasInspector = !!inspector;

  return (
    <>
      <style>{`
        @media (max-width: 1080px) {
          .hdud-hes-inspector-layout {
            grid-template-columns: minmax(0, 1fr) !important;
          }

          .hdud-hes-inspector-aside {
            position: relative !important;
            top: auto !important;
          }
        }
      `}</style>

      <div
        className={`hdud-hes-inspector-layout ${className}`.trim()}
        style={{
          width: "100%",
          minWidth: 0,
          display: "grid",
          gridTemplateColumns: hasInspector ? `minmax(0, 1fr) minmax(280px, ${inspectorWidth}px)` : "minmax(0, 1fr)",
          gap,
          alignItems: "start",
          ...style,
        }}
      >
        <div style={{ minWidth: 0 }}>{children}</div>

        {hasInspector ? (
          <aside
            className="hdud-hes-inspector-aside"
            style={{
              minWidth: 0,
              position: "sticky",
              top: 18,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            {inspector}
          </aside>
        ) : null}
      </div>
    </>
  );
}
