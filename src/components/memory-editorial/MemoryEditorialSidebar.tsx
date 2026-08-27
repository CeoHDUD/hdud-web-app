// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryEditorialSidebar.tsx

import type { CSSProperties } from "react";

export type MemoryEditorialSidebarProps = {
  isPublished?: boolean;
  isPublicable?: boolean;
  pendingRequirements?: string[];
  wordCount?: number;
  versionNumber?: number | null;
  audioCount?: number;
  hasImage?: boolean;
  onOpenVersions?: () => void;
  onOpenDiff?: () => void;
  onFocusAudio?: () => void;
};

const card: CSSProperties = {
  borderRadius: 22,
  border: "1px solid rgba(15,23,42,0.075)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.76), rgba(255,255,255,0.62))",
  boxShadow: "0 18px 44px rgba(15,23,42,0.045)",
  overflow: "hidden",
  backdropFilter: "blur(20px)",
};

const btn: CSSProperties = {
  width: "100%",
  border: "1px solid rgba(15,23,42,0.10)",
  borderRadius: 16,
  background: "rgba(248,250,252,0.86)",
  padding: "12px 13px",
  color: "#0f172a",
  cursor: "pointer",
  textAlign: "left",
  fontWeight: 900,
};

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      style={{
        border: "1px solid rgba(15,23,42,0.075)",
        borderRadius: 16,
        padding: 14,
        background: "rgba(248,250,252,0.64)",
      }}
    >
      <div
        style={{
          color: "#64748b",
          fontSize: 11,
          fontWeight: 950,
          textTransform: "uppercase",
          letterSpacing: ".12em",
        }}
      >
        {label}
      </div>
      <div style={{ marginTop: 6, color: "#0f172a", fontSize: 18, fontWeight: 950 }}>{value}</div>
    </div>
  );
}

export default function MemoryEditorialSidebar(props: MemoryEditorialSidebarProps) {
  const pending = Array.isArray(props.pendingRequirements) ? props.pendingRequirements : [];

  return (
    <aside style={{ display: "grid", gap: 14, alignContent: "start" }}>
      <section style={card}>
        <div style={{ padding: 16, borderBottom: "1px solid rgba(15,23,42,0.055)" }}>
          <div style={{ color: "#0f172a", fontWeight: 950, fontSize: 14 }}>Runtime editorial</div>
          <div style={{ marginTop: 5, color: "#64748b", fontSize: 12, lineHeight: 1.5, fontWeight: 650 }}>
            Leitura silenciosa da memória. Sem substituir a voz do autor.
          </div>
        </div>

        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <div
            style={{
              borderRadius: 16,
              padding: 14,
              border: props.isPublicable
                ? "1px solid rgba(22,101,52,0.18)"
                : "1px solid rgba(180,83,9,0.18)",
              background: props.isPublicable ? "rgba(240,253,244,0.66)" : "rgba(255,251,235,0.72)",
              color: props.isPublicable ? "#166534" : "#92400e",
              fontWeight: 850,
              lineHeight: 1.48,
            }}
          >
            {props.isPublished
              ? "Memória publicada e distribuída."
              : props.isPublicable
                ? "Memória publicável. O autor decide quando distribuir."
                : "Memória ainda em lapidação editorial."}
          </div>

          {pending.length ? (
            <div style={{ display: "grid", gap: 8 }}>
              {pending.map((item) => (
                <div key={item} style={{ color: "#92400e", fontSize: 12, fontWeight: 750 }}>
                  • {item}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section style={card}>
        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Metric label="Palavras" value={props.wordCount ?? 0} />
            <Metric label="Versão" value={props.versionNumber ? `v${props.versionNumber}` : "—"} />
            <Metric label="Áudios" value={props.audioCount ?? 0} />
            <Metric label="Imagem" value={props.hasImage ? "Sim" : "Não"} />
          </div>
        </div>
      </section>

      <section style={card}>
        <div style={{ padding: 16, display: "grid", gap: 10 }}>
          <div style={{ color: "#0f172a", fontWeight: 950 }}>Ações editoriais</div>

          <button type="button" style={btn} onClick={props.onOpenVersions}>
            Ver linha do tempo de versões
          </button>

          <button type="button" style={btn} onClick={props.onOpenDiff}>
            Comparar versões
          </button>

          <button type="button" style={btn} onClick={props.onFocusAudio}>
            Trabalhar voz / transcrição
          </button>
        </div>
      </section>

      <section style={card}>
        <div style={{ padding: 16 }}>
          <div style={{ color: "#0f172a", fontWeight: 950, marginBottom: 8 }}>IA editorial</div>
          <div style={{ color: "#64748b", fontSize: 12, lineHeight: 1.65, fontWeight: 650 }}>
            Preparada para receber análise de fluidez, preservação de voz, continuidade autobiográfica e recorrências simbólicas.
          </div>
        </div>
      </section>
    </aside>
  );
}
