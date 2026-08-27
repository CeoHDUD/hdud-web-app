import './EditorialMetric.css';

export type EditorialMetricProps = { label: React.ReactNode; value: React.ReactNode; helper?: React.ReactNode; className?: string; };
export default function EditorialMetric({ label, value, helper, className = '' }: EditorialMetricProps) { return <div className={['hdud-editorial-metric', className].filter(Boolean).join(' ')}><div className="hdud-editorial-metric__value">{value}</div><div className="hdud-editorial-metric__label">{label}</div>{helper ? <div className="hdud-editorial-metric__helper">{helper}</div> : null}</div>; }
