import './EditorialCard.css';
import type { DivProps, EditorialVariant } from '../types';

export type EditorialCardProps = DivProps & { title?: React.ReactNode; subtitle?: React.ReactNode; media?: React.ReactNode; footer?: React.ReactNode; actions?: React.ReactNode; variant?: EditorialVariant; interactive?: boolean; };
export default function EditorialCard({ title, subtitle, media, footer, actions, variant = 'default', interactive = false, children, className = '', ...props }: EditorialCardProps) {
  return <article className={['hdud-editorial-card', `hdud-editorial-card--${variant}`, interactive ? 'hdud-editorial-card--interactive' : '', className].filter(Boolean).join(' ')} {...props}>
    {media ? <div className="hdud-editorial-card__media">{media}</div> : null}
    {(title || subtitle || actions) ? <header className="hdud-editorial-card__header"><div>{title ? <h3>{title}</h3> : null}{subtitle ? <p>{subtitle}</p> : null}</div>{actions ? <div>{actions}</div> : null}</header> : null}
    {children ? <div className="hdud-editorial-card__content">{children}</div> : null}
    {footer ? <footer className="hdud-editorial-card__footer">{footer}</footer> : null}
  </article>;
}
