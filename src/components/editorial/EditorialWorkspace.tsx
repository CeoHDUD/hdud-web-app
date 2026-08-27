import type { ReactNode } from 'react';
import type { EditorialLayoutMode } from './types';

export type EditorialWorkspaceProps = {
  sidebar?: ReactNode;
  inspector?: ReactNode;
  children: ReactNode;
  mode?: EditorialLayoutMode;
  className?: string;
  workspaceClassName?: string;
};

function resolveMode(mode: EditorialLayoutMode | undefined, sidebar?: ReactNode, inspector?: ReactNode): EditorialLayoutMode {
  if (mode) return mode;
  if (!sidebar && !inspector) return 'single';
  if (!sidebar) return 'no-sidebar';
  if (!inspector) return 'no-inspector';
  return 'full';
}

export function EditorialWorkspace({
  sidebar,
  inspector,
  children,
  mode,
  className = '',
  workspaceClassName = '',
}: EditorialWorkspaceProps) {
  const resolvedMode = resolveMode(mode, sidebar, inspector);
  const layoutClass =
    resolvedMode === 'full' ? 'hdud-editorial-layout' : `hdud-editorial-layout hdud-editorial-layout--${resolvedMode}`;

  return (
    <div className={['hdud-editorial-shell', className].filter(Boolean).join(' ')}>
      <div className={layoutClass}>
        {sidebar ? <aside className="hdud-editorial-rail">{sidebar}</aside> : null}
        <main className={['hdud-editorial-workspace', workspaceClassName].filter(Boolean).join(' ')}>{children}</main>
        {inspector ? <aside className="hdud-editorial-inspector">{inspector}</aside> : null}
      </div>
    </div>
  );
}
