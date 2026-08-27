// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryEditorialComposer.tsx

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

export type StoryEditorialComposerProps = {
  editing: boolean;
  title: string;
  subtitle?: string | null;
  content: string;
  onTitleChange?: (value: string) => void;
  onSubtitleChange?: (value: string) => void;
  onContentChange?: (value: string) => void;
};

const shell: CSSProperties = {
  width: "100%",
  maxWidth: 1100,
  margin: "34px auto 0",
};

const manuscript: CSSProperties = {
  background: "rgba(255,255,255,0.78)",
  borderRadius: 34,
  border: "1px solid rgba(15,23,42,0.055)",
  boxShadow: "0 34px 110px rgba(15,23,42,0.052)",
  padding: "clamp(54px, 7vw, 86px) clamp(28px, 8vw, 120px) clamp(72px, 10vw, 132px)",
};

const titleInput: CSSProperties = {
  width: "100%",
  maxWidth: 860,
  margin: "0 auto",
  display: "block",
  border: 0,
  outline: "none",
  background: "transparent",
  color: "#0f172a",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: "clamp(38px, 4.6vw, 64px)",
  lineHeight: 1.04,
  letterSpacing: "-0.055em",
  fontWeight: 760,
};

const subtitleInput: CSSProperties = {
  ...titleInput,
  marginTop: 18,
  color: "#64748b",
  fontSize: "clamp(17px, 1.65vw, 22px)",
  lineHeight: 1.58,
  letterSpacing: "-0.012em",
  fontWeight: 520,
};

const contentTextarea: CSSProperties = {
  width: "100%",
  minHeight: 420,
  height: "auto",
  overflow: "hidden",
  border: 0,
  outline: "none",
  resize: "none",
  background: "transparent",
  color: "#1e293b",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: "clamp(22px, 2.05vw, 28px)",
  lineHeight: 2.02,
  letterSpacing: "-0.012em",
  fontWeight: 430,
  maxWidth: 860,
  margin: "52px auto 0",
  display: "block",
};

const readTitle: CSSProperties = {
  margin: "0 auto",
  maxWidth: 860,
  color: "#0f172a",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: "clamp(38px, 4.6vw, 64px)",
  lineHeight: 1.04,
  letterSpacing: "-0.055em",
  fontWeight: 760,
};

const readSubtitle: CSSProperties = {
  margin: "18px auto 0",
  maxWidth: 820,
  color: "#64748b",
  fontSize: "clamp(17px, 1.65vw, 22px)",
  lineHeight: 1.58,
  letterSpacing: "-0.012em",
  fontWeight: 520,
};

const readContent: CSSProperties = {
  whiteSpace: "pre-wrap",
  color: "#1e293b",
  fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  fontSize: "clamp(22px, 2.05vw, 28px)",
  lineHeight: 2.02,
  letterSpacing: "-0.012em",
  maxWidth: 860,
  margin: "52px auto 0",
};

function autoResize(target: HTMLTextAreaElement | null) {
  if (!target) return;
  target.style.height = "0px";
  target.style.height = `${Math.max(target.scrollHeight, 420)}px`;
}

export default function StoryEditorialComposer(props: StoryEditorialComposerProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    autoResize(ref.current);
  }, [props.content, props.editing]);

  const title = String(props.title || "").trim();
  const subtitle = String(props.subtitle || "").trim();
  const content = String(props.content || "").trim();

  return (
    <section style={shell}>
      <article style={manuscript}>
        {props.editing ? (
          <>
            <input
              value={props.title}
              onChange={(event) => props.onTitleChange?.(event.target.value)}
              placeholder="Título da História"
              style={titleInput}
            />
            <input
              value={props.subtitle || ""}
              onChange={(event) => props.onSubtitleChange?.(event.target.value)}
              placeholder="Subtítulo editorial"
              style={subtitleInput}
            />
            <textarea
              ref={ref}
              value={props.content}
              onChange={(event) => {
                props.onContentChange?.(event.target.value);
                autoResize(event.currentTarget);
              }}
              placeholder="A História Viva será escrita aqui."
              style={contentTextarea}
            />
          </>
        ) : (
          <>
            <h1 style={readTitle}>{title || "História sem título"}</h1>
            {subtitle ? <p style={readSubtitle}>{subtitle}</p> : null}
            <div style={readContent}>{content || "Gere a História para iniciar a revisão editorial."}</div>
          </>
        )}
      </article>
    </section>
  );
}
