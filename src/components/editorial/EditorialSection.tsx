import type { ReactNode } from 'react';

export type EditorialSectionProps = {
  eyebrow?: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function EditorialSection({ eyebrow, title, subtitle, action, children, className = '' }: EditorialSectionProps) {
  const hasHeader = eyebrow || title || subtitle || action;

  return (
    <section className={['hdud-editorial-section', className].filter(Boolean).join(' ')}>
      {hasHeader ? (
        <header className="hdud-editorial-card__header">
          <div>
            {eyebrow ? <div className="hdud-editorial-section__eyebrow">{eyebrow}</div> : null}
            {title ? <h2 className="hdud-editorial-section__title">{title}</h2> : null}
            {subtitle ? <p className="hdud-editorial-section__subtitle">{subtitle}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}
