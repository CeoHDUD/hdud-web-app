import type { ReactNode } from 'react';

export type EditorialInspectorProps = {
  title?: ReactNode;
  eyebrow?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function EditorialInspector({ eyebrow, title, children, className = '' }: EditorialInspectorProps) {
  return (
    <div className={className}>
      {eyebrow ? <div className="hdud-editorial-section__eyebrow">{eyebrow}</div> : null}
      {title ? <h2 className="hdud-editorial-section__title">{title}</h2> : null}
      <div style={{ marginTop: 'var(--hdud-space-6)' }}>{children}</div>
    </div>
  );
}
