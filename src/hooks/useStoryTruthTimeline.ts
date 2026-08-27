// C:\HDUD_DATA\hdud-web-app\src\hooks\useStoryTruthTimeline.ts

import { useCallback, useEffect, useState } from 'react';

export type StoryTimelineEvent = {
  memory_id?: number | null;
  title: string;
  memory_date?: string | null;
  phase?: string;
  event_type?: string;
  roles?: string[];
  confidence?: number;
  paragraph_ids?: string[];
  paragraph_orders?: number[];
};

export type StoryParagraphTimeline = {
  paragraph_id: string;
  paragraph_order: number;
  paragraph: string;
  truth_score: number;
  evidence_quality: string;
  hallucination_risk: string;
  timeline: StoryTimelineEvent[];
};

export type StoryTruthTimelinePayload = {
  ok: boolean;
  story_id: number;
  story_version_id?: number;
  chronology_score: number;
  temporal_confidence: number;
  events: StoryTimelineEvent[];
  ordered_events?: StoryTimelineEvent[];
  paragraph_timelines: StoryParagraphTimeline[];
  turning_points: any[];
  gaps: any[];
  narrative_gaps?: any[];
  lineage_timeline?: any[];
  generated_at?: string;
  source?: string;
};

function getToken(): string | null {
  return localStorage.getItem('token') || localStorage.getItem('hdud_token') || sessionStorage.getItem('token');
}

export function useStoryTruthTimeline(storyId?: number | string | null, enabled = true) {
  const [data, setData] = useState<StoryTruthTimelinePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (rebuild = false) => {
    if (!storyId || !enabled) return null;

    setLoading(true);
    setError(null);

    try {
      const token = getToken();
      const response = await fetch(`/api/stories/${storyId}/timeline${rebuild ? '?rebuild=true' : ''}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || 'Não foi possível carregar a linha do tempo da história.');
      }

      setData(payload);
      return payload as StoryTruthTimelinePayload;
    } catch (err: any) {
      setError(err?.message || 'Erro inesperado ao carregar a linha do tempo.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [storyId, enabled]);

  useEffect(() => {
    load(false);
  }, [load]);

  return {
    data,
    loading,
    error,
    reload: () => load(false),
    rebuild: () => load(true)
  };
}

export default useStoryTruthTimeline;
