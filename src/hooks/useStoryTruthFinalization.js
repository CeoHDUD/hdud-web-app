// C:\HDUD_DATA\hdud-web-app\src\hooks\useStoryTruthFinalization.js

import { useCallback, useEffect, useState } from 'react';
import {
  getStoryTruthFinalization,
  rebuildStoryTruthFinalization,
} from '../services/storyTruthFinalizationApi';

export function useStoryTruthFinalization(storyId, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled && storyId));
  const [error, setError] = useState(null);
  const [rebuilding, setRebuilding] = useState(false);

  const load = useCallback(async () => {
    if (!storyId || !enabled) return null;
    setLoading(true);
    setError(null);
    try {
      const result = await getStoryTruthFinalization(storyId);
      setData(result);
      return result;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [storyId, enabled]);

  const rebuild = useCallback(async () => {
    if (!storyId) return null;
    setRebuilding(true);
    setError(null);
    try {
      const result = await rebuildStoryTruthFinalization(storyId);
      setData(result);
      return result;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setRebuilding(false);
    }
  }, [storyId]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    data,
    health: data?.health || null,
    loading,
    error,
    rebuilding,
    reload: load,
    rebuild,
  };
}
