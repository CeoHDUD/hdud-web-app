// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryEditorialDiffModal.tsx

import type { CSSProperties } from "react";

export type StoryDiffRow = { t: "eq" | "add" | "del"; v: string };

export type StoryEditorialDiffModalProps = {
  open: boolean;
  title?: string;
  subtitle?: string;
  rows: StoryDiffRow[];
  onClose?: () => void;
};

const backdrop: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 80,
  background: "rgba(15,23,42,0.44)",
  backdropFilter: "blur(10px)",
  display: "grid",
  placeItems: "center",
  padding: 18,
};

const modal: CSSProperties = {
  width: "min(1080px, 100%)",
  maxHeight: "min(760px, calc(100vh - 44px))",
  borderRadius: 28,
  background: "rgba(255,255,255,0.96)",
  border: "1px solid rgba(255,255,255,0.7)",
  boxShadow: "0 40px 120px rgba(15,23,42,0.22)",
  overflow: "hidden",
  display: "grid",
  gridTemplateRows: "auto 1fr",
};

function rowStyle(t: StoryDiffRow["t"]): CSSProperties {
  if (t === "add") return { background: "rgba(220,252,231,0.62)", color: "#14532d" };
  if (t === "del") return { background: "rgba(254,226,226,0.62)", color: "#7f1d1d", textDecoration: "line-through" };
  return { background: "transparent", color: "#334155" };
}

export default function StoryEditorialDiffModal(props: StoryEditorialDiffModalProps) {
  if (!props.open) return null;

  return (
    <div style={backdrop} onClick={props.onClose}>
      <section style={modal} onClick={(event) => event.stopPropagation()}>
        <header
          style={{
            padding: "20px 22px",
            borderBottom: "1px solid rgba(15,23,42,0.08)",
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            alignItems: "flex-start",
          }}
        >
          <div>
            <h2 style={{ margin: 0, color: "#0f172a", fontSize: 20, fontWeight: 950 }}>
              {props.title || "Comparação editorial"}
            </h2>
            {props.subtitle ? (
              <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 13, lineHeight: 1.5 }}>
                {props.subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={props.onClose}
            style={{
              border: "1px solid rgba(15,23,42,0.12)",
              background: "#fff",
              borderRadius: 12,
              padding: "9px 12px",
              cursor: "pointer",
              fontWeight: 900,
            }}
          >
            Fechar
          </button>
        </header>

        <div style={{ overflow: "auto", padding: 22 }}>
          <div style={{ display: "grid", gap: 4, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 13, lineHeight: 1.7 }}>
            {props.rows.length ? (
              props.rows.map((row, index) => (
                <div
                  key={`${row.t}-${index}-${row.v.slice(0, 18)}`}
                  style={{
                    ...rowStyle(row.t),
                    borderRadius: 10,
                    padding: "6px 9px",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  <strong>{row.t === "add" ? "+ " : row.t === "del" ? "- " : "  "}</strong>
                  {row.v}
                </div>
              ))
            ) : (
              <div style={{ color: "#64748b" }}>Sem diferenças relevantes.</div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
