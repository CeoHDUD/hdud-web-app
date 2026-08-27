import React from "react";

export default function NetworkSidebar({ children }: { children?: React.ReactNode }) {
  return <aside style={styles.sidebar}>{children}</aside>;
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: { display: "grid", gap: 14, alignContent: "start", minWidth: 0 },
};
