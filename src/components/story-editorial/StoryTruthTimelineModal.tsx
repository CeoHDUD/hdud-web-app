// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryTruthTimelineModal.tsx

import React from 'react';
import { useStoryTruthTimeline } from '../../hooks/useStoryTruthTimeline';
import StoryTruthTimelinePanel from './StoryTruthTimelinePanel';

type Props = {
  storyId?: number | string | null;
  open: boolean;
  onClose: () => void;
};

export function StoryTruthTimelineModal({ storyId, open, onClose }: Props) {
  const { data, loading, error, rebuild } = useStoryTruthTimeline(storyId, open);

  if (!open) return null;

  return (
    <div className="story-truth-timeline-modal" role="dialog" aria-modal="true" aria-label="Linha do Tempo">
      <div className="story-truth-timeline-modal__backdrop" onClick={onClose} />
      <div className="story-truth-timeline-modal__panel">
        <header className="story-truth-timeline-modal__header">
          <div>
            <span>Linhagem temporal</span>
            <h2>Linha do Tempo</h2>
          </div>
          <div className="story-truth-timeline-modal__actions">
            <button type="button" onClick={rebuild}>Reconstruir</button>
            <button type="button" onClick={onClose} aria-label="Fechar">Fechar</button>
          </div>
        </header>

        <StoryTruthTimelinePanel
          chronologyScore={data?.chronology_score || 0}
          temporalConfidence={data?.temporal_confidence || 0}
          events={data?.events || []}
          paragraphTimelines={data?.paragraph_timelines || []}
          turningPoints={data?.turning_points || []}
          gaps={data?.gaps || data?.narrative_gaps || []}
          loading={loading}
          error={error}
          onRebuild={rebuild}
        />
      </div>
    </div>
  );
}

export default StoryTruthTimelineModal;
