import type { ReactNode } from 'react';
import type { EditorialAction } from './types';
import { EditorialButton } from './EditorialButton';

export type EditorialHeroProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: EditorialAction[];
  children?: ReactNode;
  className?: string;
};

export function EditorialHero({ eyebrow, title, subtitle, actions = [], children, className = '' }: EditorialHeroProps) {
  return (
    <header className={['hdud-editorial-hero', className].filter(Boolean).join(' ')}>
      <div>
        {eyebrow ? <div className="hdud-editorial-hero__eyebrow">{eyebrow}</div> : null}
        <h1 className="hdud-editorial-hero__title">{title}</h1>
        {subtitle ? <p className="hdud-editorial-hero__subtitle">{subtitle}</p> : null}
        {children}
      </div>
      {actions.length ? (
        <div className="hdud-editorial-hero__actions">
          {actions.map((action) => (
            <EditorialButton
              key={action.label}
              href={action.href as never}
              onClick={action.onClick}
              icon={action.icon}
              variant={action.variant}
              disabled={action.disabled}
              title={action.title}
            >
              {action.label}
            </EditorialButton>
          ))}
        </div>
      ) : null}
    </header>
  );
}
