// C:\HDUD_DATA\hdud-web-app\src\pages\NetworkPage.tsx

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  EditorialButton,
  EditorialCanvas,
  EditorialEmptyState,
  EditorialMetrics,
  EditorialPanel,
  EditorialSection,
  EditorialToolbar,
} from "../components/hes";

import {
  FollowersList,
  FollowingList,
  NetworkInsights,
  NetworkSearchBar,
  ProfilePreviewModal,
  SuggestedAuthorCard,
} from "../components/network";

// ============================
// Helpers API
// ============================

function getToken(): string | null {
  return (
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    null
  );
}

function apiBase(): string {
  return (import.meta as any).env?.VITE_API_BASE_URL || "http://127.0.0.1:4000";
}

async function apiFetch(path: string, options: RequestInit = {}) {
  const token = getToken();

  const res = await fetch(`${apiBase()}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const contentType = res.headers.get("content-type") || "";
  const rawText = await res.text();

  if (!res.ok) {
    const isHtml = /<!doctype html|<html|<pre>/i.test(rawText || "");
    const friendly = isHtml
      ? `Endpoint indisponível no backend (HTTP ${res.status}).`
      : rawText || `Erro HTTP ${res.status}`;
    throw new Error(friendly);
  }

  if (!rawText) return null;

  if (contentType.includes("application/json")) {
    return JSON.parse(rawText);
  }

  try {
    return JSON.parse(rawText);
  } catch {
    return rawText;
  }
}

function toAbsUrl(input?: string | null): string | null {
  const s = String(input || "").trim();
  if (!s) return null;

  const lower = s.toLowerCase();
  if (lower === "null" || lower === "undefined" || lower === "false") {
    return null;
  }

  if (/^https?:\/\//i.test(s)) {
    return s
      .replace("http://localhost", "http://127.0.0.1")
      .replace("https://localhost", "https://127.0.0.1");
  }

  if (s.startsWith("/")) {
    const base = apiBase().replace("localhost", "127.0.0.1");
    return `${base}${s}`;
  }

  return null;
}

function getInitials(name: string) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();

  return (parts[0].slice(0, 1) + parts[1].slice(0, 1)).toUpperCase();
}

function formatMutualConnections(value: number) {
  const count = Number(value || 0);
  if (count <= 0) return "Sem conexões em comum por enquanto";
  return `${count} conex${count === 1 ? "ão" : "ões"} em comum`;
}

function buildHumanizedMutualText(personName: string, mutualConnections: number, names: string[]) {
  const count = Number(mutualConnections || 0);
  const safeNames = Array.isArray(names)
    ? names.map((x) => String(x || "").trim()).filter(Boolean)
    : [];

  if (count <= 0) {
    return "Novas conexões para iniciar sua rede";
  }

  if (safeNames.length === 0) {
    return formatMutualConnections(count);
  }

  if (count === 1) {
    return `Você e ${safeNames[0]} conhecem ${personName}`;
  }

  if (count === 2 && safeNames.length >= 2) {
    return `Você, ${safeNames[0]} e ${safeNames[1]} conhecem ${personName}`;
  }

  return `Conectados por ${safeNames[0]} e mais ${count - 1}`;
}

function buildCompactOrbitNote(mutualConnections: number, names: string[]) {
  const count = Number(mutualConnections || 0);
  const safeNames = Array.isArray(names)
    ? names.map((x) => String(x || "").trim()).filter(Boolean)
    : [];

  if (count <= 0) {
    return "Afinidade narrativa em crescimento";
  }

  if (safeNames.length > 0) {
    if (count === 1) return `Conexão via ${safeNames[0]}`;
    return `Conexão via ${safeNames[0]} +${count - 1}`;
  }

  return formatMutualConnections(count);
}

function buildReasonLabel(person: PersonLike) {
  if (person.mutualConnections > 0 && person.mutualPreviewNames.length > 0) {
    if (person.mutualConnections === 1) {
      return `Vocês compartilham ${person.mutualPreviewNames[0]} na rede`;
    }
    return `${person.mutualConnections} conexões em comum`;
  }

  if (person.recentActivityLabel) {
    return person.recentActivityLabel;
  }

  if (person.totalMemories > 0) {
    return `${person.totalMemories} mem${person.totalMemories === 1 ? "ória" : "órias"} publicadas`;
  }

  return person.reason || "Sugestão baseada em afinidade narrativa.";
}

function buildSignalsFromPerson(person: PersonLike) {
  const items: string[] = [];

  if (person.mutualConnections > 0) {
    items.push(`${person.mutualConnections} em comum`);
  }

  if (person.recentActivityLabel) {
    items.push(person.recentActivityLabel);
  }

  if (person.totalMemories > 0) {
    items.push(`${person.totalMemories} mem${person.totalMemories === 1 ? "ória" : "órias"}`);
  }

  if (items.length === 0) {
    items.push("Narrativa ativa");
  }

  return items.slice(0, 3);
}

function pluralizePessoa(value: number) {
  return `${value} pessoa${value === 1 ? "" : "s"}`;
}

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 100) return 100;
  return value;
}

// ============================
// Tipos
// ============================

type PresenceStatus = "Alta" | "Moderada" | "Inicial";
type RelationState = "invitable" | "connected" | "pending_sent" | "pending_received";
type NetworkListKind = "followers" | "following";

type NetworkSummary = {
  followers: number;
  following: number;
  newFollowers: number;
  profileViews7d: number;
  growth7d: string;
  presenceStatus: PresenceStatus;
};

type PersonLike = {
  mutualConnections: number;
  mutualPreviewNames: string[];
  recentActivityLabel?: string;
  totalMemories: number;
  reason: string;
};

type Person = {
  id: number;
  name: string;
  headline: string;
  avatar?: string | null;
  location?: string;
  signals: string[];
  reason: string;
  reasonLabel: string;
  reasons: string[];
  primaryReason: string;
  preview: string;
  isFollowing: boolean;
  email?: string;
  relationState: RelationState;
  mutualConnections: number;
  mutualPreviewNames: string[];
  mutualHumanizedText: string;
  orbitNote: string;
  totalMemories: number;
  recentActivityLabel?: string;
  score: number;
};

type VanityItem = {
  id: number;
  title: string;
  subtitle: string;
  createdAt: string;
};

type OrbitItem = {
  id: number;
  name: string;
  initials: string;
  note: string;
  createdAt: string;
};

type SmartInsight = {
  id: number;
  title: string;
  subtitle: string;
  tone: "default" | "positive";
};

type ProgressMeta = {
  totalConnections: number;
  nextMilestone: number;
  remainingToMilestone: number;
  progressPercent: number;
  title: string;
  subtitle: string;
};

type ApiSummary = Partial<{
  followers: number;
  following: number;
  newFollowers: number;
  profileViews7d: number;
  growth7d: string;
  presenceStatus: PresenceStatus;
}>;

type ApiSuggestion = Partial<{
  id: number;
  author_id: number;
  name: string;
  display_name: string;
  name_public: string;
  headline: string;
  bio_short: string;
  location: string;
  avatar: string | null;
  avatar_url: string | null;
  isFollowing: boolean;
  is_following: boolean | number;
  follows_me: boolean | number;
  has_pending_invite_from_me: boolean | number;
  has_pending_invite_to_me: boolean | number;
  signals: string[];
  reason: string;
  preview: string;
  memory_preview: string;
  email: string;
  mutual_connections: number;
  mutual_count: number;
  mutual_preview_names: string[] | string;
  mutual_names: string[] | string;
  total_memories: number;
  memory_count: number;
  recent_activity_label: string | null;
  last_memory_created_at: string | null;
  last_activity_at: string | null;
  reasons: string[];
  primary_reason: string;
  score: number;
}>;

// ============================
// Normalizers
// ============================

function normalizeSummary(input: ApiSummary | null | undefined): NetworkSummary {
  return {
    followers: Number(input?.followers || 0),
    following: Number(input?.following || 0),
    newFollowers: Number(input?.newFollowers || 0),
    profileViews7d: Number(input?.profileViews7d || 0),
    growth7d: String(input?.growth7d || "+0%"),
    presenceStatus:
      input?.presenceStatus === "Alta" ||
      input?.presenceStatus === "Moderada" ||
      input?.presenceStatus === "Inicial"
        ? input.presenceStatus
        : "Inicial",
  };
}

function normalizeMutualPreviewNames(
  value: ApiSuggestion["mutual_preview_names"] | ApiSuggestion["mutual_names"]
): string[] {
  if (Array.isArray(value)) {
    return value
      .map((x) => String(x || "").trim())
      .filter(Boolean)
      .slice(0, 3);
  }

  const raw = String(value || "").trim();
  if (!raw) return [];

  return raw
    .split("|")
    .map((x) => String(x || "").trim())
    .filter(Boolean)
    .slice(0, 3);
}

function normalizeReasons(value: ApiSuggestion["reasons"]): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 4);
}

function normalizeSuggestion(item: ApiSuggestion, index: number): Person {
  const id = Number(item?.id ?? item?.author_id ?? 0);
  const name =
    String(item?.name || item?.display_name || item?.name_public || `Pessoa ${index + 1}`).trim() ||
    `Pessoa ${index + 1}`;

  const headline = String(item?.headline || item?.bio_short || "História em construção na HDUD.").trim();
  const location = String(item?.location || "").trim();
  const avatar = toAbsUrl(item?.avatar_url ?? item?.avatar ?? null);

  const isFollowing =
    typeof item?.isFollowing === "boolean"
      ? item.isFollowing
      : Boolean(Number(item?.is_following || 0));

  const followsMe = Boolean(Number(item?.follows_me || 0));
  const pendingSent = Boolean(Number(item?.has_pending_invite_from_me || 0));
  const pendingReceived = Boolean(Number(item?.has_pending_invite_to_me || 0));
  const mutualConnections = Number((item?.mutual_count ?? item?.mutual_connections) || 0);
  const mutualPreviewNames = normalizeMutualPreviewNames(
    item?.mutual_names ?? item?.mutual_preview_names
  );
  const totalMemories = Number((item?.memory_count ?? item?.total_memories) || 0);
  const recentActivityLabel = String(item?.recent_activity_label || "").trim() || undefined;
  const score = Number(item?.score || 0);

  let relationState: RelationState = "invitable";
  if (pendingReceived) relationState = "pending_received";
  else if (pendingSent) relationState = "pending_sent";
  else if (isFollowing || followsMe) relationState = "connected";

  const reason =
    String(
      item?.reason ||
        (mutualConnections > 0
          ? formatMutualConnections(mutualConnections)
          : "Sugestão baseada em afinidade narrativa.")
    ).trim() || "Sugestão baseada em afinidade narrativa.";

  const preview =
    String(item?.preview || item?.memory_preview || "História em construção dentro da HDUD.").trim() ||
    "História em construção dentro da HDUD.";

  const email = String(item?.email || "").trim();

  const personBase: PersonLike = {
    mutualConnections,
    mutualPreviewNames,
    recentActivityLabel,
    totalMemories,
    reason,
  };

  const backendReasons = normalizeReasons(item?.reasons);
  const fallbackReasonLabel = buildReasonLabel(personBase);
  const primaryReason =
    String(item?.primary_reason || "").trim() || backendReasons[0] || fallbackReasonLabel;

  const mergedReasons =
    backendReasons.length > 0 ? backendReasons : [primaryReason].filter(Boolean);

  return {
    id,
    name,
    headline,
    location: location || undefined,
    avatar,
    signals: buildSignalsFromPerson(personBase),
    reason,
    reasonLabel: primaryReason,
    reasons: mergedReasons,
    primaryReason,
    preview,
    isFollowing,
    email: email || undefined,
    relationState,
    mutualConnections,
    mutualPreviewNames,
    mutualHumanizedText: buildHumanizedMutualText(name, mutualConnections, mutualPreviewNames),
    orbitNote: buildCompactOrbitNote(mutualConnections, mutualPreviewNames),
    totalMemories,
    recentActivityLabel,
    score,
  };
}

function buildVanity(summary: NetworkSummary): VanityItem[] {
  return [
    {
      id: 1,
      title: `${summary.newFollowers} novas pessoas começaram a seguir sua história`,
      subtitle: "Sua presença ganhou força recentemente dentro da rede.",
      createdAt: "agora",
    },
    {
      id: 2,
      title: `${summary.profileViews7d} pessoas descobriram seu perfil nos últimos 7 dias`,
      subtitle: "Sua narrativa está circulando mais na plataforma.",
      createdAt: "7 dias",
    },
    {
      id: 3,
      title: `Sua rede mostra crescimento de ${summary.growth7d}`,
      subtitle: "Seu alcance social está evoluindo dentro da HDUD.",
      createdAt: "esta semana",
    },
  ];
}

function buildOrbit(people: Person[]): OrbitItem[] {
  return people.slice(0, 3).map((person, idx) => ({
    id: person.id || idx + 1,
    name: person.name,
    initials: getInitials(person.name),
    note: person.orbitNote,
    createdAt: idx === 0 ? "agora" : idx === 1 ? "hoje" : "esta semana",
  }));
}

function buildProgressMeta(summary: NetworkSummary): ProgressMeta {
  const totalConnections = Number(summary.followers || 0) + Number(summary.following || 0);

  let nextMilestone = 3;
  if (totalConnections >= 3 && totalConnections < 10) nextMilestone = 10;
  else if (totalConnections >= 10 && totalConnections < 25) nextMilestone = 25;
  else if (totalConnections >= 25 && totalConnections < 50) nextMilestone = 50;
  else if (totalConnections >= 50) nextMilestone = totalConnections + 25;

  const previousMilestone =
    nextMilestone === 3
      ? 0
      : nextMilestone === 10
      ? 3
      : nextMilestone === 25
      ? 10
      : nextMilestone === 50
      ? 25
      : nextMilestone - 25;

  const remainingToMilestone = Math.max(0, nextMilestone - totalConnections);
  const rawProgress =
    nextMilestone > previousMilestone
      ? ((totalConnections - previousMilestone) / (nextMilestone - previousMilestone)) * 100
      : 100;

  let title = "Você está começando sua rede";
  let subtitle = `Conecte-se com mais ${pluralizePessoa(remainingToMilestone)} para melhorar suas sugestões.`;

  if (totalConnections >= 3 && totalConnections < 10) {
    title = "Sua rede está ganhando forma";
    subtitle = `Mais ${pluralizePessoa(remainingToMilestone)} e suas sugestões ficam ainda melhores.`;
  } else if (totalConnections >= 10 && totalConnections < 25) {
    title = "Sua rede já mostra sinais de tração";
    subtitle = `Faltam ${pluralizePessoa(remainingToMilestone)} para ampliar sua inteligência social.`;
  } else if (totalConnections >= 25) {
    title = "Sua rede está viva e evoluindo";
    subtitle = `Continue expandindo para fortalecer afinidade, alcance e sugestões.`;
  }

  return {
    totalConnections,
    nextMilestone,
    remainingToMilestone,
    progressPercent: clampPercent(rawProgress),
    title,
    subtitle,
  };
}

function parseGrowthNumber(growth: string) {
  const cleaned = String(growth || "")
    .replace("%", "")
    .replace(",", ".")
    .trim();

  const value = Number(cleaned);
  return Number.isFinite(value) ? value : 0;
}

function buildSmartInsights(summary: NetworkSummary, people: Person[]): SmartInsight[] {
  const activePeople = people.filter((p) => !!p.recentActivityLabel).length;
  const highAffinity = people.filter((p) => p.mutualConnections > 0).length;
  const topAffinity = people[0] || null;
  const growthValue = parseGrowthNumber(summary.growth7d);

  const items: SmartInsight[] = [];

  if (topAffinity) {
    items.push({
      id: 1,
      title: "Quem você deveria conhecer agora",
      subtitle:
        topAffinity.mutualConnections > 0
          ? `${topAffinity.name} aparece com a melhor ponte social da sua rede atual.`
          : `${topAffinity.name} é uma boa porta de entrada para expandir sua rede.`,
      tone: "default",
    });
  }

  items.push({
    id: 2,
    title: "Pessoas com mais afinidade",
    subtitle:
      highAffinity > 0
        ? `${highAffinity} sugest${highAffinity === 1 ? "ão tem" : "ões têm"} conexão em comum com você.`
        : "Ainda não há afinidades sociais fortes, mas sua rede já começou a se formar.",
    tone: "default",
  });

  items.push({
    id: 3,
    title: "Sua rede está crescendo",
    subtitle:
      growthValue > 0
        ? `Sua evolução recente está em ${summary.growth7d}. Continue conectando para manter o ritmo.`
        : activePeople > 0
        ? `${activePeople} perfil${activePeople === 1 ? "" : "s"} ativo${activePeople === 1 ? "" : "s"} estão próximos da sua órbita.`
        : "Seu crescimento ainda está no início. Pequenas conexões já melhoram a inteligência da rede.",
    tone: growthValue > 0 ? "positive" : "default",
  });

  return items;
}


function normalizeNetworkListItems(input: any): Person[] {
  const rawItems = Array.isArray(input)
    ? input
    : Array.isArray(input?.items)
      ? input.items
      : Array.isArray(input?.followers)
        ? input.followers
        : Array.isArray(input?.following)
          ? input.following
          : Array.isArray(input?.connections)
            ? input.connections
            : [];

  return rawItems
    .map((item: any, idx: number) => normalizeSuggestion(item, idx))
    .filter((person: Person) => person.id > 0 || !!person.name);
}

function networkListTitle(kind: NetworkListKind) {
  return kind === "followers" ? "Pessoas que seguem você" : "Pessoas que você acompanha";
}

function networkListSubtitle(kind: NetworkListKind) {
  return kind === "followers"
    ? "Autores que começaram a acompanhar sua narrativa."
    : "Autores que já fazem parte do seu campo de leitura.";
}

function NetworkListRow({ person }: { person: Person }) {
  return (
    <EditorialPanel variant="flat" radius={18} padding="13px 14px" style={styles.networkListRow}>
      <div style={styles.networkListIdentity}>
        <AvatarCircle name={person.name} avatar={person.avatar} size="medium" />

        <div style={{ minWidth: 0 }}>
          <div style={styles.networkListName}>{person.name}</div>
          <div style={styles.networkListMeta}>{person.headline || person.reasonLabel || "História em construção na HDUD."}</div>
          {person.location || person.recentActivityLabel ? (
            <div style={styles.networkListSignal}>{[person.location, person.recentActivityLabel].filter(Boolean).join(" · ")}</div>
          ) : null}
        </div>
      </div>
    </EditorialPanel>
  );
}

// ============================
// Componentes
// ============================

function AvatarCircle({
  name,
  avatar,
  size = "large",
}: {
  name: string;
  avatar?: string | null;
  size?: "large" | "medium";
}) {
  const initials = getInitials(name);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatar, name]);

  const wrapperStyle = size === "large" ? styles.avatarLarge : styles.avatarMedium;

  return (
    <div style={wrapperStyle} aria-label={name} title={name}>
      {avatar && !imgFailed ? (
        <img
          src={avatar}
          alt={name}
          style={styles.avatarImage}
          onError={() => setImgFailed(true)}
        />
      ) : (
        initials
      )}
    </div>
  );
}

function PresenceCard({ summary }: { summary: NetworkSummary }) {
  return (
    <div style={{ ...styles.card, ...styles.presenceCard }}>
      <div style={styles.cardEyebrow}>Presença social</div>
      <div style={styles.presenceTitle}>Minha Rede</div>

      <div style={styles.presenceStats}>
        <div style={styles.presenceStatBox}>
          <div style={styles.presenceNumber}>{summary.followers}</div>
          <div style={styles.presenceLabel}>seguidores</div>
        </div>

        <div style={styles.presenceStatBox}>
          <div style={styles.presenceNumber}>{summary.following}</div>
          <div style={styles.presenceLabel}>seguindo</div>
        </div>
      </div>

      <div style={styles.presenceHighlight}>+{summary.newFollowers} esta semana</div>

      <div style={styles.presenceDivider} />

      <div style={styles.presenceLine}>
        <span style={styles.presenceLineLabel}>Pessoas que descobriram sua narrativa</span>
        <strong>{summary.profileViews7d}</strong>
      </div>

      <div style={styles.presenceLine}>
        <span style={styles.presenceLineLabel}>Crescimento da rede nos últimos 7 dias</span>
        <strong>{summary.growth7d}</strong>
      </div>

      <div style={styles.presenceBadgeRow}>
        <span style={styles.presenceBadge}>Presença recente: {summary.presenceStatus}</span>
      </div>
    </div>
  );
}

function NetworkProgressCard({ summary }: { summary: NetworkSummary }) {
  const progress = useMemo(() => buildProgressMeta(summary), [summary]);

  return (
    <div style={{ ...styles.card, ...styles.progressCard }}>
      <div style={styles.cardEyebrow}>Progresso da rede</div>
      <div style={styles.progressTitle}>{progress.title}</div>
      <div style={styles.progressSubtitle}>{progress.subtitle}</div>

      <div style={styles.progressBarTrack}>
        <div
          style={{
            ...styles.progressBarFill,
            width: `${progress.progressPercent}%`,
          }}
        />
      </div>

      <div style={styles.progressMetaRow}>
        <span>{progress.totalConnections} conexões atuais</span>
        <strong>Meta: {progress.nextMilestone}</strong>
      </div>
    </div>
  );
}

function QuickActionsCard() {
  return (
    <div style={styles.card}>
      <div style={styles.cardTitle}>Atalhos</div>

      <div style={styles.quickAction}>Ver seguidores</div>
      <div style={styles.quickAction}>Ver seguindo</div>
      <div style={styles.quickAction}>Descobrir pessoas</div>
      <div style={styles.quickAction}>Gerenciar rede</div>
    </div>
  );
}

function SearchBox({
  value,
  onChange,
  searching,
}: {
  value: string;
  onChange: (value: string) => void;
  searching: boolean;
}) {
  return (
    <div style={styles.searchWrap}>
      <input
        type="text"
        placeholder="Buscar por nome ou email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={styles.searchInput}
      />
      <div style={styles.searchHint}>
        {searching
          ? "Buscando..."
          : value.trim().length >= 2
          ? "Resultados da busca"
          : "Digite pelo menos 2 caracteres"}
      </div>
    </div>
  );
}

function SuggestionAction({
  person,
  busy,
  onInvite,
}: {
  person: Person;
  busy: boolean;
  onInvite: () => void;
}) {
  if (person.relationState === "connected") {
    return (
      <button type="button" disabled style={styles.statusBtn}>
        Na sua rede
      </button>
    );
  }

  if (person.relationState === "pending_sent") {
    return (
      <button type="button" disabled style={styles.statusBtn}>
        Convite enviado
      </button>
    );
  }

  if (person.relationState === "pending_received") {
    return (
      <button type="button" disabled style={styles.statusBtn}>
        Convite recebido
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={busy}
      style={{
        ...styles.followBtn,
        ...(busy ? styles.followBtnDisabled : {}),
      }}
      onClick={onInvite}
      title="Conexão mútua ao aceitar"
    >
      {busy ? "Enviando..." : "Conectar"}
    </button>
  );
}

function SuggestionCard({
  person,
  busy,
  onToggleFollow,
}: {
  person: Person;
  busy: boolean;
  onToggleFollow: () => void;
}) {
  const infoSignals = person.signals.slice(0, 3);

  return (
    <div style={{ ...styles.card, ...styles.suggestionCard }}>
      <div style={styles.suggestionHeader}>
        <div style={styles.suggestionIdentity}>
          <AvatarCircle name={person.name} avatar={person.avatar} size="large" />

          <div style={styles.suggestionIdentityMain}>
            <div style={styles.suggestionNameRow}>
              <div style={styles.name}>{person.name}</div>
              <span
                style={{
                  ...styles.mutualBadge,
                  ...(person.mutualConnections > 0 ? styles.mutualBadgeActive : styles.mutualBadgeMuted),
                }}
              >
                {person.mutualHumanizedText}
              </span>
              <span style={styles.scoreBadge}>Score {person.score}</span>
            </div>

            <div style={styles.headline}>{person.headline}</div>

            <div style={styles.metaLine}>
              {person.location ? <span>{person.location}</span> : null}
              {person.location && person.email ? <span>•</span> : null}
              {person.email ? <span>{person.email}</span> : null}
            </div>
          </div>
        </div>

        <div style={styles.suggestionActionWrap}>
          <SuggestionAction person={person} busy={busy} onInvite={onToggleFollow} />
          <div style={styles.actionMicrocopy}>Conexão mútua ao aceitar</div>
        </div>
      </div>

      <div style={styles.suggestionBody}>
        <div style={styles.suggestionContentColumn}>
          <div style={styles.reasonBox}>
            <span style={styles.reasonLabel}>Por que esta sugestão</span>
            <div style={styles.reasonText}>{person.reasonLabel}</div>

            {person.reasons.slice(0, 3).map((r, i) => (
              <div key={`${person.id}-reason-${i}`} style={styles.reasonItem}>
                • {r}
              </div>
            ))}
          </div>

          <div style={styles.previewBox}>
            <div style={styles.previewLabel}>Sinal narrativo</div>
            <div style={styles.previewText}>{person.preview}</div>
          </div>
        </div>

        <aside style={styles.suggestionAside}>
          <div style={styles.metricsCard}>
            <div style={styles.metricsTitle}>Leitura rápida</div>

            {infoSignals.map((s, i) => (
              <div key={`${person.id}-metric-${i}-${s}`} style={styles.metricItem}>
                <span style={styles.metricDot} />
                <span style={styles.metricText}>{s}</span>
              </div>
            ))}

            {infoSignals.length === 0 ? (
              <div style={styles.metricItem}>
                <span style={styles.metricDot} />
                <span style={styles.metricText}>Narrativa ativa</span>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

function InviteCard({
  invite,
  onAccept,
  onReject,
}: {
  invite: any;
  onAccept: () => void;
  onReject: () => void;
}) {
  const author = invite?.author || null;

  const displayName =
    author?.name_public ||
    author?.full_name ||
    author?.author_code ||
    `Usuário ${invite?.from_author_id ?? ""}`;

  const avatar = toAbsUrl(author?.avatar_url ?? null);
  const location = author?.location ? String(author.location) : "";
  const bio = author?.bio_short ? String(author.bio_short) : "";
  const preview = author?.memory_preview
    ? String(author.memory_preview)
    : "História em construção dentro da HDUD.";

  return (
    <div style={{ ...styles.card, ...styles.suggestionCard }}>
      <div style={styles.suggestionHeader}>
        <div style={styles.suggestionIdentity}>
          <AvatarCircle name={displayName} avatar={avatar} size="large" />

          <div style={styles.suggestionIdentityMain}>
            <div style={styles.name}>{displayName}</div>
            {bio ? <div style={styles.headline}>{bio}</div> : null}
            {location ? <div style={styles.metaLine}>{location}</div> : null}
          </div>
        </div>
      </div>

      <div style={{ ...styles.previewBox, marginTop: 12 }}>
        <div style={styles.previewLabel}>Sinal narrativo</div>
        <div style={styles.previewText}>{preview}</div>
      </div>

      <div style={styles.inviteActions}>
        <button style={styles.acceptBtn} onClick={onAccept}>
          Aceitar
        </button>
        <button style={styles.rejectBtn} onClick={onReject}>
          Recusar
        </button>
      </div>
    </div>
  );
}

function VanityCard({ item }: { item: VanityItem }) {
  return (
    <div style={{ ...styles.card, ...styles.vanityCard }}>
      <div style={styles.vanityTitle}>{item.title}</div>
      <div style={styles.vanitySubtitle}>{item.subtitle}</div>
      <div style={styles.time}>{item.createdAt}</div>
    </div>
  );
}

function OrbitCard({ item }: { item: OrbitItem }) {
  return (
    <div style={{ ...styles.card, ...styles.orbitCard }}>
      <div style={styles.orbitTop}>
        <div style={styles.avatarMedium}>{item.initials}</div>

        <div style={styles.orbitMain}>
          <div style={styles.orbitTitle}>
            <strong>{item.name}</strong> {item.note}
          </div>
          <div style={styles.time}>{item.createdAt}</div>
        </div>
      </div>
    </div>
  );
}

function SmartInsightCard({ item }: { item: SmartInsight }) {
  return (
    <div
      style={{
        ...styles.card,
        ...styles.smartInsightCard,
        ...(item.tone === "positive" ? styles.smartInsightCardPositive : {}),
      }}
    >
      <div style={styles.smartInsightTitle}>{item.title}</div>
      <div style={styles.smartInsightSubtitle}>{item.subtitle}</div>
    </div>
  );
}

function MetricMini({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div
      style={{
        border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
        borderRadius: 16,
        padding: "12px 10px",
        background: "var(--hdud-tone-page-bg)",
        textAlign: "center",
      }}
    >
      <div style={{ color: "var(--hdud-text)", fontSize: 20, lineHeight: 1, fontWeight: 980 }}>{value}</div>
      <div style={{ marginTop: 6, color: "var(--hdud-muted)", fontSize: 11, lineHeight: 1.25, fontWeight: 850 }}>{label}</div>
    </div>
  );
}

function CTAExpandCard() {
  return (
    <div style={{ ...styles.card, ...styles.ctaCard }}>
      <div style={styles.cardEyebrow}>Expansão narrativa</div>
      <div style={styles.cardTitleLarge}>Descubra histórias que conversam com a sua jornada</div>
      <p style={styles.ctaText}>
        Amplie sua rede narrativa e encontre pessoas com afinidade humana real para aproximar sua
        história de novas órbitas.
      </p>
      <button style={styles.ctaBtn}>Explorar conexões</button>
    </div>
  );
}

// ============================
// Página principal
// ============================

export default function NetworkPage() {
  const [summary, setSummary] = useState<NetworkSummary | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);
  const [invites, setInvites] = useState<any>({ received: [], sent: [] });
  const [networkListKind, setNetworkListKind] = useState<NetworkListKind | null>(null);
  const [networkListItems, setNetworkListItems] = useState<Person[]>([]);
  const [networkListLoading, setNetworkListLoading] = useState(false);
  const [networkListError, setNetworkListError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewPerson, setPreviewPerson] = useState<Person | null>(null);
  const searchTimerRef = useRef<number | null>(null);
  const searchRequestRef = useRef(0);

  useEffect(() => {
    void load();

    return () => {
      if (searchTimerRef.current) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  async function load() {
    try {
      setLoading(true);
      setError(null);

      const [summaryRes, suggestionsRes, invitesRes] = await Promise.all([
        apiFetch("/network/summary"),
        apiFetch("/network/suggestions"),
        apiFetch("/network/invites"),
      ]);

      setInvites(invitesRes || { received: [], sent: [] });
      setSummary(normalizeSummary(summaryRes as ApiSummary));

      const normalized =
        Array.isArray((suggestionsRes as any)?.items)
          ? (suggestionsRes as any).items.map((item: ApiSuggestion, idx: number) =>
              normalizeSuggestion(item, idx)
            )
          : [];

      setPeople(normalized);
    } catch (err: any) {
      console.error("Network load error:", err);
      setError(err?.message || "Falha ao carregar a rede.");
      setSummary(
        normalizeSummary({
          followers: 0,
          following: 0,
          newFollowers: 0,
          profileViews7d: 0,
          growth7d: "+0%",
          presenceStatus: "Inicial",
        })
      );
      setPeople([]);
      setSearchResults([]);
      setInvites({ received: [], sent: [] });
    } finally {
      setLoading(false);
    }
  }

  async function refreshSummaryOnly() {
    try {
      const newSummary = await apiFetch("/network/summary");
      setSummary(normalizeSummary(newSummary as ApiSummary));
    } catch (err) {
      console.error("Summary refresh error:", err);
    }
  }

  function scheduleSearch(raw: string) {
    const value = String(raw || "");
    setSearch(value);

    if (searchTimerRef.current) {
      window.clearTimeout(searchTimerRef.current);
    }

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSearching(false);
      setSearchResults([]);
      return;
    }

    searchTimerRef.current = window.setTimeout(() => {
      void runSearch(trimmed);
    }, 350);
  }

  async function runSearch(q: string) {
    const value = String(q || "").trim();
    const requestId = ++searchRequestRef.current;

    if (value.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    try {
      setSearching(true);
      setError(null);

      const res = await apiFetch(`/network/search?q=${encodeURIComponent(value)}`);
      if (requestId !== searchRequestRef.current) {
        return;
      }

      const normalized =
        Array.isArray((res as any)?.items)
          ? (res as any).items.map((item: ApiSuggestion, idx: number) =>
              normalizeSuggestion(item, idx)
            )
          : [];

      setSearchResults(normalized);
    } catch (err: any) {
      if (requestId !== searchRequestRef.current) {
        return;
      }
      console.error("Search error:", err);
      setError(err?.message || "Falha ao buscar pessoas.");
      setSearchResults([]);
    } finally {
      if (requestId === searchRequestRef.current) {
        setSearching(false);
      }
    }
  }

  async function acceptInvite(id: number) {
    await apiFetch(`/network/invite/${id}/accept`, { method: "POST" });
    await load();
  }

  async function rejectInvite(id: number) {
    await apiFetch(`/network/invite/${id}/reject`, { method: "POST" });
    await load();
  }

  async function sendInvite(id: number) {
    await apiFetch(`/network/invite`, {
      method: "POST",
      body: JSON.stringify({ to_author_id: id }),
    });
  }

  async function toggleFollow(person: Person) {
    if (!person?.id || busyId != null || person.relationState !== "invitable") return;

    try {
      setBusyId(person.id);
      setError(null);

      await sendInvite(person.id);
      await refreshSummaryOnly();

      setPeople((prev) =>
        prev.map((p) =>
          p.id === person.id
            ? {
                ...p,
                relationState: "pending_sent",
                reason: "Convite pendente enviado",
                reasonLabel: "Convite pendente enviado",
                primaryReason: "Convite pendente enviado",
                reasons: ["Convite pendente enviado"],
              }
            : p
        )
      );

      setSearchResults((prev) =>
        prev.map((p) =>
          p.id === person.id
            ? {
                ...p,
                relationState: "pending_sent",
                reason: "Convite pendente enviado",
                reasonLabel: "Convite pendente enviado",
                primaryReason: "Convite pendente enviado",
                reasons: ["Convite pendente enviado"],
              }
            : p
        )
      );
    } catch (err: any) {
      console.error("Invite error:", err);
      setError(err?.message || "Falha ao enviar convite.");
    } finally {
      setBusyId(null);
    }
  }


  async function loadNetworkList(kind: NetworkListKind) {
    if (networkListKind === kind && networkListItems.length > 0) {
      setNetworkListKind(null);
      return;
    }

    setNetworkListKind(kind);
    setNetworkListLoading(true);
    setNetworkListError(null);

    const endpointCandidates = kind === "followers"
      ? ["/network/followers"]
      : ["/network/following"];

    let lastError: any = null;

    for (const endpoint of endpointCandidates) {
      try {
        const result = await apiFetch(endpoint);
        const normalized = normalizeNetworkListItems(result);
        setNetworkListItems(normalized);
        setNetworkListLoading(false);
        return;
      } catch (err: any) {
        lastError = err;
      }
    }

    setNetworkListItems([]);
    setNetworkListError(
      `A contagem está disponível (${kind === "followers" ? safeSummary.followers : safeSummary.following}), mas o backend ainda não expõe a lista detalhada de ${kind === "followers" ? "seguidores" : "autores seguidos"}.`
    );
    setNetworkListLoading(false);
    void lastError;
  }

  const safeSummary = useMemo(
    () =>
      summary ||
      normalizeSummary({
        followers: 0,
        following: 0,
        newFollowers: 0,
        profileViews7d: 0,
        growth7d: "+0%",
        presenceStatus: "Inicial",
      }),
    [summary]
  );

  const vanityFeed = useMemo(() => buildVanity(safeSummary), [safeSummary]);
  const visiblePeople = useMemo(
    () => (search.trim().length >= 2 ? searchResults : people),
    [people, search, searchResults]
  );
  const orbitFeed = useMemo(() => buildOrbit(visiblePeople), [visiblePeople]);
  const smartInsights = useMemo(
    () => buildSmartInsights(safeSummary, visiblePeople),
    [safeSummary, visiblePeople]
  );

  const receivedInvites = Array.isArray(invites?.received) ? invites.received : [];
  const sentInvites = Array.isArray(invites?.sent) ? invites.sent : [];
  const totalConnections = Number(safeSummary.followers || 0) + Number(safeSummary.following || 0);
  const growthValue = parseGrowthNumber(safeSummary.growth7d);

  const refreshAction = (
    <EditorialButton variant="secondary" onClick={() => void load()} disabled={loading}>
      {loading ? "Atualizando…" : "↻ Atualizar"}
    </EditorialButton>
  );

  if (loading) {
    return (
      <div style={styles.page} data-hdud-network-hes="004.6.6">
        <EditorialPanel variant="empty" radius={24} padding={28}>
          <div style={{ color: "var(--hdud-muted)", fontSize: 14, fontWeight: 850, textAlign: "center" }}>
            Carregando sua rede narrativa…
          </div>
        </EditorialPanel>
      </div>
    );
  }

  return (
    <div style={styles.page} data-hdud-network-hes="004.6.6">
      <style>{`
        @media (max-width: 1120px) {
          [data-hdud-network-hes="004.6.6"] .hdud-network-flow-grid {
            grid-template-columns: minmax(0, 1fr) !important;
          }
        }
        @media (max-width: 760px) {
          [data-hdud-network-hes="004.6.6"] .hdud-network-list-grid {
            grid-template-columns: minmax(0, 1fr) !important;
          }
        }
        @media (max-width: 760px) {
          [data-hdud-network-hes="004.6.6"] {
            padding-left: 0 !important;
            padding-right: 0 !important;
          }
        }
      `}</style>
      <EditorialPanel variant="soft" radius={24} padding="14px 16px">
        <EditorialToolbar>
          <div style={{ minWidth: 0 }}>
            <div style={styles.hesToolbarTitle}>Mesa editorial da Rede</div>
            <div style={styles.hesToolbarSubtitle}>
              Sua rede acompanha as pessoas que começam a fazer parte da sua narrativa.
            </div>
          </div>

          <div style={styles.hesToolbarPills}>
            <span style={styles.hesPill}>{receivedInvites.length} convites</span>
            <span style={styles.hesPill}>{visiblePeople.length} sugestões</span>
            <span style={styles.hesPill}>{sentInvites.length} enviados</span>
            {refreshAction}
          </div>
        </EditorialToolbar>
      </EditorialPanel>

      <EditorialPanel variant="flat" radius={22} padding="14px 16px" style={styles.networkSummaryPanel}>
        <EditorialMetrics
          columns={4}
          items={[
            { label: "Seguidores", value: safeSummary.followers, hint: "+" + safeSummary.newFollowers + " esta semana" },
            { label: "Seguindo", value: safeSummary.following, hint: "pessoas acompanhadas" },
            { label: "Descobriram você", value: safeSummary.profileViews7d, hint: "últimos 7 dias" },
            { label: "Crescimento", value: safeSummary.growth7d, hint: growthValue > 0 ? "rede aquecida" : "ritmo inicial" },
          ]}
        />

        <div style={styles.networkSummaryActions}>
          <EditorialButton variant="secondary" onClick={() => void loadNetworkList("followers")}>
            {networkListKind === "followers" ? "Ocultar seguidores" : `Ver seguidores (${safeSummary.followers})`}
          </EditorialButton>
          <EditorialButton variant="secondary" onClick={() => void loadNetworkList("following")}>
            {networkListKind === "following" ? "Ocultar seguindo" : `Ver seguindo (${safeSummary.following})`}
          </EditorialButton>
        </div>
      </EditorialPanel>

      {networkListKind && !networkListLoading && !networkListError && networkListItems.length > 0 ? (
        <EditorialSection title={networkListTitle(networkListKind)} subtitle={networkListSubtitle(networkListKind)}>
          <EditorialCanvas variant="page" bodyStyle={{ padding: 16 }}>
            {networkListKind === "followers" ? (
              <FollowersList people={networkListItems} onPreview={setPreviewPerson} />
            ) : (
              <FollowingList people={networkListItems} onPreview={setPreviewPerson} />
            )}
          </EditorialCanvas>
        </EditorialSection>
      ) : null}

      {networkListKind && (networkListLoading || networkListError || networkListItems.length === 0) ? (
        <EditorialPanel variant="empty" radius={18} padding="12px 14px" style={styles.networkInlineNotice}>
          <strong>{networkListKind === "followers" ? "Seguidores" : "Seguindo"}</strong>
          <span>
            {networkListLoading
              ? "Abrindo sua rede real..."
              : networkListError
                ? `Contagem disponível: ${networkListKind === "followers" ? safeSummary.followers : safeSummary.following}. A lista detalhada ainda não está exposta pela API.`
                : "Nenhuma pessoa retornada para esta lista neste momento."}
          </span>
        </EditorialPanel>
      ) : null}

      <div className="hdud-network-flow-grid" style={styles.hesFlowGrid}>
        <main style={styles.hesMainFlow}>
          <EditorialSection
            title="Convites recebidos"
            subtitle="Pedidos de conexão aguardando sua decisão."
          >
            {receivedInvites.length === 0 ? (
              <EditorialEmptyState
                title="Nenhum convite pendente"
                description="Quando alguém quiser se aproximar da sua história, o convite aparecerá aqui."
                icon="⌁"
              />
            ) : (
              <div style={styles.hesStack}>
                {receivedInvites.map((i: any) => (
                  <InviteCard
                    key={i.invite_id}
                    invite={i}
                    onAccept={() => void acceptInvite(i.invite_id)}
                    onReject={() => void rejectInvite(i.invite_id)}
                  />
                ))}
              </div>
            )}
          </EditorialSection>

          <EditorialSection
            title="Pessoas para descobrir"
            subtitle="Sugestões reais da sua rede e busca por pessoas próximas da sua narrativa."
            actions={
              <span style={styles.hesSectionMeta}>
                {search.trim().length >= 2
                  ? `${visiblePeople.length} resultados`
                  : `${visiblePeople.length} sugestões ativas`}
              </span>
            }
          >
            <EditorialCanvas variant="page" bodyStyle={{ padding: 16 }}>
              <NetworkSearchBar value={search} onChange={scheduleSearch} searching={searching} />

              {error ? <div style={styles.errorBox}>{error}</div> : null}

              {visiblePeople.length === 0 ? (
                <EditorialEmptyState
                  title={search.trim().length >= 2 ? "Nenhum usuário encontrado" : "Sua rede está começando a ganhar forma"}
                  description={
                    search.trim().length >= 2
                      ? "Tente buscar por outro nome, email ou author code."
                      : "Ainda não encontramos sugestões humanas válidas para você neste momento."
                  }
                  icon="◎"
                />
              ) : (
                <div style={styles.hesStack}>
                  {visiblePeople.map((p) => (
                    <SuggestedAuthorCard
                      key={p.id}
                      person={p}
                      busy={busyId === p.id}
                      onToggleFollow={() => void toggleFollow(p)}
                      onPreview={setPreviewPerson}
                    />
                  ))}
                </div>
              )}
            </EditorialCanvas>
          </EditorialSection>
        </main>

        <aside style={styles.hesAsideFlow}>
          <NetworkInsights insights={smartInsights} orbit={orbitFeed} topPeople={visiblePeople} />

          <EditorialSection title="Presença social">
            <EditorialPanel variant="soft" radius={20} padding="14px 14px">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                <MetricMini value={safeSummary.followers} label="Seguidores" />
                <MetricMini value={safeSummary.following} label="Seguindo" />
              </div>
              <div style={{ marginTop: 10, color: "var(--hdud-muted)", fontSize: 12, fontWeight: 800, lineHeight: 1.45 }}>
                {safeSummary.newFollowers > 0
                  ? `+${safeSummary.newFollowers} pessoas começaram a acompanhar sua narrativa nesta semana.`
                  : "Sua rede está em formação, sem criar uma coluna lateral longa quando ainda há poucos sinais."}
              </div>
            </EditorialPanel>
          </EditorialSection>

          {orbitFeed.length > 0 ? (
            <EditorialSection title="Sua órbita">
              <div style={styles.hesStackSmall}>
                {orbitFeed.slice(0, 2).map((item) => <OrbitCard key={item.id} item={item} />)}
              </div>
            </EditorialSection>
          ) : null}
        </aside>
      </div>

      <ProfilePreviewModal
        open={!!previewPerson}
        person={previewPerson}
        busy={previewPerson ? busyId === previewPerson.id : false}
        onClose={() => setPreviewPerson(null)}
        onConnect={
          previewPerson && previewPerson.relationState === "invitable"
            ? () => void toggleFollow(previewPerson)
            : undefined
        }
      />
    </div>
  );
}

// ============================
// Styles
// ============================

const styles: Record<string, React.CSSProperties> = {
  page: {
    width: "100%",
    maxWidth: 1120,
    margin: "0 auto",
    padding: "0 8px 34px",
    boxSizing: "border-box",
    background: "transparent",
    minHeight: "100%",
    display: "flex",
    flexDirection: "column",
    gap: 18,
  },

  hesFlowGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(300px, 350px)",
    gap: 18,
    alignItems: "start",
    width: "100%",
    minWidth: 0,
  },

  hesMainFlow: {
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 18,
  },

  hesAsideFlow: {
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 16,
    position: "relative",
    top: "auto",
    overflow: "visible",
    maxHeight: "none",
  },

  hesStack: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },

  hesStackSmall: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },

  networkSummaryPanel: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },

  networkSummaryActions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 10,
  },

  networkInlineNotice: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    color: "var(--hdud-muted)",
    fontSize: 12,
    fontWeight: 820,
    textAlign: "center",
  },

  networkListGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 10,
  },

  networkListRow: {
    border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
    background: "var(--hdud-tone-page-bg)",
  },

  networkListIdentity: {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    gap: 12,
    alignItems: "center",
  },

  networkListName: {
    color: "var(--hdud-text)",
    fontSize: 14,
    lineHeight: 1.2,
    fontWeight: 950,
    letterSpacing: "-0.025em",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  networkListMeta: {
    marginTop: 4,
    color: "var(--hdud-muted)",
    fontSize: 12,
    lineHeight: 1.35,
    fontWeight: 780,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  networkListSignal: {
    marginTop: 5,
    color: "color-mix(in srgb, var(--hdud-muted) 78%, transparent)",
    fontSize: 11,
    lineHeight: 1.3,
    fontWeight: 820,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  hesToolbarTitle: {
    color: "var(--hdud-text)",
    fontSize: 16,
    fontWeight: 980,
    letterSpacing: "-0.035em",
  },

  hesToolbarSubtitle: {
    marginTop: 3,
    color: "var(--hdud-muted)",
    fontSize: 12,
    fontWeight: 800,
    lineHeight: 1.35,
  },

  hesToolbarPills: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    flexWrap: "wrap",
  },

  hesPill: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 34,
    borderRadius: 999,
    padding: "7px 11px",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)",
    background: "var(--hdud-tone-page-bg)",
    color: "var(--hdud-text)",
    fontSize: 12,
    fontWeight: 930,
  },

  hesSectionMeta: {
    color: "var(--hdud-muted)",
    fontSize: 12,
    fontWeight: 850,
    whiteSpace: "nowrap",
  },

  section: {
    marginBottom: "16px",
  },

  sectionCompact: {
    marginBottom: "10px",
  },

  sectionHeader: {
    display: "flex",
    alignItems: "end",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "10px",
  },

  sectionEyebrow: {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--hdud-muted)",
    marginBottom: 4,
  },

  sectionTitle: {
    margin: 0,
    fontSize: 21,
    lineHeight: 1.08,
    color: "var(--hdud-text)",
  },

  sectionMeta: {
    fontSize: 12,
    color: "#7c7c7c",
    whiteSpace: "nowrap",
    paddingBottom: 4,
  },

  railTitle: {
    margin: "0 0 8px 0",
    fontSize: 14,
    lineHeight: 1.18,
    color: "var(--hdud-text)",
  },

  card: {
    background: "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 99%, var(--hdud-surface)), color-mix(in srgb, var(--hdud-surface-2) 95%, var(--hdud-surface)))",
    borderRadius: 22,
    padding: 13,
    marginBottom: 7,
    boxShadow: "0 18px 46px color-mix(in srgb, var(--hdud-shadow-2) 10%, transparent), inset 0 1px 0 rgba(255,255,255,0.28)",
    border: "1px solid color-mix(in srgb, var(--hdud-border) 72%, transparent)",
    transition: "all 0.2s ease",
    backdropFilter: "blur(8px)",
    boxSizing: "border-box",
    overflow: "hidden",
  },

  presenceCard: {
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(251,248,242,0.96) 100%)",
  },

  progressCard: {
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(246,244,238,0.96) 100%)",
  },

  suggestionCard: {
    padding: 15,
    maxWidth: "100%",
  },

  vanityCard: {
    padding: 11,
    marginBottom: 6,
  },

  orbitCard: {
    padding: 11,
    marginBottom: 6,
  },

  smartInsightCard: {
    padding: 11,
    marginBottom: 6,
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(249,247,242,0.96) 100%)",
  },

  smartInsightCardPositive: {
    border: "1px solid rgba(21, 153, 71, 0.18)",
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(240,250,244,0.98) 100%)",
  },

  ctaCard: {
    background:
      "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(247,242,234,0.96) 100%)",
  },

  cardEyebrow: {
    fontSize: 10,
    fontWeight: 800,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--hdud-muted)",
    marginBottom: 6,
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: 850,
    color: "var(--hdud-text)",
    marginBottom: 12,
  },

  cardTitleLarge: {
    fontSize: 19,
    lineHeight: 1.12,
    fontWeight: 800,
    color: "var(--hdud-text)",
    marginBottom: 7,
  },

  presenceTitle: {
    fontSize: 20,
    lineHeight: 1.05,
    fontWeight: 800,
    color: "var(--hdud-text)",
    marginBottom: 12,
  },

  presenceStats: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 8,
    marginBottom: 7,
  },

  presenceStatBox: {
    background: "rgba(15, 23, 42, 0.03)",
    borderRadius: 12,
    padding: "10px 9px",
  },

  presenceNumber: {
    fontSize: 23,
    fontWeight: 800,
    lineHeight: 1,
    color: "var(--hdud-text)",
    marginBottom: 6,
  },

  presenceLabel: {
    fontSize: 12,
    color: "var(--hdud-muted)",
  },

  presenceHighlight: {
    marginTop: 2,
    color: "#159947",
    fontWeight: 800,
    fontSize: 15,
  },

  presenceDivider: {
    height: 1,
    background: "rgba(15, 23, 42, 0.08)",
    margin: "10px 0",
  },

  presenceLine: {
    display: "flex",
    alignItems: "start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 7,
    fontSize: 12,
    color: "var(--hdud-text)",
  },

  presenceLineLabel: {
    color: "var(--hdud-muted)",
    lineHeight: 1.35,
  },

  presenceBadgeRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },

  presenceBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 9px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700,
    background: "rgba(21, 153, 71, 0.1)",
    color: "#0d7a38",
  },

  progressTitle: {
    fontSize: 15,
    lineHeight: 1.18,
    fontWeight: 800,
    color: "var(--hdud-text)",
    marginBottom: 6,
  },

  progressSubtitle: {
    fontSize: 12,
    lineHeight: 1.42,
    color: "var(--hdud-muted)",
    marginBottom: 7,
  },

  progressBarTrack: {
    width: "100%",
    height: 8,
    borderRadius: 999,
    background: "rgba(15, 23, 42, 0.08)",
    overflow: "hidden",
    marginBottom: 7,
  },

  progressBarFill: {
    height: "100%",
    borderRadius: 999,
    background: "linear-gradient(90deg, #0f172a 0%, #159947 100%)",
  },

  progressMetaRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    fontSize: 12,
    color: "var(--hdud-muted)",
  },

  quickAction: {
    padding: "8px 0",
    borderBottom: "1px solid rgba(15, 23, 42, 0.06)",
    fontSize: 12,
    fontWeight: 800,
    color: "#1f2937",
  },

  searchWrap: {
    marginBottom: 7,
  },

  searchInput: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15, 23, 42, 0.12)",
    background: "var(--hdud-tone-page-bg)",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  },

  searchHint: {
    fontSize: 12,
    color: "var(--hdud-muted)",
    marginTop: 6,
  },

  suggestionHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "flex-start",
    marginBottom: 7,
  },

  suggestionIdentity: {
    display: "flex",
    gap: 10,
    minWidth: 0,
    flex: 1,
  },

  suggestionIdentityMain: {
    minWidth: 0,
    flex: 1,
  },

  suggestionNameRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    marginBottom: 4,
  },

  suggestionActionWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: 8,
    minWidth: 132,
  },

  actionMicrocopy: {
    fontSize: 11,
    color: "var(--hdud-muted)",
    textAlign: "right",
    lineHeight: 1.35,
  },

  suggestionBody: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 184px",
    gap: 12,
    alignItems: "start",
  },

  suggestionContentColumn: {
    minWidth: 0,
  },

  suggestionAside: {
    minWidth: 0,
  },

  metricsCard: {
    background: "rgba(15, 23, 42, 0.03)",
    borderRadius: 14,
    padding: 11,
    border: "1px solid rgba(15, 23, 42, 0.05)",
  },

  metricsTitle: {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--hdud-muted)",
    marginBottom: 7,
  },

  metricItem: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },

  metricDot: {
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: "var(--hdud-text)",
    flexShrink: 0,
  },

  metricText: {
    fontSize: 13,
    lineHeight: 1.4,
    color: "#374151",
  },

  mutualBadge: {
    display: "inline-flex",
    alignItems: "center",
    borderRadius: 999,
    padding: "6px 9px",
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: "0.02em",
  },

  mutualBadgeActive: {
    background: "rgba(15, 23, 42, 0.08)",
    color: "var(--hdud-text)",
  },

  mutualBadgeMuted: {
    background: "rgba(15, 23, 42, 0.04)",
    color: "var(--hdud-muted)",
  },

  scoreBadge: {
    fontSize: 11,
    fontWeight: 800,
    background: "rgba(15, 23, 42, 0.06)",
    padding: "4px 8px",
    borderRadius: 8,
    color: "var(--hdud-text)",
  },

  avatarLarge: {
    width: 44,
    height: 44,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #d8d1c5 0%, #beb5a7 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#243041",
    fontWeight: 800,
    fontSize: 16,
    flexShrink: 0,
    overflow: "hidden",
  },

  avatarMedium: {
    width: 36,
    height: 36,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #d8d1c5 0%, #beb5a7 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#243041",
    fontWeight: 800,
    fontSize: 13,
    flexShrink: 0,
    overflow: "hidden",
  },

  avatarImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },

  name: {
    fontWeight: 800,
    fontSize: 23,
    color: "var(--hdud-text)",
    lineHeight: 1.05,
  },

  headline: {
    fontSize: 12,
    lineHeight: 1.32,
    color: "var(--hdud-muted)",
    marginBottom: 6,
  },

  metaLine: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    fontSize: 12,
    color: "var(--hdud-muted)",
  },

  reasonBox: {
    background: "rgba(15, 23, 42, 0.03)",
    borderRadius: 14,
    padding: "10px 12px",
    marginBottom: 12,
  },

  reasonLabel: {
    display: "block",
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--hdud-muted)",
    marginBottom: 6,
  },

  reasonText: {
    fontSize: 13,
    lineHeight: 1.45,
    color: "#374151",
    fontWeight: 700,
  },

  reasonItem: {
    fontSize: 12,
    color: "#475569",
    marginTop: 4,
    lineHeight: 1.45,
  },

  previewBox: {
    borderLeft: "3px solid rgba(15, 23, 42, 0.12)",
    paddingLeft: 12,
  },

  previewLabel: {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--hdud-muted)",
    marginBottom: 6,
  },

  previewText: {
    fontSize: 13,
    lineHeight: 1.42,
    color: "var(--hdud-text)",
    fontStyle: "italic",
  },

  followBtn: {
    padding: "8px 12px",
    borderRadius: 12,
    border: "none",
    background: "var(--hdud-text)",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13,
    whiteSpace: "nowrap",
    minWidth: 104,
  },

  statusBtn: {
    padding: "8px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15, 23, 42, 0.12)",
    background: "rgba(15, 23, 42, 0.04)",
    color: "#475569",
    cursor: "default",
    fontWeight: 700,
    fontSize: 13,
    whiteSpace: "nowrap",
    minWidth: 104,
  },

  followBtnDisabled: {
    opacity: 0.7,
    cursor: "default",
  },

  acceptBtn: {
    padding: "8px 12px",
    borderRadius: 12,
    border: "none",
    background: "var(--hdud-tone-accent)",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13,
  },

  rejectBtn: {
    padding: "8px 12px",
    borderRadius: 12,
    border: "1px solid rgba(15, 23, 42, 0.12)",
    background: "var(--hdud-tone-page-bg)",
    color: "var(--hdud-text)",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13,
  },

  inviteActions: {
    display: "flex",
    gap: 10,
    marginTop: 10,
  },

  orbitTop: {
    display: "grid",
    gridTemplateColumns: "36px minmax(0, 1fr)",
    gap: 10,
    alignItems: "start",
  },

  orbitMain: {
    minWidth: 0,
  },

  orbitTitle: {
    fontSize: 12,
    lineHeight: 1.34,
    color: "var(--hdud-text)",
    marginBottom: 4,
  },

  vanityTitle: {
    fontSize: 12,
    lineHeight: 1.32,
    fontWeight: 800,
    color: "var(--hdud-text)",
    marginBottom: 6,
  },

  vanitySubtitle: {
    fontSize: 12,
    lineHeight: 1.45,
    color: "var(--hdud-muted)",
    marginBottom: 6,
  },

  smartInsightTitle: {
    fontSize: 12,
    lineHeight: 1.32,
    fontWeight: 800,
    color: "var(--hdud-text)",
    marginBottom: 6,
  },

  smartInsightSubtitle: {
    fontSize: 12,
    lineHeight: 1.5,
    color: "var(--hdud-muted)",
  },

  time: {
    fontSize: 12,
    color: "var(--hdud-muted)",
    marginTop: 2,
  },

  ctaText: {
    fontSize: 12,
    lineHeight: 1.44,
    marginBottom: 7,
    color: "#4b5563",
  },

  ctaBtn: {
    width: "100%",
    padding: 9,
    borderRadius: 11,
    border: "none",
    background: "var(--hdud-text)",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 800,
    fontSize: 14,
  },

  errorBox: {
    marginBottom: 7,
    padding: 11,
    borderRadius: 13,
    background: "rgba(185, 28, 28, 0.08)",
    color: "#991b1b",
    border: "1px solid rgba(185, 28, 28, 0.18)",
    whiteSpace: "pre-wrap",
  },
};