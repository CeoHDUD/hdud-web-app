// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryTruthTimelinePanel.tsx

import React from 'react';
import type { StoryParagraphTimeline, StoryTimelineEvent } from '../../hooks/useStoryTruthTimeline';

type Props = {
  chronologyScore?: number;
  temporalConfidence?: number;
  events?: StoryTimelineEvent[];
  paragraphTimelines?: StoryParagraphTimeline[];
  turningPoints?: any[];
  gaps?: any[];
  loading?: boolean;
  error?: string | null;
  onRebuild?: () => void;
};

function formatDate(value?: string | null) {
  if (!value) return 'Sem data narrativa';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function qualityLabel(value?: string) {
  const normalized = String(value || '').toLowerCase();
  if (normalized === 'strong') return 'Forte';
  if (normalized === 'medium') return 'Média';
  if (normalized === 'weak') return 'Frágil';
  return value || 'Não classificada';
}

function riskLabel(value?: string) {
  const normalized = String(value || '').toLowerCase();
  if (normalized === 'low') return 'Baixo';
  if (normalized === 'medium') return 'Médio';
  if (normalized === 'high') return 'Alto';
  return value || 'Não classificado';
}

export function StoryTruthTimelinePanel({
  chronologyScore = 0,
  temporalConfidence = 0,
  events = [],
  paragraphTimelines = [],
  turningPoints = [],
  gaps = [],
  loading = false,
  error = null,
  onRebuild
}: Props) {
  if (loading) {
    return (
      <section className="story-truth-timeline story-truth-timeline--loading">
        <p>Carregando linha do tempo da história...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="story-truth-timeline story-truth-timeline--error">
        <p>{error}</p>
        {onRebuild ? <button type="button" onClick={onRebuild}>Reconstruir linha do tempo</button> : null}
      </section>
    );
  }

  return (
    <section className="story-truth-timeline" aria-label="Linha do Tempo da História">
      <header className="story-truth-timeline__header">
        <div>
          <span className="story-truth-timeline__eyebrow">Verdade temporal</span>
          <h3>Linha do Tempo</h3>
          <p>Como as evidências se organizam no tempo da vida do autor.</p>
        </div>
        <div className="story-truth-timeline__scores" aria-label="Scores temporais">
          <div>
            <strong>{chronologyScore}</strong>
            <span>Chronology Score</span>
          </div>
          <div>
            <strong>{Math.round(Number(temporalConfidence || 0) * 100)}%</strong>
            <span>Temporal Confidence</span>
          </div>
        </div>
      </header>

      {events.length === 0 ? (
        <div className="story-truth-timeline__empty">
          Nenhum evento temporal foi encontrado para esta versão da história.
        </div>
      ) : (
        <ol className="story-truth-timeline__events">
          {events.map((event, index) => (
            <li key={`${event.memory_id || event.title}-${index}`} className="story-truth-timeline__event">
              <div className="story-truth-timeline__marker" />
              <div className="story-truth-timeline__event-body">
                <span className="story-truth-timeline__date">{formatDate(event.memory_date)}</span>
                <h4>{event.title}</h4>
                <p>{event.phase || 'Sem fase definida'}</p>
                <div className="story-truth-timeline__meta">
                  <span>{event.roles?.join(' + ') || event.event_type || 'support'}</span>
                  <span>{Math.round(Number(event.confidence || 0))}% confiança</span>
                  {event.paragraph_orders?.length ? (
                    <span>Parágrafos {event.paragraph_orders.join(', ')}</span>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="story-truth-timeline__grid">
        <article className="story-truth-timeline__card">
          <h4>Pontos de virada</h4>
          {turningPoints.length ? (
            <ul>
              {turningPoints.map((point, index) => (
                <li key={point.turning_point_id || index}>
                  <strong>{point.title}</strong>
                  <span>{formatDate(point.memory_date)} · {point.phase || 'Sem fase'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhum ponto de virada temporal identificado.</p>
          )}
        </article>

        <article className="story-truth-timeline__card">
          <h4>Lacunas temporais</h4>
          {gaps.length ? (
            <ul>
              {gaps.map((gap, index) => (
                <li key={`${gap.from_date}-${gap.to_date}-${index}`}>
                  <strong>{gap.gap_years} anos</strong>
                  <span>{formatDate(gap.from_date)} → {formatDate(gap.to_date)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhuma lacuna temporal relevante encontrada.</p>
          )}
        </article>
      </div>

      <article className="story-truth-timeline__paragraphs">
        <h4>Parágrafos auditáveis no tempo</h4>
        {paragraphTimelines.length ? (
          paragraphTimelines.map((paragraph) => (
            <section key={paragraph.paragraph_id} className="story-truth-timeline__paragraph">
              <header>
                <strong>Parágrafo {paragraph.paragraph_order}</strong>
                <span>Truth Score {paragraph.truth_score}</span>
                <span>Evidência {qualityLabel(paragraph.evidence_quality)}</span>
                <span>Risco {riskLabel(paragraph.hallucination_risk)}</span>
              </header>
              <p>{paragraph.paragraph}</p>
              <ul>
                {paragraph.timeline.map((event, index) => (
                  <li key={`${paragraph.paragraph_id}-${event.memory_id || index}`}>
                    {formatDate(event.memory_date)} · {event.title} · {event.phase || 'Sem fase definida'}
                  </li>
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p>Nenhum parágrafo temporalizado para esta versão.</p>
        )}
      </article>
    </section>
  );
}

export default StoryTruthTimelinePanel;
