import './EditorialWorkspace.css';
import type { DivProps } from '../types';

export type EditorialWorkspaceProps = DivProps & {
  sidebar?: React.ReactNode;
  inspector?: React.ReactNode;
  variant?: 'default' | 'reading' | 'collection' | 'discovery';
};

export default function EditorialWorkspace({ children, sidebar, inspector, className = '', variant = 'default', ...props }: EditorialWorkspaceProps) {
  return (
    <main className={['hdud-editorial-workspace', `hdud-editorial-workspace--${variant}`, className].filter(Boolean).join(' ')} {...props}>
      {sidebar ? <aside className="hdud-editorial-workspace__sidebar">{sidebar}</aside> : null}
      <section className="hdud-editorial-workspace__main">{children}</section>
      {inspector ? <aside className="hdud-editorial-workspace__inspector">{inspector}</aside> : null}
    </main>
  );
}
