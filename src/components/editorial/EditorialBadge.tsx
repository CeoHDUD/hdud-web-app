import type { ReactNode } from 'react';
import type { EditorialTone } from './types';

export type EditorialBadgeProps = {
  children: ReactNode;
  icon?: ReactNode;
  tone?: EditorialTone;
  className?: string;
};

export function EditorialBadge({ children, icon, tone = 'neutral', className = '' }: EditorialBadgeProps) {
  return (
    <span className={['hdud-editorial-badge', `hdud-editorial-badge--${tone}`, className].filter(Boolean).join(' ')}>
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
}
