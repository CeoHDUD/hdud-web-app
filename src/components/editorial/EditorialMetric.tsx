import type { ReactNode } from 'react';

export type EditorialMetricProps = {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  className?: string;
};

export function EditorialMetric({ label, value, detail, className = '' }: EditorialMetricProps) {
  return (
    <div className={['hdud-editorial-metric', className].filter(Boolean).join(' ')}>
      <div className="hdud-editorial-metric__label">{label}</div>
      <div className="hdud-editorial-metric__value">{value}</div>
      {detail ? <div className="hdud-editorial-meta">{detail}</div> : null}
    </div>
  );
}

export function EditorialMetrics({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={['hdud-editorial-metrics', className].filter(Boolean).join(' ')}>{children}</div>;
}
