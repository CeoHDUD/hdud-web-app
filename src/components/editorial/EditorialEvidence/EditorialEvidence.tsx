import React from 'react';
import './EditorialEvidence.css';

export interface EvidenceItem {
  id?: string | number;
  title: React.ReactNode;
  meta?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

export interface EditorialEvidenceProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  items: EvidenceItem[];
  emptyLabel?: React.ReactNode;
  className?: string;
}

export function EditorialEvidence({ title, subtitle, items, emptyLabel = 'Nada por aqui ainda.', className = '' }: EditorialEvidenceProps) {
  return (
    <section className={`hdud-editorialevidence ${className}`.trim()}>
      {(title || subtitle) && (
        <header className="hdud-editorialevidence__header">
          {title && <h2>{title}</h2>}
          {subtitle && <p>{subtitle}</p>}
        </header>
      )}
      {!items.length ? (
        <div className="hdud-editorialevidence__empty">{emptyLabel}</div>
      ) : (
        <div className="hdud-editorialevidence__list">
          {items.map((item, index) => (
            <article className="hdud-editorialevidence__item" key={item.id ?? index}>
              <div className="hdud-editorialevidence__marker">{index + 1}</div>
              <div className="hdud-editorialevidence__content">
                {item.meta && <div className="hdud-editorialevidence__meta">{item.meta}</div>}
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
              </div>
              {item.action && <div className="hdud-editorialevidence__action">{item.action}</div>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default EditorialEvidence;
