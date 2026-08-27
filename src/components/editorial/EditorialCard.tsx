import type { ReactNode } from 'react';

export type EditorialCardProps = {
  eyebrow?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function EditorialCard({ eyebrow, title, action, children, footer, className = '' }: EditorialCardProps) {
  const hasHeader = eyebrow || title || action;

  return (
    <article className={['hdud-editorial-card', className].filter(Boolean).join(' ')}>
      {hasHeader ? (
        <div className="hdud-editorial-card__header">
          <div>
            {eyebrow ? <div className="hdud-editorial-card__eyebrow">{eyebrow}</div> : null}
            {title ? <h2 className="hdud-editorial-card__title">{title}</h2> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className="hdud-editorial-card__content">{children}</div>
      {footer ? <footer className="hdud-editorial-card__footer">{footer}</footer> : null}
    </article>
  );
}
