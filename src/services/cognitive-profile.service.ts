// C:\HDUD_DATA\hdud-web-app\src\services\cognitive-profile.service.ts

export type CognitiveEngineName =
  | "cognitive-profile"
  | "symbolic-recurrence"
  | "memory-resonance"
  | "continuity"
  | "life-timeline"
  | "life-event-significance"
  | "book-orchestration";

export type CognitiveEngineResult<T = any> = {
  ok: boolean;
  engine: CognitiveEngineName;
  endpoint: string;
  data: T | null;
  error: string | null;
};

const API_BASE =
  (
    (import.meta as any).env?.VITE_API_URL ||
    (import.meta as any).env?.VITE_API_BASE_URL ||
    "http://localhost:4000"
  ).replace(/\/+$/, "");

function buildUrl(path: string) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${cleanPath}`;
}

function withQuery(path: string, params?: Record<string, string | number | null | undefined>) {
  if (!params) return path;

  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && String(value).trim()) {
      search.set(key, String(value));
    }
  });

  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

async function getJsonFromEndpoint<T>(
  endpoint: string,
  token: string,
  engine: CognitiveEngineName
): Promise<CognitiveEngineResult<T>> {
  try {
    const response = await fetch(buildUrl(endpoint), {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        ok: false,
        engine,
        endpoint,
        data,
        error:
          data?.error ||
          data?.detail ||
          `Falha HTTP ${response.status} ao carregar ${engine}.`,
      };
    }

    return {
      ok: true,
      engine,
      endpoint,
      data,
      error: null,
    };
  } catch (err: any) {
    return {
      ok: false,
      engine,
      endpoint,
      data: null,
      error: err?.message || `Erro ao carregar ${engine}.`,
    };
  }
}

async function getJsonWithFallback<T>(
  endpoints: string[],
  token: string,
  engine: CognitiveEngineName
): Promise<CognitiveEngineResult<T>> {
  let lastResult: CognitiveEngineResult<T> | null = null;

  for (const endpoint of endpoints) {
    const result = await getJsonFromEndpoint<T>(endpoint, token, engine);

    if (result.ok) {
      return result;
    }

    lastResult = result;
  }

  return (
    lastResult || {
      ok: false,
      engine,
      endpoint: endpoints[0] || "",
      data: null,
      error: `Nenhum endpoint disponível para ${engine}.`,
    }
  );
}

function narrativeEndpoints(path: string, params?: Record<string, string | number | null | undefined>) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  return [
    withQuery(`/api/narrative${cleanPath}`, params),
    withQuery(`/narrative${cleanPath}`, params),
  ];
}

export function getAuthorCognitiveProfile(token: string) {
  return getJsonWithFallback(
    [
      ...narrativeEndpoints("/cognitive-profile"),
      ...narrativeEndpoints("/author-cognitive-profile"),
    ],
    token,
    "cognitive-profile"
  );
}

export function getSymbolicRecurrence(token: string, limit = 100) {
  return getJsonWithFallback(
    narrativeEndpoints("/symbolic-recurrence", { limit }),
    token,
    "symbolic-recurrence"
  );
}

export function getMemoryResonance(token: string, limit = 50) {
  return getJsonWithFallback(
    narrativeEndpoints("/memory-resonance", { limit }),
    token,
    "memory-resonance"
  );
}

export function getNarrativeContinuity(token: string, limit = 300) {
  return getJsonWithFallback(
    narrativeEndpoints("/continuity", { limit }),
    token,
    "continuity"
  );
}

export function getLifeTimeline(token: string, limit = 300) {
  return getJsonWithFallback(
    narrativeEndpoints("/life-timeline", { limit }),
    token,
    "life-timeline"
  );
}

export function getLifeEventSignificance(token: string, limit = 300) {
  return getJsonWithFallback(
    narrativeEndpoints("/life-event-significance", { limit }),
    token,
    "life-event-significance"
  );
}

export function getBookOrchestration(token: string, limit = 300) {
  return getJsonWithFallback(
    narrativeEndpoints("/book-orchestration", { limit }),
    token,
    "book-orchestration"
  );
}

export async function getCognitiveProfileBundle(token: string) {
  const [
    cognitiveProfile,
    symbolicRecurrence,
    memoryResonance,
    continuity,
    lifeTimeline,
    lifeEventSignificance,
    bookOrchestration,
  ] = await Promise.all([
    getAuthorCognitiveProfile(token),
    getSymbolicRecurrence(token),
    getMemoryResonance(token),
    getNarrativeContinuity(token),
    getLifeTimeline(token),
    getLifeEventSignificance(token),
    getBookOrchestration(token),
  ]);

  return {
    cognitiveProfile,
    symbolicRecurrence,
    memoryResonance,
    continuity,
    lifeTimeline,
    lifeEventSignificance,
    bookOrchestration,
  };
}