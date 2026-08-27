import './EditorialBadge.css';
import type { EditorialTone } from '../types';

export type EditorialBadgeProps = { children: React.ReactNode; tone?: EditorialTone; className?: string; };
export default function EditorialBadge({ children, tone = 'default', className = '' }: EditorialBadgeProps) { return <span className={['hdud-editorial-badge', `hdud-editorial-badge--${tone}`, className].filter(Boolean).join(' ')}>{children}</span>; }
