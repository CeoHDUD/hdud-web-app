import type { CSSProperties } from "react";

export type BookStructureChapterItem = {
  chapter_id: number;
  title: string;
  description?: string | null;
  status?: string | null;
  publication_status?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

export type BookStructureSelectedChapter = {
  chapter_id: number;
  sort_order: number;
  part_title: string | null;
};

type Props = {
  chapters: BookStructureChapterItem[];
  selectedChapters: BookStructureSelectedChapter[];
  onOpenChapters: () => void;
};

function safeDateMs(value: any): number | null {
  if (!value) return null;
  const d1 = new Date(value);
  if (!Number.isNaN(d1.getTime())) return d1.getTime();
  const d2 = new Date(String(value).replace(" ", "T"));
  if (!Number.isNaN(d2.getTime())) return d2.getTime();
  return null;
}

function firstHumanFragment(content: string, max = 150): string {
  const t = String(content ?? "").trim();
  if (!t) return "";
  const line = t.split(/\n+/).map((x) => x.trim()).filter(Boolean)[0] || "";
  const sentence = line.split(/(?<=[\.\!\?…])\s+/)[0] || line;
  const clean = sentence.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function isPublishedStatus(status?: string | null) {
  const s = String(status || "").trim().toUpperCase();
  return s === "PUBLIC" || s === "PUBLISHED" || s === "SHARED";
}

function isPublishedChapter(chapter: BookStructureChapterItem) {
  return isPublishedStatus(chapter.publication_status || chapter.status);
}

function statusLabel(status?: string | null) {
  const s = String(status || "DRAFT").trim().toUpperCase();
  if (s === "PUBLIC" || s === "PUBLISHED") return "Publicado";
  if (s === "SHARED") return "Compartilhado";
  return "Rascunho";
}

function byRecentThenTitle(a: BookStructureChapterItem, b: BookStructureChapterItem) {
  const da = safeDateMs(a.updated_at || a.published_at || a.created_at) ?? 0;
  const db = safeDateMs(b.updated_at || b.published_at || b.created_at) ?? 0;
  if (db !== da) return db - da;
  return String(a.title || "").localeCompare(String(b.title || ""), "pt-BR");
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

export default function BookStructure({ chapters, selectedChapters, onOpenChapters }: Props) {
  const selectedIds = new Set(selectedChapters.map((x) => Number(x.chapter_id)));
  const visible = chapters.slice().sort(byRecentThenTitle).slice(0, 7);

  return (
    <section className="hdud-card" style={{ ...cardStyle, padding: 18 }} aria-label="Jornada dos capítulos">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <div style={labelStyle}>Capítulos em evolução</div>
          <h2 style={{ margin: "6px 0 0", fontSize: 24, lineHeight: 1.05, letterSpacing: "-0.055em", fontWeight: 980 }}>
            A estrutura do livro começa pelos capítulos reais.
          </h2>
          <p style={{ margin: "7px 0 0", color: "color-mix(in srgb, var(--hdud-text) 68%, transparent)", fontSize: 13, lineHeight: 1.45, fontWeight: 720 }}>
            Esta visão mostra o que já pode sustentar o Livro Vivo sem inventar texto e sem quebrar rastreabilidade.
          </p>
        </div>
        <button className="hdud-btn" type="button" onClick={onOpenChapters} style={{ borderRadius: 14, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", fontWeight: 900 }}>
          Ver capítulos
        </button>
      </div>

      {visible.length ? (
        <div style={{ marginTop: 15, display: "grid", gap: 9 }}>
          {visible.map((chapter, index) => {
            const selected = selectedIds.has(Number(chapter.chapter_id));
            const published = isPublishedChapter(chapter);

            return (
              <div
                key={chapter.chapter_id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "34px minmax(0, 1fr) auto",
                  gap: 11,
                  alignItems: "center",
                  borderRadius: 18,
                  border: selected
                    ? "1px solid color-mix(in srgb, var(--hdud-tone-accent) 28%, var(--hdud-border))"
                    : "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
                  background: selected
                    ? "color-mix(in srgb, var(--hdud-tone-accent-soft) 50%, var(--hdud-card))"
                    : "color-mix(in srgb, var(--hdud-surface) 74%, transparent)",
                  padding: "12px 13px",
                }}
              >
                <div style={{ width: 30, height: 30, borderRadius: 999, display: "grid", placeItems: "center", border: "1px solid var(--hdud-border)", background: "var(--hdud-card)", fontWeight: 950, fontSize: 12 }}>
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 950, lineHeight: 1.22 }}>{chapter.title}</div>
                  <div style={{ marginTop: 4, color: "var(--hdud-muted)", fontSize: 12, fontWeight: 720, lineHeight: 1.34 }}>
                    {firstHumanFragment(chapter.description || "", 125) || "Capítulo real aguardando descrição editorial."}
                  </div>
                </div>
                <span style={{ borderRadius: 999, padding: "6px 9px", border: "1px solid var(--hdud-border)", background: "var(--hdud-card)", fontSize: 10, fontWeight: 950, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                  {selected ? "No livro" : statusLabel(chapter.publication_status || chapter.status)} · {published ? "real" : "draft"}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ marginTop: 14, borderRadius: 16, border: "1px dashed var(--hdud-border)", background: "var(--hdud-surface)", padding: 14 }}>
          Nenhum capítulo encontrado. O Livro Vivo começa quando capítulos reais nascem das memórias.
        </div>
      )}
    </section>
  );
}
