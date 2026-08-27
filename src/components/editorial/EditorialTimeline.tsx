import type { EditorialTimelineItem } from './types';

export type EditorialTimelineProps = {
  items: EditorialTimelineItem[];
  emptyLabel?: string;
  className?: string;
};

export function EditorialTimeline({ items, emptyLabel = 'Nenhum evento narrativo ainda.', className = '' }: EditorialTimelineProps) {
  if (!items.length) {
    return <div className="hdud-editorial-empty">{emptyLabel}</div>;
  }

  return (
    <div className={['hdud-editorial-timeline', className].filter(Boolean).join(' ')}>
      {items.map((item) => (
        <div className="hdud-editorial-timeline__item" key={item.id}>
          <span className="hdud-editorial-timeline__dot" aria-hidden="true" />
          <div>
            {item.meta ? <div className="hdud-editorial-meta">{item.meta}</div> : null}
            <strong>{item.title}</strong>
            {item.description ? <div>{item.description}</div> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
