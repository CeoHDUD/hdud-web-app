import React from "react";

export type NotificationItem = {
  notification_id: number;
  type: string;
  actor_author_id?: number | null;
  actor_name: string;
  avatar_url?: string | null;
  entity_type?: string | null;
  entity_id?: number | null;
  is_read: boolean;
  created_at: string;
  payload?: any;
};

function apiBase() {
  return ((import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000").replace("localhost", "127.0.0.1");
}

function absAvatar(value?: string | null) {
  const s = String(value || "").trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s.replace("localhost", "127.0.0.1");
  if (s.startsWith("/")) return `${apiBase()}${s}`;
  return null;
}

function initials(name: string) {
  const p = String(name || "HDUD").trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || "H") + (p[1]?.[0] || p[0]?.[1] || "D")).toUpperCase();
}

function notificationText(n: NotificationItem) {
  switch (n.type) {
    case "invite_received": return `${n.actor_name} convidou você para fazer parte da rede.`;
    case "invite_accepted": return `${n.actor_name} aceitou sua conexão.`;
    case "message_received": return `${n.actor_name} enviou uma nova mensagem.`;
    case "connection_published": return `${n.actor_name} publicou algo novo.`;
    case "publication_liked": return `${n.actor_name} curtiu sua publicação.`;
    case "publication_commented": return `${n.actor_name} deixou um comentário na sua publicação.`;
    case "publication_shared": return `${n.actor_name} ecoou sua publicação.`;
    default: return "Há uma nova atualização na HDUD.";
  }
}

function eventIcon(type: string) {
  if (type === "message_received") return "▣";
  if (type === "publication_liked") return "♡";
  if (type === "publication_commented") return "▤";
  if (type === "publication_shared") return "↗";
  if (type === "invite_received" || type === "invite_accepted") return "♧";
  if (type === "connection_published") return "✦";
  return "•";
}

function when(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const day = Math.floor(h / 24);
  if (day < 7) return `${day} d`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

export default function NotificationCard({
  item,
  onRead,
  onOpen,
}: {
  item: NotificationItem;
  onRead: () => void;
  onOpen?: (item: NotificationItem) => void;
}) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const avatar = absAvatar(item.avatar_url);

  return (
    <div
      onClick={() => { onRead(); onOpen?.(item); }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onRead();
          onOpen?.(item);
        }
      }}
      style={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: "12px 58px minmax(0,1fr) 34px",
        gap: 14,
        alignItems: "center",
        padding: "18px 18px",
        boxSizing: "border-box",
        borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
        background: item.is_read ? "transparent" : "color-mix(in srgb, var(--hdud-accent-bg) 14%, transparent)",
        color: "var(--hdud-text)",
        cursor: "pointer",
        outline: "none",
      }}
    >
      <span
        aria-hidden
        style={{ width: 8, height: 8, borderRadius: "50%", background: item.is_read ? "transparent" : "var(--hdud-accent-border)" }}
      />

      <div style={{ width: 52, height: 52, borderRadius: "50%", overflow: "hidden", background: "var(--hdud-surface-2)", display: "grid", placeItems: "center", fontWeight: 950, flexShrink: 0 }}>
        {avatar && !imgFailed ? (
          <img src={avatar} alt={item.actor_name} onError={() => setImgFailed(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        ) : (
          <span>{initials(item.actor_name)}</span>
        )}
      </div>

      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15, lineHeight: 1.35, fontWeight: item.is_read ? 760 : 920, letterSpacing: "-.015em" }}>
          {notificationText(item)}
        </div>
        <div style={{ marginTop: 7, display: "flex", alignItems: "center", gap: 8, color: "var(--hdud-muted)", fontSize: 12, fontWeight: 700 }}>
          <span aria-hidden style={{ width: 18, textAlign: "center" }}>{eventIcon(item.type)}</span>
          <span>{when(item.created_at)}</span>
        </div>
      </div>

      <button
        type="button"
        title="Mais opções"
        aria-label="Mais opções"
        onClick={(e) => e.stopPropagation()}
        style={{ width: 32, height: 32, border: 0, borderRadius: 10, background: "transparent", color: "var(--hdud-text)", fontSize: 21, fontWeight: 900, cursor: "pointer", display: "grid", placeItems: "center" }}
      >
        ⋯
      </button>
    </div>
  );
}
