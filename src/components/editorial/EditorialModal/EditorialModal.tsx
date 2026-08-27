import React from 'react';
import './EditorialModal.css';

export interface EditorialModalProps {
  open: boolean;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onClose?: () => void;
  className?: string;
}

export function EditorialModal({ open, title, subtitle, children, footer, onClose, className = '' }: EditorialModalProps) {
  if (!open) return null;
  return (
    <div className="hdud-editorial-modal" role="dialog" aria-modal="true">
      <button className="hdud-editorial-modal__backdrop" onClick={onClose} aria-label="Fechar modal" />
      <section className={`hdud-editorial-modal__panel ${className}`.trim()}>
        <header className="hdud-editorial-modal__header">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {onClose && <button className="hdud-editorial-modal__close" onClick={onClose} aria-label="Fechar">×</button>}
        </header>
        <div className="hdud-editorial-modal__body">{children}</div>
        {footer && <footer className="hdud-editorial-modal__footer">{footer}</footer>}
      </section>
    </div>
  );
}

export default EditorialModal;
