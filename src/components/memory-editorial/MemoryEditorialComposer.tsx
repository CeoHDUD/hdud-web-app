// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryEditorialComposer.tsx

import type { CSSProperties } from "react";

export type MemoryEditorialComposerProps = {
  editing: boolean;
  title: string;
  content: string;
  lifePhase?: string;
  lifePhaseOptions?: Array<{ value: string; label: string }>;
  editorialHighlight?: boolean;
  onTitleChange?: (value: string) => void;
  onContentChange?: (value: string) => void;
  onLifePhaseChange?: (value: string) => void;
};

const EDITORIAL_RED = "#b91c1c";

const shell: CSSProperties = {
  borderRadius: 26,
  border: "1px solid rgba(15,23,42,0.035)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.96), rgba(255,255,255,0.90))",
  boxShadow: "0 42px 130px rgba(15,23,42,0.055)",
  overflow: "hidden",
};

const editorialBody: CSSProperties = {
  padding: "38px clamp(28px, 4.2vw, 64px)",
};

const label: CSSProperties = {
  color: "#64748b",
  fontSize: 12,
  fontWeight: 950,
  textTransform: "uppercase",
  letterSpacing: ".14em",
};

const titleInput: CSSProperties = {
  width: "100%",
  maxWidth: 940,
  margin: "0 auto",
  display: "block",
  border: 0,
  outline: "none",
  background: "transparent",
  color: "#0f172a",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: "clamp(28px, 3.4vw, 42px)",
  lineHeight: 1.08,
  letterSpacing: "-0.036em",
  fontWeight: 720,
};

const contentTextarea: CSSProperties = {
  width: "100%",
  minHeight: 180,
  height: "auto",
  overflow: "hidden",
  border: 0,
  outline: "none",
  resize: "none",
  background: "transparent",
  color: "#1e293b",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: 17,
  lineHeight: 1.86,
  letterSpacing: "-0.006em",
  fontWeight: 520,
  maxWidth: 940,
  margin: "0 auto",
  display: "block",
};

const readTitle: CSSProperties = {
  margin: "0 auto",
  maxWidth: 940,
  color: "#0f172a",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: "clamp(28px, 3.4vw, 42px)",
  lineHeight: 1.08,
  letterSpacing: "-0.036em",
  fontWeight: 720,
};

const readContent: CSSProperties = {
  whiteSpace: "pre-wrap",
  color: "#1e293b",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: 17,
  lineHeight: 1.86,
  letterSpacing: "-0.006em",
  maxWidth: 940,
  margin: "0 auto",
};

function autoResizeTextArea(target: HTMLTextAreaElement) {
  target.style.height = "0px";
  target.style.height = `${Math.max(target.scrollHeight, 180)}px`;
}

export default function MemoryEditorialComposer(
  props: MemoryEditorialComposerProps
) {
  const title = String(props.title || "").trim();
  const content = String(props.content || "").trim();

  const highlightStyle: CSSProperties = props.editorialHighlight
    ? {
        color: EDITORIAL_RED,
      }
    : {};

  return (
    <section style={shell}>
      <div
        style={{
          padding: "18px 24px",
          borderBottom: "1px solid rgba(15,23,42,0.055)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
          background:
            "linear-gradient(180deg, rgba(248,250,252,0.82), rgba(255,255,255,0.72))",
        }}
      >
        <div>
          <div style={label}>Escrita autobiográfica</div>
          <div
            style={{
              color: "#64748b",
              fontSize: 13,
              fontWeight: 750,
              marginTop: 4,
            }}
          >
            A IA pode lapidar depois. A primeira verdade continua sendo sua.
          </div>
        </div>

        {props.editing && props.lifePhaseOptions?.length ? (
          <select
            value={props.lifePhase || ""}
            onChange={(e) => props.onLifePhaseChange?.(e.target.value)}
            style={{
              border: "1px solid rgba(15,23,42,0.12)",
              borderRadius: 14,
              padding: "11px 12px",
              background: "#ffffff",
              color: "#0f172a",
              fontWeight: 800,
            }}
          >
            {props.lifePhaseOptions.map((x) => (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <div style={editorialBody}>
        {props.editing ? (
          <div style={{ display: "grid", gap: 26 }}>
            <input
              value={props.title}
              onChange={(e) => props.onTitleChange?.(e.target.value)}
              placeholder="Dê um título para esta memória"
              style={{
                ...titleInput,
                ...highlightStyle,
              }}
            />

            <div
              style={{
                maxWidth: 940,
                width: "100%",
                height: 1,
                margin: "0 auto",
                background:
                  "linear-gradient(90deg, rgba(15,23,42,0.13), rgba(15,23,42,0.015))",
              }}
            />

            <textarea
              value={props.content}
              onChange={(e) => props.onContentChange?.(e.target.value)}
              onInput={(e) => autoResizeTextArea(e.currentTarget)}
              onFocus={(e) => autoResizeTextArea(e.currentTarget)}
              placeholder="Escreva como você lembraria contando para alguém importante..."
              style={{
                ...contentTextarea,
                ...highlightStyle,
              }}
            />
          </div>
        ) : (
          <article style={{ display: "grid", gap: 26 }}>
            <h2
              style={{
                ...readTitle,
                ...highlightStyle,
              }}
            >
              {title || "Memória sem título"}
            </h2>

            <div
              style={{
                maxWidth: 940,
                width: "100%",
                height: 1,
                margin: "0 auto",
                background:
                  "linear-gradient(90deg, rgba(15,23,42,0.13), rgba(15,23,42,0.015))",
              }}
            />

            <div
              style={{
                ...readContent,
                ...highlightStyle,
              }}
            >
              {content ||
                "Esta memória ainda está esperando a primeira versão escrita pelo autor."}
            </div>
          </article>
        )}
      </div>
    </section>
  );
}