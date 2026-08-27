import type { CSSProperties } from "react";

export type BookPreviewChapter = {
  chapter_id: number;
  title: string;
  description?: string | null;
};

export type BookPreviewSelectedChapter = {
  chapter_id: number;
  sort_order: number;
  part_title: string | null;
};

type Props = {
  title: string;
  subtitle?: string | null;
  synopsis?: string | null;
  chapters: BookPreviewChapter[];
  selectedChapters: BookPreviewSelectedChapter[];
};

function makePartKey(part?: string | null) {
  return String(part || "Livro").trim() || "Livro";
}

function compactText(value?: string | null, max = 220) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function getChapter(chapters: BookPreviewChapter[], chapterId: number) {
  return chapters.find((chapter) => Number(chapter.chapter_id) === Number(chapterId)) || null;
}

const cardStyle: CSSProperties = {
  width: "100%",
  maxWidth: 860,
  margin: "12px auto 0",
  boxSizing: "border-box",
  borderRadius: 24,
  border: "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
  background: "var(--hdud-card)",
  boxShadow: "var(--hdud-shadow-0)",
  overflow: "hidden",
};

const labelStyle: CSSProperties = {
  fontSize: 11,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  fontWeight: 950,
  color: "var(--hdud-muted)",
};

export default function BookPreview({ title, subtitle, synopsis, chapters, selectedChapters }: Props) {
  const groups = new Map<string, BookPreviewSelectedChapter[]>();
  const sorted = selectedChapters.slice().sort((a, b) => a.sort_order - b.sort_order);

  for (const item of sorted) {
    const key = makePartKey(item.part_title);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }

  const grouped = Array.from(groups.entries()).map(([partTitle, items]) => ({ partTitle, items }));

  return (
    <section className="hdud-card" style={{ ...cardStyle, padding: 18 }} aria-label="Preview do Livro Vivo">
      <div style={labelStyle}>Preview do Livro Vivo</div>
      <h2 style={{ margin: "7px 0 0", fontSize: 24, lineHeight: 1.05, letterSpacing: "-0.055em", fontWeight: 980 }}>
        {title || "Meu Livro Vivo"}
      </h2>
      {subtitle ? <p style={{ margin: "6px 0 0", color: "var(--hdud-muted)", fontWeight: 760 }}>{subtitle}</p> : null}
      {synopsis ? <p style={{ margin: "10px 0 0", lineHeight: 1.5, fontWeight: 740 }}>{compactText(synopsis, 280)}</p> : null}

      {grouped.length ? (
        <div style={{ marginTop: 14, display: "grid", gap: 14 }}>
          {grouped.map((group, groupIndex) => (
            <div key={`${group.partTitle}-${groupIndex}`} style={{ borderRadius: 18, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", overflow: "hidden" }}>
              <div style={{ padding: "11px 13px", background: "var(--hdud-surface-2)", fontSize: 11, fontWeight: 950, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                {group.partTitle}
              </div>
              <div style={{ display: "grid" }}>
                {group.items.map((item, index) => {
                  const chapter = getChapter(chapters, item.chapter_id);
                  return (
                    <div key={`${item.chapter_id}-${index}`} style={{ padding: 13, borderTop: index ? "1px solid var(--hdud-border)" : 0 }}>
                      <strong>{String(index + 1).padStart(2, "0")}. {chapter?.title || `Capítulo ${item.chapter_id}`}</strong>
                      <div style={{ marginTop: 5, fontSize: 12, color: "var(--hdud-muted)", fontWeight: 740, lineHeight: 1.36 }}>
                        {compactText(chapter?.description, 170) || "Capítulo real selecionado para compor o Livro Vivo."}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ marginTop: 14, borderRadius: 16, border: "1px dashed var(--hdud-border)", background: "var(--hdud-surface)", padding: 14 }}>
          Selecione capítulos reais para visualizar a estrutura do Livro Vivo.
        </div>
      )}
    </section>
  );
}
