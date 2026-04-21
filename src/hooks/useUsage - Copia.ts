// C:\HDUD_DATA\hdud-web-app\src\hooks\useUsage.ts

import { useEffect, useState, useCallback, useMemo } from "react";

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

export function formatSeconds(sec: number) {
  const safe = Number.isFinite(sec) ? Math.max(0, Math.floor(sec)) : 0;

  if (safe <= 0) return "0s";

  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;

  if (h > 0) {
    if (m === 0 && s === 0) return `${h}h`;
    if (s === 0) return `${h}h ${m}m`;
    return `${h}h ${m}m ${s}s`;
  }

  if (m === 0) return `${s}s`;
  if (s === 0) return `${m} min`;

  return `${m}m ${s}s`;
}

export function usageLevel(remaining: number, total: number): UsageLevel {
  if (total <= 0) return "normal";

  const safeRemaining = Math.max(0, remaining);
  const pct = safeRemaining / total;

  if (pct <= 0.2) return "critical";
  if (pct <= 0.4) return "warning";

  return "normal";
}

export function normalizeUsageResponse(input: any): UsageResponse | null {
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
      reference_year: Number(usage.reference_year || 0),
      reference_month: Number(usage.reference_month || 0),
      consumed_seconds: Math.max(0, Number(usage.consumed_seconds || 0)),
      reserved_seconds: Math.max(0, Number(usage.reserved_seconds || 0)),
      remaining_seconds: Math.max(0, Number(usage.remaining_seconds || 0)),
      audio_count: Math.max(0, Number(usage.audio_count || 0)),
    },
  };
}

export function buildUsageSnapshot(usage: UsageResponse | null): UsageSnapshot | null {
  if (!usage?.ok) return null;

  const totalSeconds = Math.max(0, Number(usage.plan?.monthly_seconds || 0));
  const consumedSeconds = Math.max(0, Number(usage.usage?.consumed_seconds || 0));
  const reservedSeconds = Math.max(0, Number(usage.usage?.reserved_seconds || 0));
  const remainingSeconds = Math.max(0, Number(usage.usage?.remaining_seconds || 0));
  const maxAudioSeconds = Math.max(0, Number(usage.plan?.max_audio_seconds || 0));
  const audioCount = Math.max(0, Number(usage.usage?.audio_count || 0));

  const effectiveUsedSeconds = Math.max(0, consumedSeconds + reservedSeconds);
  const usedPct =
    totalSeconds > 0 ? Math.max(0, Math.min(100, (effectiveUsedSeconds / totalSeconds) * 100)) : 0;
  const remainingPct =
    totalSeconds > 0 ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100)) : 0;
  const level = usageLevel(remainingSeconds, totalSeconds);
  const isExhausted = totalSeconds > 0 && remainingSeconds <= 0;
  const isNearLimit = !isExhausted && remainingPct <= 20;

  return {
    totalSeconds,
    consumedSeconds,
    reservedSeconds,
    effectiveUsedSeconds,
    remainingSeconds,
    maxAudioSeconds,
    audioCount,
    usedPct,
    remainingPct,
    level,
    isExhausted,
    isNearLimit,
  };
}

export function useUsage(token?: string | null) {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const res = await fetch("/api/me/usage", {
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : undefined,
        cache: "no-store",
      });

      if (!res.ok) {
        setData(null);
        return;
      }

      const json = await res.json();
      const normalized = normalizeUsageResponse(json);

      setData(normalized);
    } catch (err) {
      console.error("Erro ao carregar usage:", err);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const snapshot = useMemo(() => buildUsageSnapshot(data), [data]);

  return {
    data,
    loading,
    reload: load,
    snapshot,
  };
}