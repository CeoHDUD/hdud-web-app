import './EditorialButton.css';
import type { ButtonProps, EditorialSize, EditorialVariant } from '../types';

export type EditorialButtonProps = ButtonProps & { variant?: EditorialVariant; size?: EditorialSize; loading?: boolean; };
export default function EditorialButton({ variant = 'default', size = 'md', loading = false, disabled, children, className = '', ...props }: EditorialButtonProps) {
  return <button className={['hdud-editorial-button', `hdud-editorial-button--${variant}`, `hdud-editorial-button--${size}`, className].filter(Boolean).join(' ')} disabled={disabled || loading} {...props}>{loading ? 'Processando…' : children}</button>;
}
