// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryTruthFinalizationPanel.tsx

import React from 'react';

type Health = {
  truth_health_score?: number;
  auditability_score?: number;
  evidence_coverage?: number;
  timeline_coverage?: number;
  hallucination_risk?: number;
  chronology_score?: number;
  temporal_confidence?: number;
  readiness_status?: string;
  missing_evidence_count?: number;
  temporal_gap_count?: number;
  paragraph_count?: number;
  evidenced_paragraph_count?: number;
};

type Props = {
  health?: Health | null;
  loading?: boolean;
  error?: Error | null;
  onRebuild?: () => void;
  rebuilding?: boolean;
};

function fmt(value?: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${Math.round(n)}%`;
}

function labelStatus(value?: string) {
  const v = String(value || '').trim();
  if (v === 'READY_FOR_EDITORIAL_REVIEW') return 'Pronta para revisão editorial';
  if (v === 'REVIEW_RECOMMENDED') return 'Revisão recomendada';
  if (v === 'NEEDS_ATTENTION') return 'Requer atenção';
  if (v === 'BLOCKED_BY_TRUTH_GAPS') return 'Bloqueada por lacunas de verdade';
  return 'Em avaliação';
}

export default function StoryTruthFinalizationPanel({
  health,
  loading = false,
  error = null,
  onRebuild,
  rebuilding = false,
}: Props) {
  if (loading) {
    return (
      <section className="story-truth-finalization-panel" aria-busy="true">
        <header>
          <p className="eyebrow">Verdade narrativa</p>
          <h3>Consolidando leitura de evidências</h3>
        </header>
        <p>Carregando mapa final de verdade da história.</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="story-truth-finalization-panel story-truth-finalization-panel--error">
        <header>
          <p className="eyebrow">Verdade narrativa</p>
          <h3>Não foi possível carregar</h3>
        </header>
        <p>{error.message}</p>
      </section>
    );
  }

  return (
    <section className="story-truth-finalization-panel">
      <header className="story-truth-finalization-panel__header">
        <div>
          <p className="eyebrow">Verdade narrativa</p>
          <h3>Estado final de auditabilidade</h3>
          <p>{labelStatus(health?.readiness_status)}</p>
        </div>
        {onRebuild ? (
          <button type="button" onClick={onRebuild} disabled={rebuilding}>
            {rebuilding ? 'Reconstruindo…' : 'Reconstruir'}
          </button>
        ) : null}
      </header>

      <div className="story-truth-finalization-panel__grid">
        <article>
          <span>Truth Health</span>
          <strong>{fmt(health?.truth_health_score)}</strong>
        </article>
        <article>
          <span>Auditabilidade</span>
          <strong>{fmt(health?.auditability_score)}</strong>
        </article>
        <article>
          <span>Cobertura de evidência</span>
          <strong>{fmt(health?.evidence_coverage)}</strong>
        </article>
        <article>
          <span>Cobertura temporal</span>
          <strong>{fmt(health?.timeline_coverage)}</strong>
        </article>
        <article>
          <span>Risco de alucinação</span>
          <strong>{fmt(health?.hallucination_risk)}</strong>
        </article>
        <article>
          <span>Confiança temporal</span>
          <strong>{fmt(health?.temporal_confidence)}</strong>
        </article>
      </div>

      <footer className="story-truth-finalization-panel__footer">
        <span>{health?.evidenced_paragraph_count ?? 0} de {health?.paragraph_count ?? 0} parágrafos com evidência</span>
        <span>{health?.missing_evidence_count ?? 0} lacunas de evidência</span>
        <span>{health?.temporal_gap_count ?? 0} lacunas temporais</span>
      </footer>
    </section>
  );
}
