import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiGet, apiPost } from "../lib/api";
import NotificationCard, { type NotificationItem } from "../components/notifications/NotificationCard";

export default function NotificationPage() {
  const nav = useNavigate();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await apiGet<{ items: NotificationItem[] }>("/notifications/");
      setItems(r?.items || []);
      setError("");
    } catch (e: any) {
      setError(e?.message || "Falha ao carregar notificações.");
    }
  }, []);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 10000);
    return () => window.clearInterval(t);
  }, [load]);

  async function read(id: number) {
    setItems((v) => v.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n)));
    try { await apiPost(`/notifications/${id}/read`, {}); window.dispatchEvent(new CustomEvent("hdud:social-unread-changed")); } catch {}
  }

  async function readAll() {
    await apiPost("/notifications/read-all", {});
    setItems((v) => v.map((n) => ({ ...n, is_read: true })));
    window.dispatchEvent(new CustomEvent("hdud:social-unread-changed"));
  }

  function openNotification(item: NotificationItem) {
    const conv = Number(item.payload?.conversation_id || 0);
    if (item.type === "message_received" && conv > 0) return nav(`/messages/${conv}`);
    if (item.type === "invite_received" || item.type === "invite_accepted") return nav("/network");

    const entityType = String(item.entity_type || item.payload?.target_type || "").toUpperCase();
    const entityId = Number(item.entity_id || item.payload?.target_id || 0);
    if (entityType === "MEMORY" && entityId > 0) return nav(`/memories/${entityId}`);
    if (entityType === "CHAPTER" && entityId > 0) return nav(`/chapters/${entityId}`);
    if (item.type === "connection_published" && Number(item.actor_author_id || 0) > 0) return nav(`/authors/${item.actor_author_id}`);
  }

  const unread = items.filter((x) => !x.is_read).length;

  return (
    <main style={{ width: "100%", maxWidth: 1120, margin: "0 auto", padding: "28px 20px 54px", boxSizing: "border-box" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 18, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--hdud-muted)" }}>O que aconteceu na sua rede</div>
          <h1 style={{ margin: "7px 0 4px", fontSize: "clamp(34px,4vw,50px)", letterSpacing: "-.045em", lineHeight: 1 }}>Notificações</h1>
          <p style={{ margin: 0, color: "var(--hdud-muted)", fontSize: 14 }}>{unread ? `${unread} não lida${unread === 1 ? "" : "s"}.` : "Tudo lido por aqui."}</p>
        </div>

        {unread ? (
          <button onClick={readAll} style={{ border: "1px solid var(--hdud-border)", background: "var(--hdud-surface)", borderRadius: 15, padding: "12px 16px", fontWeight: 900, color: "var(--hdud-text)", cursor: "pointer", boxShadow: "0 12px 28px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent)" }}>
            ✓&nbsp;&nbsp; Marcar todas como lidas
          </button>
        ) : null}
      </header>

      <section style={{ background: "color-mix(in srgb, var(--hdud-surface) 96%, transparent)", border: "1px solid var(--hdud-border)", borderRadius: 24, overflow: "hidden", boxShadow: "0 20px 55px color-mix(in srgb, var(--hdud-shadow-2) 8%, transparent)" }}>
        {error ? (
          <div style={{ padding: 24, color: "var(--hdud-danger, #b91c1c)" }}>{error}</div>
        ) : items.length ? (
          items.map((n) => <NotificationCard key={n.notification_id} item={n} onRead={() => void read(n.notification_id)} onOpen={openNotification} />)
        ) : (
          <div style={{ padding: 34, color: "var(--hdud-muted)" }}>Nenhuma notificação por enquanto.</div>
        )}
      </section>

      <footer style={{ marginTop: 42, textAlign: "center", color: "var(--hdud-muted)", fontSize: 13, lineHeight: 1.65 }}>
        <div style={{ fontWeight: 800 }}>🔔 Quando você interage com a rede, mostramos aqui.</div>
        <div>Mensagens, conexões, comentários, curtidas e outras atividades relevantes.</div>
      </footer>
    </main>
  );
}
