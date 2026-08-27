import type { ReactNode } from 'react';
import { EditorialCard } from './EditorialCard';

export type EditorialEvidenceProps = {
  title: ReactNode;
  source?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
};

export function EditorialEvidence({ title, source, children, action }: EditorialEvidenceProps) {
  return (
    <EditorialCard eyebrow={source ?? 'Evidência'} title={title} action={action}>
      {children}
    </EditorialCard>
  );
}
