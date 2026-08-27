// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryEvidenceModal.tsx

import React from 'react';
import './StoryEvidenceModal.css';

export type StoryEvidenceSourceMemory = {
  memory_id: number | string;
  title?: string;
  phase?: string | null;
  date?: string | null;
  evidence_weight?: number;
  support_score?: number;
  origin?: string;
};

export type StoryEvidenceParagraph = {
  paragraph_id: string;
  paragraph_order: number;
  paragraph: string;
  source_memories: StoryEvidenceSourceMemory[];
  evidence_quality: string;
  truth_score: number;
  hallucination_risk: string;
  lineage?: Record<string, unknown>;
};

export type StoryEvidenceModalProps = {
  open: boolean;
  onClose: () => void;
  evidenceMap?: StoryEvidenceParagraph[];
  evidenceQuality?: string;
  storyTitle?: string;
};

function percent(value?: number) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '0%';
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}

function labelQuality(value?: string) {
  const map: Record<string, string> = {
    strong: 'Forte',
    good: 'Boa',
    moderate: 'Moderada',
    weak: 'Fraca',
    unsupported: 'Sem suporte',
    blocked: 'Bloqueada',
  };
  return map[value || ''] || value || 'Não avaliada';
}

function labelRisk(value?: string) {
  const map: Record<string, string> = {
    low: 'Baixo',
    medium: 'Médio',
    high: 'Alto',
    critical: 'Crítico',
  };
  return map[value || ''] || value || 'Não avaliado';
}

export default function StoryEvidenceModal({ open, onClose, evidenceMap = [], evidenceQuality, storyTitle }: StoryEvidenceModalProps) {
  if (!open) return null;

  return (
    <div className="story-evidence-modal__backdrop" role="dialog" aria-modal="true" aria-label="Evidências da história">
      <section className="story-evidence-modal">
        <header className="story-evidence-modal__header">
          <div>
            <p className="story-evidence-modal__eyebrow">Mapa de evidências</p>
            <h2>Evidências</h2>
            <p className="story-evidence-modal__subtitle">
              Cada parágrafo da história com suas memórias de origem, qualidade da evidência e risco de alucinação.
            </p>
            {storyTitle ? <p className="story-evidence-modal__story-title">{storyTitle}</p> : null}
          </div>
          <button className="story-evidence-modal__close" type="button" onClick={onClose} aria-label="Fechar evidências">×</button>
        </header>

        <div className="story-evidence-modal__summary">
          <span>Qualidade geral: <strong>{labelQuality(evidenceQuality)}</strong></span>
          <span>Parágrafos auditados: <strong>{evidenceMap.length}</strong></span>
        </div>

        <div className="story-evidence-modal__content">
          {evidenceMap.length === 0 ? (
            <div className="story-evidence-modal__empty">Nenhum mapa de evidências encontrado para esta versão.</div>
          ) : evidenceMap.map((item) => (
            <article className="story-evidence-card" key={item.paragraph_id}>
              <div className="story-evidence-card__topline">
                <span>Parágrafo {item.paragraph_order}</span>
                <span>Truth Score {percent(item.truth_score)}</span>
              </div>

              <p className="story-evidence-card__paragraph">{item.paragraph}</p>

              <div className="story-evidence-card__metrics">
                <span>Evidence Quality <strong>{labelQuality(item.evidence_quality)}</strong></span>
                <span>Hallucination Risk <strong>{labelRisk(item.hallucination_risk)}</strong></span>
              </div>

              <div className="story-evidence-card__memories">
                <h3>Memórias utilizadas</h3>
                {item.source_memories?.length ? (
                  <ul>
                    {item.source_memories.map((memory) => (
                      <li key={`${item.paragraph_id}-${memory.memory_id}`}>
                        <strong>{memory.title || `Memória #${memory.memory_id}`}</strong>
                        <span>Suporte {percent(memory.support_score)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="story-evidence-card__warning">Este parágrafo não possui memória de suporte.</p>
                )}
              </div>

              <details className="story-evidence-card__lineage">
                <summary>Lineage narrativa</summary>
                <pre>{JSON.stringify(item.lineage || {}, null, 2)}</pre>
              </details>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
