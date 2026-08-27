// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryTruthFinalizationModal.tsx

import React from 'react';
import StoryTruthFinalizationPanel from './StoryTruthFinalizationPanel';

type Props = {
  open: boolean;
  onClose: () => void;
  finalization?: any;
  loading?: boolean;
  error?: Error | null;
  onRebuild?: () => void;
  rebuilding?: boolean;
};

export default function StoryTruthFinalizationModal({
  open,
  onClose,
  finalization,
  loading = false,
  error = null,
  onRebuild,
  rebuilding = false,
}: Props) {
  if (!open) return null;

  const health = finalization?.health || null;
  const summary = finalization?.editorial_summary || null;

  return (
    <div className="story-truth-finalization-modal" role="dialog" aria-modal="true">
      <div className="story-truth-finalization-modal__backdrop" onClick={onClose} />
      <div className="story-truth-finalization-modal__content">
        <header className="story-truth-finalization-modal__header">
          <div>
            <p className="eyebrow">Story Truth Platform</p>
            <h2>Finalização de verdade</h2>
            <p>A leitura consolidada de evidência, tempo, lineage e risco narrativo.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <StoryTruthFinalizationPanel
          health={health}
          loading={loading}
          error={error}
          onRebuild={onRebuild}
          rebuilding={rebuilding}
        />

        {summary ? (
          <section className="story-truth-finalization-modal__summary">
            <h3>Síntese editorial</h3>
            <p>Status: {summary.status}</p>
            <p>Parágrafos sem evidência: {summary.missing_evidence_count}</p>
            <p>Lacunas temporais: {summary.temporal_gap_count}</p>
          </section>
        ) : null}
      </div>
    </div>
  );
}
