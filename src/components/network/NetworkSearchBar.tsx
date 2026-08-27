import React from "react";

export default function NetworkSearchBar({ value, onChange, searching }: { value: string; onChange: (value: string) => void; searching?: boolean }) {
  return (
    <label style={styles.wrap}>
      <span style={styles.label}>Buscar na rede</span>
      <div style={styles.inputShell}>
        <span aria-hidden style={styles.icon}>⌕</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Nome, email ou código de autor" style={styles.input} />
        {searching ? <span style={styles.status}>buscando</span> : null}
      </div>
    </label>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrap: { display: "grid", gap: 7, marginBottom: 14 },
  label: { fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: 950, color: "var(--hdud-muted)" },
  inputShell: { display: "flex", alignItems: "center", gap: 9, border: "1px solid var(--hdud-border)", borderRadius: 18, background: "var(--hdud-surface-2)", padding: "0 12px" },
  icon: { color: "var(--hdud-muted)", fontWeight: 950 },
  input: { flex: 1, minWidth: 0, minHeight: 44, border: 0, outline: 0, background: "transparent", color: "var(--hdud-text)", font: "inherit", fontWeight: 800 },
  status: { fontSize: 11, color: "var(--hdud-muted)", fontWeight: 900 },
};
