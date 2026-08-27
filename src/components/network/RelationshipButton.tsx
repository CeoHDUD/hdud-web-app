import React, { useState } from "react";

type Person = {
  author_id: number;
  is_me?: boolean;
  is_following?: boolean;
  follows_me?: boolean;
  connected?: boolean;
  pending_invite_from_me_id?: number | null;
  pending_invite_to_me_id?: number | null;
};

type Props = {
  person: Person;
  onChanged: () => Promise<void> | void;
};

function getToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("token")
  );
}

async function post(path: string, body?: any) {
  const token = getToken();
  const res = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}

export default function RelationshipButton({ person, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (person.is_me) {
    return <span style={{ color: "var(--hdud-muted)", fontSize: 12, fontWeight: 900 }}>Você</span>;
  }

  const connected = Boolean(person.connected || (person.is_following && person.follows_me));
  const incomingInviteId = Number(person.pending_invite_to_me_id || 0);
  const outgoingInviteId = Number(person.pending_invite_from_me_id || 0);

  let label = "Convidar para a rede";
  let disabled = false;
  let action: (() => Promise<any>) | null = () => post("/api/network/invite", { to_author_id: person.author_id });

  if (connected) {
    label = "Conectado";
    disabled = true;
    action = null;
  } else if (incomingInviteId > 0) {
    label = "Aceitar convite";
    action = () => post(`/api/network/invite/${incomingInviteId}/accept`);
  } else if (outgoingInviteId > 0) {
    label = "Convite enviado";
    disabled = true;
    action = null;
  } else if (person.is_following) {
    label = "Você segue";
    disabled = true;
    action = null;
  } else if (person.follows_me) {
    label = "Segue você";
    disabled = true;
    action = null;
  }

  return (
    <div style={{ display: "grid", justifyItems: "end", gap: 5 }}>
      <button
        type="button"
        disabled={disabled || busy}
        onClick={async () => {
          if (!action) return;
          setBusy(true);
          setError(null);
          try {
            await action();
            await onChanged();
          } catch (err: any) {
            setError(String(err?.message || "Não foi possível concluir a ação."));
          } finally {
            setBusy(false);
          }
        }}
        style={{
          border: disabled
            ? "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)"
            : "1px solid color-mix(in srgb, var(--hdud-tone-accent) 46%, var(--hdud-border))",
          background: disabled
            ? "color-mix(in srgb, var(--hdud-surface-2) 82%, transparent)"
            : "linear-gradient(180deg, var(--hdud-tone-accent-soft), var(--hdud-tone-accent-soft-2))",
          color: disabled ? "var(--hdud-muted)" : "var(--hdud-tone-accent-text)",
          borderRadius: 12,
          padding: "9px 12px",
          fontWeight: 950,
          fontSize: 11,
          cursor: disabled || busy ? "default" : "pointer",
          opacity: busy ? 0.62 : 1,
          whiteSpace: "nowrap",
        }}
      >
        {busy ? "Processando…" : label}
      </button>
      {error ? <div style={{ color: "var(--hdud-danger, #a44)", fontSize: 10, maxWidth: 180, textAlign: "right" }}>{error}</div> : null}
    </div>
  );
}
