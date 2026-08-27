import type { CSSProperties } from "react";

export type BookVersionItem = {
  book_version_id: number;
  version_number: number;
  title_snapshot?: string | null;
  event_type?: string | null;
  created_at?: string | null;
};

type Props = {
  versions?: BookVersionItem[];
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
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

export default function BookVersions({ versions = [] }: Props) {
  const visible = Array.isArray(versions) ? versions.slice(0, 6) : [];

  return (
    <section className="hdud-card" style={{ ...cardStyle, padding: 18 }} aria-label="Versões do Livro Vivo">
      <div style={labelStyle}>Book Version Runtime</div>
      <h2 style={{ margin: "7px 0 0", fontSize: 23, lineHeight: 1.05, letterSpacing: "-0.055em", fontWeight: 980 }}>
        História do livro
      </h2>

      {visible.length ? (
        <div style={{ marginTop: 14, display: "grid", gap: 9 }}>
          {visible.map((version) => (
            <div key={version.book_version_id} style={{ borderRadius: 16, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", padding: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <strong>v{version.version_number}</strong>
                <span style={{ color: "var(--hdud-muted)", fontSize: 11, fontWeight: 820 }}>{formatDate(version.created_at)}</span>
              </div>
              <div style={{ marginTop: 5, color: "var(--hdud-muted)", fontSize: 12, fontWeight: 760 }}>
                {version.event_type || "BOOK_UPDATED"} · {version.title_snapshot || "Livro Vivo"}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ marginTop: 14, borderRadius: 16, border: "1px dashed var(--hdud-border)", background: "var(--hdud-surface)", padding: 14 }}>
          Ao salvar o Livro Vivo, cada alteração poderá aparecer aqui como versão rastreável.
        </div>
      )}
    </section>
  );
}
