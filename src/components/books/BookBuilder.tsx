import type { CSSProperties } from "react";

export type BookBuilderBookItem = {
  book_id: number;
  title: string;
  subtitle?: string | null;
  synopsis?: string | null;
  status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  published_at?: string | null;
  chapter_count?: number | null;
  memory_count?: number | null;
};

export type BookBuilderChapterItem = {
  chapter_id: number;
  title: string;
  description?: string | null;
  status?: string | null;
  publication_status?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

export type BookBuilderSelectedChapter = {
  chapter_id: number;
  sort_order: number;
  part_title: string | null;
};

type Props = {
  books: BookBuilderBookItem[];
  chapters: BookBuilderChapterItem[];
  selectedBookId: number | null;
  title: string;
  subtitle: string;
  synopsis: string;
  selectedChapters: BookBuilderSelectedChapter[];
  saving: boolean;
  onTitleChange: (value: string) => void;
  onSubtitleChange: (value: string) => void;
  onSynopsisChange: (value: string) => void;
  onOpenBook: (book: BookBuilderBookItem) => void;
  onClear: () => void;
  onToggleChapter: (chapter: BookBuilderChapterItem) => void;
  onSave: (status: "DRAFT" | "PUBLIC") => void;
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

function statusLabel(status?: string | null) {
  const s = String(status || "DRAFT").trim().toUpperCase();
  if (s === "PUBLIC" || s === "PUBLISHED") return "Publicado";
  if (s === "SHARED") return "Compartilhado";
  return "Rascunho";
}

function formatDate(value?: string | null) {
  const ms = safeDateMs(value);
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function byRecentThenTitle(a: BookBuilderChapterItem, b: BookBuilderChapterItem) {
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

const inputStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  borderRadius: 14,
  border: "1px solid var(--hdud-border)",
  background: "var(--hdud-surface)",
  color: "var(--hdud-text)",
  padding: "10px 12px",
  outline: "none",
  fontWeight: 760,
};

export default function BookBuilder({
  books,
  chapters,
  selectedBookId,
  title,
  subtitle,
  synopsis,
  selectedChapters,
  saving,
  onTitleChange,
  onSubtitleChange,
  onSynopsisChange,
  onOpenBook,
  onClear,
  onToggleChapter,
  onSave,
}: Props) {
  const selectedIds = new Set(selectedChapters.map((x) => Number(x.chapter_id)));
  const visibleChapters = chapters.slice().sort(byRecentThenTitle);

  return (
    <section className="hdud-card" style={{ ...cardStyle, padding: 18 }} aria-label="Construção editorial do livro">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <div style={labelStyle}>Construção editorial</div>
          <h2 style={{ margin: "6px 0 0", fontSize: 24, lineHeight: 1.05, letterSpacing: "-0.055em", fontWeight: 980 }}>
            Montar Livro Vivo
          </h2>
          <p style={{ margin: "7px 0 0", color: "var(--hdud-muted)", fontSize: 12, lineHeight: 1.45, fontWeight: 760 }}>
            Ferramenta operacional: seleciona capítulos reais, salva rascunho e publica preservando a cadeia Livro → Capítulo → Memória.
          </p>
        </div>
        <button className="hdud-btn" type="button" onClick={onClear} style={{ borderRadius: 14, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", fontWeight: 900 }}>
          Reiniciar montagem
        </button>
      </div>

      {books.length ? (
        <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
          <div style={labelStyle}>Livro salvo</div>
          {books.slice(0, 3).map((book) => (
            <button
              key={book.book_id}
              type="button"
              onClick={() => onOpenBook(book)}
              style={{
                textAlign: "left",
                borderRadius: 16,
                padding: 13,
                border: Number(book.book_id) === Number(selectedBookId) ? "1px solid var(--hdud-accent-border)" : "1px solid var(--hdud-border)",
                background: Number(book.book_id) === Number(selectedBookId) ? "color-mix(in srgb, var(--hdud-accent-bg) 62%, var(--hdud-card))" : "var(--hdud-surface)",
                color: "var(--hdud-text)",
                cursor: "pointer",
              }}
            >
              <strong>{book.title}</strong>
              <div style={{ marginTop: 5, color: "var(--hdud-muted)", fontSize: 11, fontWeight: 820 }}>
                {statusLabel(book.status)} · {formatDate(book.updated_at || book.created_at)}
              </div>
            </button>
          ))}
        </div>
      ) : null}

      <div style={{ marginTop: 15, display: "grid", gap: 10 }}>
        <input value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder="Título do livro" style={inputStyle} />
        <input value={subtitle} onChange={(e) => onSubtitleChange(e.target.value)} placeholder="Subtítulo" style={inputStyle} />
        <textarea value={synopsis} onChange={(e) => onSynopsisChange(e.target.value)} placeholder="Sinopse editorial" rows={3} style={{ ...inputStyle, resize: "vertical" }} />
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 10, maxHeight: 420, overflowY: "auto", paddingRight: 4 }}>
        <div style={labelStyle}>Capítulos disponíveis</div>
        {visibleChapters.length ? (
          visibleChapters.map((chapter) => {
            const checked = selectedIds.has(Number(chapter.chapter_id));
            return (
              <button
                key={chapter.chapter_id}
                type="button"
                onClick={() => onToggleChapter(chapter)}
                style={{
                  display: "grid",
                  gridTemplateColumns: "26px minmax(0, 1fr) auto",
                  gap: 11,
                  alignItems: "center",
                  textAlign: "left",
                  borderRadius: 16,
                  padding: 13,
                  border: checked ? "1px solid var(--hdud-accent-border)" : "1px solid var(--hdud-border)",
                  background: checked ? "color-mix(in srgb, var(--hdud-accent-bg) 58%, var(--hdud-card))" : "var(--hdud-surface)",
                  color: "var(--hdud-text)",
                  cursor: "pointer",
                }}
              >
                <span style={{ width: 22, height: 22, borderRadius: 8, display: "grid", placeItems: "center", border: checked ? "1px solid var(--hdud-accent-border)" : "1px solid var(--hdud-border)", fontWeight: 950 }}>
                  {checked ? "✓" : ""}
                </span>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: 14 }}>{chapter.title}</strong>
                  <span style={{ display: "block", marginTop: 4, fontSize: 12, color: "var(--hdud-muted)", fontWeight: 730 }}>
                    {firstHumanFragment(chapter.description || "", 130) || "Sem descrição."}
                  </span>
                </span>
                <span style={{ borderRadius: 999, padding: "6px 9px", border: "1px solid var(--hdud-border)", background: "var(--hdud-card)", fontSize: 10, fontWeight: 950, textTransform: "uppercase" }}>
                  {statusLabel(chapter.publication_status || chapter.status)}
                </span>
              </button>
            );
          })
        ) : (
          <div style={{ borderRadius: 16, border: "1px dashed var(--hdud-border)", background: "var(--hdud-surface)", padding: 14 }}>
            Nenhum capítulo disponível.
          </div>
        )}
      </div>

      <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
        <button className="hdud-btn hdud-btn-primary" type="button" onClick={() => onSave("DRAFT")} disabled={saving} style={{ borderRadius: 14, fontWeight: 950 }}>
          {saving ? "Salvando…" : "Salvar rascunho"}
        </button>
        <button className="hdud-btn" type="button" onClick={() => onSave("PUBLIC")} disabled={saving} style={{ borderRadius: 14, background: "#111827", color: "#fff", border: "1px solid #111827", fontWeight: 950 }}>
          Publicar livro
        </button>
      </div>
    </section>
  );
}
