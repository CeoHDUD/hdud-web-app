import React, { useState } from "react";
import RelationshipButton from "./RelationshipButton";

export type NetworkPerson = {
  author_id: number;
  name_public?: string | null;
  bio_short?: string | null;
  location?: string | null;
  avatar_url?: string | null;
  is_me?: boolean;
  is_following?: boolean;
  follows_me?: boolean;
  connected?: boolean;
  pending_invite_from_me_id?: number | null;
  pending_invite_to_me_id?: number | null;
  mutual_connections?: number;
  public_memories?: number;
};

type Props = {
  person: NetworkPerson;
  onChanged: () => Promise<void> | void;
  onOpenAuthor: (authorId: number) => void;
};

function initials(value?: string | null) {
  return String(value || "Autor")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase() || "")
    .join("") || "HD";
}

export default function AuthorMiniCard({ person, onChanged, onOpenAuthor }: Props) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const name = String(person.name_public || "Autor HDUD").trim() || "Autor HDUD";
  const avatar = String(person.avatar_url || "").trim() || `/cdn/avatars/${person.author_id}/avatar`;
  const mutual = Number(person.mutual_connections || 0);
  const memories = Number(person.public_memories || 0);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "auto minmax(0, 1fr) auto",
        alignItems: "center",
        gap: 14,
        padding: "14px 0",
        borderBottom: "1px solid color-mix(in srgb, var(--hdud-border) 58%, transparent)",
      }}
    >
      <button
        type="button"
        onClick={() => onOpenAuthor(person.author_id)}
        aria-label={`Abrir perfil de ${name}`}
        style={{
          width: 48,
          height: 48,
          borderRadius: "50%",
          overflow: "hidden",
          border: "1px solid var(--hdud-border)",
          background: "var(--hdud-surface-2)",
          display: "grid",
          placeItems: "center",
          padding: 0,
          cursor: "pointer",
          fontWeight: 950,
          color: "var(--hdud-text)",
        }}
      >
        {!avatarFailed ? (
          <img src={avatar} alt="" onError={() => setAvatarFailed(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          initials(name)
        )}
      </button>

      <div style={{ minWidth: 0 }}>
        <button
          type="button"
          onClick={() => onOpenAuthor(person.author_id)}
          style={{ border: 0, background: "transparent", padding: 0, color: "var(--hdud-text)", fontWeight: 970, fontSize: 14, cursor: "pointer", textAlign: "left" }}
        >
          {name}
        </button>
        {person.location ? <div style={{ color: "var(--hdud-muted)", fontSize: 11, marginTop: 2, fontWeight: 800 }}>{person.location}</div> : null}
        {person.bio_short ? (
          <div style={{ color: "var(--hdud-text)", opacity: 0.76, fontSize: 11, lineHeight: 1.45, marginTop: 4, maxWidth: 520 }}>
            {person.bio_short}
          </div>
        ) : null}
        <div style={{ color: "var(--hdud-muted)", fontSize: 10, marginTop: 5, fontWeight: 800 }}>
          {mutual > 0 ? `${mutual} conex${mutual === 1 ? "ão" : "ões"} em comum` : "Sem conexões em comum"}
          {memories > 0 ? ` · ${memories} ${memories === 1 ? "memória pública" : "memórias públicas"}` : ""}
        </div>
      </div>

      <RelationshipButton person={person} onChanged={onChanged} />
    </div>
  );
}
