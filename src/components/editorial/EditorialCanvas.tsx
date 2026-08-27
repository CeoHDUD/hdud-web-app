import type { ReactNode } from 'react';

export type EditorialCanvasProps = {
  children: ReactNode;
  className?: string;
};

export function EditorialCanvas({ children, className = '' }: EditorialCanvasProps) {
  return <article className={['hdud-editorial-canvas', className].filter(Boolean).join(' ')}>{children}</article>;
}
