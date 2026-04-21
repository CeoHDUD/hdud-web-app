// C:\HDUD_DATA\hdud-web-app\src\hooks\useUsage.ts

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type UsageResponse = {
  ok: boolean;
  plan: {
    code: string;
    name: string;
    max_audio_seconds: number;
    monthly_seconds: number;
  };
  usage: {
    reference_year: number;
    reference_month: number;
    consumed_seconds: number;
    reserved_seconds: number;
    remaining_seconds: number;
    audio_count: number;
  };
};

export type UsageLevel = "normal" | "warning" | "critical";

export type UsageSnapshot = {
  totalSeconds: number;
  consumedSeconds: number;
  reservedSeconds: number;
  effectiveUsedSeconds: number;
  remainingSeconds: number;
  maxAudioSeconds: number;
  audioCount: number;
  usedPct: number;
  remainingPct: number;
  level: UsageLevel;
  isExhausted: boolean;
  isNearLimit: boolean;
};

type CacheEntry = {
  data: UsageResponse | null;
  error: Error | null;
  fetchedAt: number;
};

type FetchOptions = {
  force?: boolean;
  signal?: AbortSignal;
};

type UsageRefreshEventDetail = {
  force?: boolean;
  source?: string;
  at?: number;
};

const USAGE_CACHE_TTL_MS = 30_000;
const USAGE_DEBOUNCE_MS = 180;
const FOCUS_REVALIDATE_MIN_INTERVAL_MS = 15_000;
const USAGE_REFRESH_EVENT = "hdud:usage:refresh";

const usageCache = new Map<string, CacheEntry>();
const usageInflight = new Map<string, Promise<UsageResponse | null>>();
const usageDebounceTimers = new Map<string, number>();

function getTokenFromStorage(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

function buildCacheKey(token?: string | null) {
  return token ? `usage:${token}` : "usage:anonymous";
}

function getNow() {
  return Date.now();
}

function getCacheEntry(key: string): CacheEntry | null {
  return usageCache.get(key) ?? null;
}

function setCacheEntry(key: string, data: UsageResponse | null, error: Error | null) {
  usageCache.set(key, {
    data,
    error,
    fetchedAt: getNow(),
  });
}

function isCacheFresh(entry: CacheEntry | null, ttlMs = USAGE_CACHE_TTL_MS) {
  if (!entry) return false;
  return getNow() - entry.fetchedAt <= ttlMs;
}

function normalizeUsageResponse(input: any): UsageResponse | null {
  if (!input || input.ok !== true) return null;

  const plan = input.plan ?? {};
  const usage = input.usage ?? {};

  return {
    ok: true,
    plan: {
      code: String(plan.code ?? ""),
      name: String(plan.name ?? ""),
      max_audio_seconds: Math.max(0, Number(plan.max_audio_seconds || 0)),
      monthly_seconds: Math.max(0, Number(plan.monthly_seconds || 0)),
    },
    usage: {
      reference_year: Math.max(0, Number(usage.reference_year || 0)),
      reference_month: Math.max(0, Number(usage.reference_month || 0)),
      consumed_seconds: Math.max(0, Number(usage.consumed_seconds || 0)),
      reserved_seconds: Math.max(0, Number(usage.reserved_seconds || 0)),
      remaining_seconds: Math.max(0, Number(usage.remaining_seconds || 0)),
      audio_count: Math.max(0, Number(usage.audio_count || 0)),
    },
  };
}

async function fetchUsage(
  token: string,
  options?: FetchOptions
): Promise<UsageResponse | null> {
  const key = buildCacheKey(token);
  const force = !!options?.force;

  const cached = getCacheEntry(key);
  if (!force && isCacheFresh(cached)) {
    return cached?.data ?? null;
  }

  const inflight = usageInflight.get(key);
  if (inflight && !force) {
    return inflight;
  }

  const request = (async () => {
    const res = await fetch("/api/me/usage", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal: options?.signal,
    });

    if (!res.ok) {
      throw new Error(`Erro ao carregar usage (${res.status})`);
    }

    const json = await res.json();
    const normalized = normalizeUsageResponse(json);
    setCacheEntry(key, normalized, null);
    return normalized;
  })();

  usageInflight.set(key, request);

  try {
    return await request;
  } catch (err: any) {
    const error =
      err instanceof Error
        ? err
        : new Error(typeof err === "string" ? err : "Erro ao carregar usage");
    setCacheEntry(key, cached?.data ?? null, error);
    throw error;
  } finally {
    usageInflight.delete(key);
  }
}

export function formatSeconds(seconds: number) {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  if (safe <= 0) return "0s";

  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;

  if (h > 0) {
    if (m === 0 && s === 0) return `${h}h`;
    if (s === 0) return `${h}h ${m}m`;
    return `${h}h ${m}m ${s}s`;
  }

  if (m > 0 && s > 0) return `${m}m ${s}s`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

export function buildUsageSnapshot(data: UsageResponse) {
  if (!data?.plan || !data?.usage) return null;

  const totalSeconds = Math.max(0, Number(data.plan.monthly_seconds || 0));
  const consumedSeconds = Math.max(0, Number(data.usage.consumed_seconds || 0));
  const reservedSeconds = Math.max(0, Number(data.usage.reserved_seconds || 0));
  const effectiveUsedSeconds = Math.max(0, consumedSeconds + reservedSeconds);
  const remainingSeconds = Math.max(0, totalSeconds - effectiveUsedSeconds);

  const usedPct =
    totalSeconds > 0
      ? Math.max(0, Math.min(100, (effectiveUsedSeconds / totalSeconds) * 100))
      : 0;

  const remainingPct =
    totalSeconds > 0
      ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100))
      : 0;

  let level: UsageLevel = "normal";
  if (usedPct >= 90) level = "critical";
  else if (usedPct >= 70) level = "warning";

  return {
    totalSeconds,
    consumedSeconds,
    reservedSeconds,
    effectiveUsedSeconds,
    remainingSeconds,
    maxAudioSeconds: Math.max(0, Number(data.plan.max_audio_seconds || 0)),
    audioCount: Math.max(0, Number(data.usage.audio_count || 0)),
    usedPct,
    remainingPct,
    level,
    isExhausted: remainingSeconds <= 0,
    isNearLimit: usedPct >= 70,
  };
}

export function invalidateUsageCache(token?: string | null) {
  if (!token) return;
  usageCache.delete(buildCacheKey(token));
}

export function primeUsageCache(token: string, data: UsageResponse | null) {
  setCacheEntry(buildCacheKey(token), data, null);
}

export function dispatchUsageRefresh(detail?: UsageRefreshEventDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<UsageRefreshEventDetail>(USAGE_REFRESH_EVENT, {
      detail: {
        force: true,
        at: Date.now(),
        ...detail,
      },
    })
  );
}

export function useUsage(token?: string | null) {
  const resolvedToken = useMemo(() => token ?? getTokenFromStorage(), [token]);
  const cacheKey = useMemo(() => buildCacheKey(resolvedToken), [resolvedToken]);
  const initialCache = useMemo(() => getCacheEntry(cacheKey), [cacheKey]);

  const [usage, setUsage] = useState<UsageResponse | null>(initialCache?.data ?? null);
  const [loading, setLoading] = useState<boolean>(
    () => !!resolvedToken && !(initialCache?.data)
  );
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<Error | null>(initialCache?.error ?? null);

  const lastFocusRevalidateAtRef = useRef(0);

  const load = useCallback(
    async (options?: FetchOptions) => {
      if (!resolvedToken) {
        setUsage(null);
        setError(null);
        setLoading(false);
        setIsValidating(false);
        return null;
      }

      const cached = getCacheEntry(cacheKey);
      const hasCachedData = !!cached?.data;

      setError(null);
      setLoading(!hasCachedData);
      setIsValidating(hasCachedData);

      try {
        const data = await fetchUsage(resolvedToken, options);
        setUsage(data);
        setError(null);
        return data;
      } catch (err: any) {
        const normalizedError =
          err instanceof Error
            ? err
            : new Error(typeof err === "string" ? err : "Erro ao carregar usage");
        setError(normalizedError);

        const fallbackCache = getCacheEntry(cacheKey);
        if (fallbackCache?.data) {
          setUsage(fallbackCache.data);
          return fallbackCache.data;
        }

        setUsage(null);
        return null;
      } finally {
        setLoading(false);
        setIsValidating(false);
      }
    },
    [resolvedToken, cacheKey]
  );

  const reload = useCallback(async () => {
    return load({ force: true });
  }, [load]);

  useEffect(() => {
    if (!resolvedToken) {
      setUsage(null);
      setError(null);
      setLoading(false);
      setIsValidating(false);
      return;
    }

    const cached = getCacheEntry(cacheKey);
    if (cached?.data) {
      setUsage(cached.data);
      setError(cached.error ?? null);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const existingTimer = usageDebounceTimers.get(cacheKey);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }

    const controller = new AbortController();

    const timerId = window.setTimeout(() => {
      void load({ signal: controller.signal });
      usageDebounceTimers.delete(cacheKey);
    }, USAGE_DEBOUNCE_MS);

    usageDebounceTimers.set(cacheKey, timerId);

    return () => {
      controller.abort();

      const currentTimer = usageDebounceTimers.get(cacheKey);
      if (currentTimer) {
        window.clearTimeout(currentTimer);
        usageDebounceTimers.delete(cacheKey);
      }
    };
  }, [resolvedToken, cacheKey, load]);

  useEffect(() => {
    if (!resolvedToken) return;

    function revalidateOnFocus() {
      const now = getNow();
      if (now - lastFocusRevalidateAtRef.current < FOCUS_REVALIDATE_MIN_INTERVAL_MS) {
        return;
      }

      lastFocusRevalidateAtRef.current = now;
      void load();
    }

    function revalidateOnOnline() {
      void load();
    }

    window.addEventListener("focus", revalidateOnFocus);
    window.addEventListener("online", revalidateOnOnline);

    return () => {
      window.removeEventListener("focus", revalidateOnFocus);
      window.removeEventListener("online", revalidateOnOnline);
    };
  }, [resolvedToken, load]);

  useEffect(() => {
    if (!resolvedToken) return;

    function onUsageRefresh(event: Event) {
      const customEvent = event as CustomEvent<UsageRefreshEventDetail>;
      const shouldForce = customEvent.detail?.force !== false;
      if (shouldForce) {
        invalidateUsageCache(resolvedToken);
      }
      void load({ force: shouldForce });
    }

    window.addEventListener(USAGE_REFRESH_EVENT, onUsageRefresh);

    return () => {
      window.removeEventListener(USAGE_REFRESH_EVENT, onUsageRefresh);
    };
  }, [resolvedToken, load]);

  const snapshot = useMemo(() => {
    if (!usage) return null;
    return buildUsageSnapshot(usage);
  }, [usage]);

  return {
    usage,
    data: usage,
    loading,
    isValidating,
    error,
    snapshot,
    reload,
  };
}