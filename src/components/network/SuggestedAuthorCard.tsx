import React from "react";

type Person = Record<string, any>;

function initials(name: string) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase();
}

function actionLabel(state: string) {
  if (state === "connected") return "Conectado";
  if (state === "pending_sent") return "Convite enviado";
  if (state === "pending_received") return "Responder convite";
  return "Conectar";
}

export default function SuggestedAuthorCard({ person, busy, onToggleFollow, onPreview }: { person: Person; busy?: boolean; onToggleFollow?: () => void; onPreview?: (person: Person) => void }) {
  const name = String(person?.name || person?.name_public || "Autor HDUD");
  const avatar = person?.avatar || person?.avatar_url || null;
  const reasons = Array.isArray(person?.reasons) && person.reasons.length ? person.reasons : [person?.primaryReason || person?.reasonLabel || person?.reason].filter(Boolean);
  const relationState = String(person?.relationState || "invitable");

  return (
    <article style={styles.card}>
      <button type="button" onClick={() => onPreview?.(person)} style={styles.identity}>
        <div style={styles.avatar}>{avatar ? <img src={avatar} alt={name} style={styles.img} /> : <span>{initials(name)}</span>}</div>
        <div style={styles.body}>
          <div style={styles.topline}>
            <strong style={styles.name}>{name}</strong>
            {person?.location ? <span style={styles.location}>{person.location}</span> : null}
          </div>
          <p style={styles.headline}>{person?.headline || "História em construção dentro da HDUD."}</p>
          <p style={styles.editorialNote}>{reasons[0] || "Essa pessoa pode ampliar sua rede narrativa."}</p>
        </div>
      </button>

      {reasons.length > 1 ? (
        <div style={styles.reasons}>{reasons.slice(1, 4).map((reason: string, idx: number) => <span key={idx} style={styles.chip}>{reason}</span>)}</div>
      ) : null}

      <div style={styles.actions}>
        <button type="button" onClick={() => onPreview?.(person)} style={styles.previewButton}>Ver perfil</button>
        <button type="button" disabled={busy || relationState === "connected" || relationState === "pending_sent"} onClick={onToggleFollow} style={{ ...styles.primaryButton, opacity: busy ? 0.62 : 1 }}>
          {busy ? "Enviando..." : actionLabel(relationState)}
        </button>
      </div>
    </article>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: { border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", borderRadius: 22, padding: 14, boxShadow: "var(--hdud-shadow-soft)", display: "grid", gap: 12 },
  identity: { border: 0, background: "transparent", color: "var(--hdud-text)", padding: 0, display: "flex", gap: 12, alignItems: "flex-start", textAlign: "left", cursor: "pointer" },
  avatar: { width: 52, height: 52, borderRadius: 18, flexShrink: 0, overflow: "hidden", display: "grid", placeItems: "center", background: "var(--hdud-surface-2)", border: "1px solid var(--hdud-border)", fontWeight: 950 },
  img: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  body: { minWidth: 0, flex: 1 },
  topline: { display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexWrap: "wrap" },
  name: { fontSize: 15, letterSpacing: "-0.04em" },
  location: { fontSize: 11, fontWeight: 850, color: "var(--hdud-muted)", border: "1px solid var(--hdud-border)", borderRadius: 999, padding: "3px 7px" },
  headline: { margin: "5px 0 0", fontSize: 12, color: "var(--hdud-muted)", fontWeight: 800, lineHeight: 1.35 },
  editorialNote: { margin: "8px 0 0", fontSize: 13, color: "var(--hdud-text)", fontWeight: 850, lineHeight: 1.45 },
  reasons: { display: "flex", flexWrap: "wrap", gap: 6 },
  chip: { border: "1px solid var(--hdud-border)", borderRadius: 999, padding: "5px 8px", fontSize: 11, fontWeight: 850, color: "var(--hdud-muted)", background: "var(--hdud-surface-2)" },
  actions: { display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" },
  previewButton: { border: "1px solid var(--hdud-border)", background: "transparent", color: "var(--hdud-text)", borderRadius: 999, padding: "9px 12px", fontWeight: 900, cursor: "pointer" },
  primaryButton: { border: "1px solid var(--hdud-accent-border)", background: "var(--hdud-accent-bg)", color: "var(--hdud-text)", borderRadius: 999, padding: "9px 13px", fontWeight: 950, cursor: "pointer" },
};
