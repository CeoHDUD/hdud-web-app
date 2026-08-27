import type { ReactNode, ButtonHTMLAttributes, HTMLAttributes } from 'react';

export type EditorialTone = 'default' | 'muted' | 'strong' | 'success' | 'warning' | 'danger';
export type EditorialSize = 'sm' | 'md' | 'lg';
export type EditorialVariant = 'default' | 'outlined' | 'ghost' | 'editorial';
export type EditorialState = 'idle' | 'loading' | 'disabled' | 'active' | 'selected';

export type EditorialBaseProps = {
  children?: ReactNode;
  className?: string;
  id?: string;
  state?: EditorialState;
};

export type DivProps = EditorialBaseProps & HTMLAttributes<HTMLDivElement>;
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;
