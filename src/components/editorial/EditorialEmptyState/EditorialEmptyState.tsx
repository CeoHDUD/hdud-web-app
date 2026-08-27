import './EditorialEmptyState.css';

export type EditorialEmptyStateProps = { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; className?: string; };
export default function EditorialEmptyState({ title, description, action, className = '' }: EditorialEmptyStateProps) { return <div className={['hdud-editorial-empty-state', className].filter(Boolean).join(' ')}><h3>{title}</h3>{description ? <p>{description}</p> : null}{action ? <div>{action}</div> : null}</div>; }
