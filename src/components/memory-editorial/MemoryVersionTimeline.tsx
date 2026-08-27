// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryVersionTimeline.tsx

import type { CSSProperties } from "react";

export type MemoryVersionTimelineItem = {
  version_number: number;
  title?: string | null;
  content?: string | null;
  created_at?: string | null;
  created_by?: string | null;
};

export type MemoryVersionTimelineProps = {
  versions: MemoryVersionTimelineItem[];
  currentVersion?: number | null;
  publishedVersion?: number | null;
  formatDate?: (iso?: string | null) => string;
  onCompareWithCurrent?: (versionNumber: number) => void;
  onRestore?: (item: MemoryVersionTimelineItem) => void;
  canRestore?: boolean;
  restoring?: boolean;
};

const shell: CSSProperties = {
  borderRadius: 30,
  border: "1px solid rgba(15,23,42,0.09)",
  background: "rgba(255,255,255,0.82)",
  boxShadow: "0 34px 120px rgba(15,23,42,0.06)",
  overflow: "hidden",
  backdropFilter: "blur(14px)",
};

const ghostBtn: CSSProperties = {
  border: "1px solid rgba(15,23,42,0.12)",
  borderRadius: 13,
  padding: "10px 12px",
  background: "#ffffff",
  color: "#0f172a",
  cursor: "pointer",
  fontWeight: 850,
  fontSize: 13,
};

const dangerBtn: CSSProperties = {
  ...ghostBtn,
  border: "1px solid rgba(185,28,28,0.20)",
  background: "rgba(254,242,242,0.90)",
  color: "#991b1b",
};

function previewText(v?: string | null) {
  const s = String(v || "").replace(/\s+/g, " ").trim();
  if (!s) return "Versão sem conteúdo.";
  return s.length > 260 ? `${s.slice(0, 257).trim()}...` : s;
}

export default function MemoryVersionTimeline(props: MemoryVersionTimelineProps) {
  const sorted = [...(props.versions || [])].sort((a, b) => b.version_number - a.version_number);

  return (
    <section style={shell}>
      <div
        style={{
          padding: 22,
          borderBottom: "1px solid rgba(15,23,42,0.07)",
          background: "linear-gradient(180deg, rgba(248,250,252,0.94), rgba(255,255,255,0.88))",
        }}
      >
        <div style={{ color: "#0f172a", fontSize: 20, fontWeight: 950 }}>Linha do tempo editorial</div>
        <div style={{ marginTop: 5, color: "#64748b", fontSize: 13, fontWeight: 700 }}>
          Cada versão preserva uma etapa da construção autobiográfica.
        </div>
      </div>

      <div style={{ padding: 22 }}>
        {!sorted.length ? (
          <div style={{ color: "#64748b", fontWeight: 700 }}>Nenhuma versão encontrada.</div>
        ) : (
          <div style={{ display: "grid", gap: 26 }}>
            {sorted.map((v) => {
              const isCurrent = props.currentVersion === v.version_number;
              const isPublished = props.publishedVersion === v.version_number;

              return (
                <article
                  key={v.version_number}
                  style={{
                    position: "relative",
                    display: "grid",
                    gridTemplateColumns: "36px 1fr",
                    gap: 14,
                  }}
                >
                  <div style={{ display: "grid", justifyItems: "center" }}>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 999,
                        background: isCurrent ? "#0f172a" : "#ffffff",
                        border: "1px solid rgba(15,23,42,0.16)",
                        color: isCurrent ? "#ffffff" : "#0f172a",
                        display: "grid",
                        placeItems: "center",
                        fontSize: 11,
                        fontWeight: 950,
                      }}
                    >
                      v{v.version_number}
                    </div>
                    <div style={{ width: 1, minHeight: 92, background: "rgba(15,23,42,0.10)" }} />
                  </div>

                  <div
                    style={{
                      border: "1px solid rgba(15,23,42,0.08)",
                      borderRadius: 22,
                      padding: 16,
                      background: isCurrent ? "rgba(248,250,252,0.92)" : "rgba(255,255,255,0.82)",
                      backdropFilter: "blur(12px)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ color: "#0f172a", fontWeight: 950 }}>
                          {v.title || "Memória sem título"}
                        </div>
                        <div style={{ color: "#64748b", fontSize: 12, fontWeight: 750, marginTop: 4 }}>
                          {props.formatDate?.(v.created_at) || v.created_at || "—"}
                          {v.created_by ? ` • ${v.created_by}` : ""}
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {isCurrent ? (
                          <span
                            style={{
                              borderRadius: 999,
                              padding: "7px 10px",
                              background: "#0f172a",
                              color: "#ffffff",
                              fontSize: 12,
                              fontWeight: 900,
                            }}
                          >
                            Atual
                          </span>
                        ) : null}

                        {isPublished ? (
                          <span
                            style={{
                              borderRadius: 999,
                              padding: "7px 10px",
                              background: "rgba(240,253,244,0.94)",
                              color: "#166534",
                              fontSize: 12,
                              fontWeight: 900,
                            }}
                          >
                            Publicada
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <p style={{ margin: "12px 0 14px", color: "#475569", lineHeight: 1.65, fontSize: 14 }}>
                      {previewText(v.content)}
                    </p>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" style={ghostBtn} onClick={() => props.onCompareWithCurrent?.(v.version_number)}>
                        Comparar com atual
                      </button>

                      {props.canRestore ? (
                        <button type="button" style={dangerBtn} disabled={props.restoring} onClick={() => props.onRestore?.(v)}>
                          Restaurar esta versão
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
