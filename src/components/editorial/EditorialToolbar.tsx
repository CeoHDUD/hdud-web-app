import type { ReactNode } from 'react';

export function EditorialToolbar({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={['hdud-editorial-card__footer', className].filter(Boolean).join(' ')} style={{ justifyContent: 'flex-start' }}>
      {children}
    </div>
  );
}
