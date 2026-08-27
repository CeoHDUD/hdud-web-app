import React from 'react';
import './EditorialInspector.css';

export interface InspectorSection {
  id?: string | number;
  title: React.ReactNode;
  meta?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

export interface EditorialInspectorProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  sections: InspectorSection[];
  emptyLabel?: React.ReactNode;
  className?: string;
}

export function EditorialInspector({ title, subtitle, sections, emptyLabel = 'Nada por aqui ainda.', className = '' }: EditorialInspectorProps) {
  return (
    <section className={`hdud-editorialinspector ${className}`.trim()}>
      {(title || subtitle) && (
        <header className="hdud-editorialinspector__header">
          {title && <h2>{title}</h2>}
          {subtitle && <p>{subtitle}</p>}
        </header>
      )}
      {!sections.length ? (
        <div className="hdud-editorialinspector__empty">{emptyLabel}</div>
      ) : (
        <div className="hdud-editorialinspector__list">
          {sections.map((item, index) => (
            <article className="hdud-editorialinspector__item" key={item.id ?? index}>
              <div className="hdud-editorialinspector__marker">{index + 1}</div>
              <div className="hdud-editorialinspector__content">
                {item.meta && <div className="hdud-editorialinspector__meta">{item.meta}</div>}
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
              </div>
              {item.action && <div className="hdud-editorialinspector__action">{item.action}</div>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default EditorialInspector;
