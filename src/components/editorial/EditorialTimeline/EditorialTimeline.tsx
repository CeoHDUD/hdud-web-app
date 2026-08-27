import React from 'react';
import './EditorialTimeline.css';

export interface TimelineItem {
  id?: string | number;
  title: React.ReactNode;
  meta?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

export interface EditorialTimelineProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  items: TimelineItem[];
  emptyLabel?: React.ReactNode;
  className?: string;
}

export function EditorialTimeline({ title, subtitle, items, emptyLabel = 'Nada por aqui ainda.', className = '' }: EditorialTimelineProps) {
  return (
    <section className={`hdud-editorialtimeline ${className}`.trim()}>
      {(title || subtitle) && (
        <header className="hdud-editorialtimeline__header">
          {title && <h2>{title}</h2>}
          {subtitle && <p>{subtitle}</p>}
        </header>
      )}
      {!items.length ? (
        <div className="hdud-editorialtimeline__empty">{emptyLabel}</div>
      ) : (
        <div className="hdud-editorialtimeline__list">
          {items.map((item, index) => (
            <article className="hdud-editorialtimeline__item" key={item.id ?? index}>
              <div className="hdud-editorialtimeline__marker">{index + 1}</div>
              <div className="hdud-editorialtimeline__content">
                {item.meta && <div className="hdud-editorialtimeline__meta">{item.meta}</div>}
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
              </div>
              {item.action && <div className="hdud-editorialtimeline__action">{item.action}</div>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default EditorialTimeline;
