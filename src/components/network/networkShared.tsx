import React, { useEffect, useState } from "react";

export function getInitials(name?: string | null) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase();
}

export function NetworkAvatar({ name, avatar, size = 42 }: { name?: string | null; avatar?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [avatar, name]);
  const initials = getInitials(name);

  return (
    <div
      aria-label={String(name || "Autor HDUD")}
      title={String(name || "Autor HDUD")}
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: Math.max(14, Math.round(size * 0.36)),
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
        background:
          "radial-gradient(circle at 35% 24%, color-mix(in srgb, var(--hdud-accent-bg) 60%, transparent), transparent 70%), var(--hdud-surface-2)",
        color: "var(--hdud-text)",
        fontSize: Math.max(11, Math.round(size * 0.28)),
        fontWeight: 950,
        letterSpacing: "-0.04em",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28)",
      }}
    >
      {avatar && !failed ? (
        <img
          src={avatar}
          alt={String(name || "Autor HDUD")}
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        initials
      )}
    </div>
  );
}

export function mutedTextStyle(size = 12): React.CSSProperties {
  return { color: "var(--hdud-muted)", fontSize: size, lineHeight: 1.42, fontWeight: 780 };
}
