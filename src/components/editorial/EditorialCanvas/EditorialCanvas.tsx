import React from 'react';
import './EditorialCanvas.css';

export type EditorialCanvasTone = 'default' | 'manuscript' | 'quiet';

export interface EditorialCanvasProps {
  title?: React.ReactNode;
  eyebrow?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  tone?: EditorialCanvasTone;
  className?: string;
}

export function EditorialCanvas({ title, eyebrow, children, footer, tone = 'default', className = '' }: EditorialCanvasProps) {
  return (
    <article className={`hdud-editorial-canvas hdud-editorial-canvas--${tone} ${className}`.trim()}>
      {(eyebrow || title) && (
        <header className="hdud-editorial-canvas__header">
          {eyebrow && <div className="hdud-editorial-canvas__eyebrow">{eyebrow}</div>}
          {title && <h1 className="hdud-editorial-canvas__title">{title}</h1>}
        </header>
      )}
      <div className="hdud-editorial-canvas__body">{children}</div>
      {footer && <footer className="hdud-editorial-canvas__footer">{footer}</footer>}
    </article>
  );
}

export default EditorialCanvas;
