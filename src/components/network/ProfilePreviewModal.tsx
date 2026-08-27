import React, { useEffect } from "react";

type Person = Record<string, any> | null;

function initials(name: string) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase();
}

export default function ProfilePreviewModal({ person, open, onClose, onConnect, busy }: { person: Person; open: boolean; onClose: () => void; onConnect?: () => void; busy?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !person) return null;
  const name = String(person.name || person.name_public || "Autor HDUD");
  const avatar = person.avatar || person.avatar_url || null;
  const reasons = Array.isArray(person.reasons) && person.reasons.length ? person.reasons : [person.primaryReason || person.reasonLabel || person.reason].filter(Boolean);

  return (
    <div style={styles.backdrop} role="dialog" aria-modal="true" aria-label={`Perfil de ${name}`} onMouseDown={onClose}>
      <article style={styles.modal} onMouseDown={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} style={styles.close}>×</button>
        <div style={styles.hero}>
          <div style={styles.avatar}>{avatar ? <img src={avatar} alt={name} style={styles.img} /> : <span>{initials(name)}</span>}</div>
          <div style={{ minWidth: 0 }}>
            <div style={styles.kicker}>Prévia editorial</div>
            <h2 style={styles.name}>{name}</h2>
            <p style={styles.headline}>{person.headline || "História em construção dentro da HDUD."}</p>
          </div>
        </div>
        <p style={styles.preview}>{person.preview || "A HDUD exibirá aqui sinais reais da trajetória pública deste autor."}</p>
        <div style={styles.reasons}>{reasons.slice(0, 4).map((reason: string, idx: number) => <span key={idx}>{reason}</span>)}</div>
        <div style={styles.actions}>
          <button type="button" onClick={onClose} style={styles.secondary}>Fechar</button>
          {onConnect ? <button type="button" onClick={onConnect} disabled={busy} style={styles.primary}>{busy ? "Enviando..." : "Conectar"}</button> : null}
        </div>
      </article>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  backdrop: { position: "fixed", inset: 0, zIndex: 1000, background: "rgba(20, 16, 12, 0.34)", display: "grid", placeItems: "center", padding: 18, backdropFilter: "blur(7px)" },
  modal: { width: "min(620px, 100%)", border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", borderRadius: 28, padding: 20, boxShadow: "0 30px 90px rgba(0,0,0,0.24)", position: "relative", color: "var(--hdud-text)" },
  close: { position: "absolute", top: 12, right: 12, width: 34, height: 34, borderRadius: 999, border: "1px solid var(--hdud-border)", background: "var(--hdud-surface-2)", color: "var(--hdud-text)", cursor: "pointer", fontSize: 22, lineHeight: 1 },
  hero: { display: "flex", gap: 14, alignItems: "center", paddingRight: 34 },
  avatar: { width: 68, height: 68, borderRadius: 22, overflow: "hidden", flexShrink: 0, display: "grid", placeItems: "center", background: "var(--hdud-surface-2)", border: "1px solid var(--hdud-border)", fontWeight: 950, fontSize: 18 },
  img: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  kicker: { fontSize: 10, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--hdud-muted)" },
  name: { margin: "4px 0 0", fontSize: 28, letterSpacing: "-0.06em", lineHeight: 1.02 },
  headline: { margin: "6px 0 0", color: "var(--hdud-muted)", fontWeight: 800, lineHeight: 1.4 },
  preview: { margin: "18px 0 0", lineHeight: 1.65, color: "var(--hdud-text)", fontWeight: 760 },
  reasons: { display: "flex", flexWrap: "wrap", gap: 7, marginTop: 14 },
  actions: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 },
  secondary: { border: "1px solid var(--hdud-border)", background: "transparent", color: "var(--hdud-text)", borderRadius: 999, padding: "10px 14px", fontWeight: 900, cursor: "pointer" },
  primary: { border: "1px solid var(--hdud-accent-border)", background: "var(--hdud-accent-bg)", color: "var(--hdud-text)", borderRadius: 999, padding: "10px 14px", fontWeight: 950, cursor: "pointer" },
};
