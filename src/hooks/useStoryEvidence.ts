// C:\HDUD_DATA\hdud-web-app\src\hooks\useStoryEvidence.ts

import { useCallback, useState } from 'react';
import type { StoryEvidenceParagraph } from '../components/story-editorial/StoryEvidenceModal';

type StoryEvidencePayload = {
  story_version_id?: number | string;
  story_id?: number | string;
  evidence_map?: StoryEvidenceParagraph[];
  evidence_quality?: string;
  paragraph_scores?: unknown[];
  lineage?: unknown;
};

function getToken() {
  return localStorage.getItem('token') || localStorage.getItem('hdud_token') || '';
}

export function useStoryEvidence(storyId?: number | string | null) {
  const [loading, setLoading] = useState(false);
  const [evidence, setEvidence] = useState<StoryEvidencePayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadEvidence = useCallback(async () => {
    if (!storyId) return null;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/stories/${storyId}/evidence`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok || !data?.ok) throw new Error(data?.error || 'EVIDENCE_LOAD_FAILED');
      setEvidence(data.evidence);
      return data.evidence as StoryEvidencePayload;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'EVIDENCE_LOAD_FAILED');
      return null;
    } finally {
      setLoading(false);
    }
  }, [storyId]);

  return { evidence, loading, error, loadEvidence, setEvidence };
}

export default useStoryEvidence;
