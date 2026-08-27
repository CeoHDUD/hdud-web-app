import type { ReactNode } from 'react';

export function EditorialEmptyState({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="hdud-editorial-empty">
      <strong>{title}</strong>
      {children ? <div style={{ marginTop: 'var(--hdud-space-2)' }}>{children}</div> : null}
    </div>
  );
}
