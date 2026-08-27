import React from 'react';
import './EditorialComposer.css';

export interface EditorialComposerProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  helper?: React.ReactNode;
}

export function EditorialComposer({ title, subtitle, actions, helper, className = '', ...textareaProps }: EditorialComposerProps) {
  return (
    <section className={`hdud-editorial-composer ${className}`.trim()}>
      {(title || subtitle || actions) && (
        <header className="hdud-editorial-composer__header">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="hdud-editorial-composer__actions">{actions}</div>}
        </header>
      )}
      <textarea className="hdud-editorial-composer__textarea" {...textareaProps} />
      {helper && <div className="hdud-editorial-composer__helper">{helper}</div>}
    </section>
  );
}

export default EditorialComposer;
