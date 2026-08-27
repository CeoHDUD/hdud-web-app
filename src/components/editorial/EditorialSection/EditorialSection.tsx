import './EditorialSection.css';
import type { DivProps } from '../types';

export type EditorialSectionProps = DivProps & { title?: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; spacious?: boolean; };
export default function EditorialSection({ title, subtitle, actions, spacious = false, children, className = '', ...props }: EditorialSectionProps) {
  return <section className={['hdud-editorial-section', spacious ? 'hdud-editorial-section--spacious' : '', className].filter(Boolean).join(' ')} {...props}>
    {(title || subtitle || actions) ? <div className="hdud-editorial-section__header"><div>{title ? <h2>{title}</h2> : null}{subtitle ? <p>{subtitle}</p> : null}</div>{actions ? <div>{actions}</div> : null}</div> : null}
    <div className="hdud-editorial-section__body">{children}</div>
  </section>;
}
