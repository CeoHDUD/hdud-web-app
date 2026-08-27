import './EditorialHero.css';
import type { DivProps } from '../types';

export type EditorialHeroProps = DivProps & {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  align?: 'left' | 'center';
};

export default function EditorialHero({ eyebrow, title, subtitle, actions, align = 'left', className = '', ...props }: EditorialHeroProps) {
  return <header className={['hdud-editorial-hero', `hdud-editorial-hero--${align}`, className].filter(Boolean).join(' ')} {...props}>
    {eyebrow ? <div className="hdud-editorial-hero__eyebrow">{eyebrow}</div> : null}
    <h1 className="hdud-editorial-hero__title">{title}</h1>
    {subtitle ? <p className="hdud-editorial-hero__subtitle">{subtitle}</p> : null}
    {actions ? <div className="hdud-editorial-hero__actions">{actions}</div> : null}
  </header>;
}
