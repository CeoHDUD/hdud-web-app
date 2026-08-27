// C:\HDUD_DATA\hdud-web-app\src\components\hes\EditorialWorkspace.tsx

import React, { type CSSProperties } from "react";

type EditorialWorkspaceProps = {
  children: React.ReactNode;
  aside?: React.ReactNode;
  maxWidth?: number;
  contentMaxWidth?: number;
  asideWidth?: number;
  gap?: number;
  className?: string;
  style?: CSSProperties;
};

export default function EditorialWorkspace({
  children,
  aside,
  maxWidth = 1400,
  contentMaxWidth,
  asideWidth = 430,
  gap = 22,
  className = "",
  style,
}: EditorialWorkspaceProps) {
  const hasAside = !!aside;

  const workspaceStyle: CSSProperties = {
    width: "100%",
    maxWidth,
    margin: "0 auto",
    boxSizing: "border-box",
    padding: "0 6px 36px",
    display: "grid",
    gridTemplateColumns: hasAside ? `minmax(0, 1fr) minmax(360px, ${asideWidth}px)` : "minmax(0, 1fr)",
    gap,
    alignItems: "start",
    justifyContent: "center",
    ...style,
  };

  const mainStyle: CSSProperties = {
    minWidth: 0,
    width: "100%",
    maxWidth: contentMaxWidth,
    display: "flex",
    flexDirection: "column",
    gap: 18,
  };

  return (
    <>
      <style>{`
        @media (max-width: 1180px) {
          .hdud-hes-workspace {
            grid-template-columns: minmax(0, 1fr) !important;
            max-width: 860px !important;
          }

          .hdud-hes-workspace-aside {
            position: relative !important;
            top: auto !important;
          }
        }

        @media (max-width: 760px) {
          .hdud-hes-workspace {
            padding: 0 0 24px !important;
          }

          .hdud-hes-workspace-main {
            gap: 14px !important;
          }
        }
      `}</style>

      <div className={`hdud-hes-workspace ${className}`.trim()} style={workspaceStyle}>
        <main className="hdud-hes-workspace-main" style={mainStyle}>
          {children}
        </main>

        {hasAside ? (
          <aside
            className="hdud-hes-workspace-aside"
            style={{
              minWidth: 0,
              width: "100%",
              position: "sticky",
              top: 18,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {aside}
          </aside>
        ) : null}
      </div>
    </>
  );
}
