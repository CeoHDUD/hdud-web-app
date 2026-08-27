import React from "react";

type Person = Record<string, any>;

function initials(name: string) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase();
}

export default function FollowerCard({ person, onPreview }: { person: Person; onPreview?: (person: Person) => void }) {
  const name = String(person?.name || person?.name_public || "Autor HDUD");
  const avatar = person?.avatar || person?.avatar_url || null;
  const note = person?.primaryReason || person?.reasonLabel || person?.reason || "Acompanha sua presença narrativa.";

  return (
    <button type="button" onClick={() => onPreview?.(person)} style={styles.card}>
      <div style={styles.avatar}>{avatar ? <img src={avatar} alt={name} style={styles.img} /> : <span>{initials(name)}</span>}</div>
      <div style={styles.body}>
        <strong style={styles.name}>{name}</strong>
        <span style={styles.note}>{note}</span>
      </div>
      <span style={styles.badge}>Seguidor</span>
    </button>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    width: "100%",
    border: "1px solid var(--hdud-border)",
    background: "var(--hdud-surface)",
    borderRadius: 18,
    padding: 12,
    display: "flex",
    alignItems: "center",
    gap: 12,
    textAlign: "left",
    color: "var(--hdud-text)",
    cursor: "pointer",
    boxShadow: "var(--hdud-shadow-soft)",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 16,
    flexShrink: 0,
    overflow: "hidden",
    display: "grid",
    placeItems: "center",
    background: "var(--hdud-surface-2)",
    border: "1px solid var(--hdud-border)",
    fontWeight: 950,
  },
  img: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  body: { minWidth: 0, flex: 1, display: "grid", gap: 4 },
  name: { fontSize: 14, letterSpacing: "-0.03em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  note: { fontSize: 12, color: "var(--hdud-muted)", fontWeight: 750, lineHeight: 1.35 },
  badge: { fontSize: 11, fontWeight: 900, color: "var(--hdud-muted)", border: "1px solid var(--hdud-border)", borderRadius: 999, padding: "5px 8px" },
};
