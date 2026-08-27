import type { ReactNode } from 'react';
import { EditorialButton } from './EditorialButton';

export type EditorialModalProps = {
  open: boolean;
  title?: ReactNode;
  children: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
};

export function EditorialModal({ open, title, children, onClose, closeLabel = 'Fechar' }: EditorialModalProps) {
  if (!open) return null;

  return (
    <div className="hdud-editorial-modal" role="dialog" aria-modal="true">
      <div className="hdud-editorial-modal__panel">
        <div className="hdud-editorial-card__header">
          {title ? <h2 className="hdud-editorial-section__title">{title}</h2> : <span />}
          {onClose ? <EditorialButton variant="ghost" onClick={onClose}>{closeLabel}</EditorialButton> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
