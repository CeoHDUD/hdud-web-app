import type { ReactNode } from "react";
import { EditorialPanel } from "../hes";

export type StoryEvidence = {
  memory_id: number;
  title?: string;
  content?: string;
  excerpt?: string | null;
  memory_date?: string | null;
  year?: number | string | null;
  truth_score?: number | null;
  decision?: string | null;
  importance?: number | string | null;
  contribution?: string | null;
  affinity?: number | null;
  narrative_role?: string | null;
};

type Props = { evidence: StoryEvidence; index?: number; action?: ReactNode };

function dateLabel(value?: string | null, year?: number | string | null) {
  if (value) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(date);
  }
  return year ? String(year) : "Data não informada";
}

function score(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? `${Math.max(0, Math.min(100, Math.round(n)))}%` : "—";
}

export default function StoryEvidenceCard({ evidence, index = 0, action }: Props) {
  const contribution = evidence.contribution || evidence.excerpt || evidence.content || "Esta memória sustenta um ponto relevante da narrativa.";
  return (
    <EditorialPanel className="story-hes-evidence" variant="soft" padding={0} radius={22}>
      <article className="story-hes-evidence__body">
        <div className="story-hes-evidence__number">{String(index + 1).padStart(2, "0")}</div>
        <div className="story-hes-evidence__content">
          <div className="story-hes-evidence__topline">
            <span>{dateLabel(evidence.memory_date, evidence.year)}</span>
            <span>{evidence.narrative_role || evidence.decision || "Evidência narrativa"}</span>
          </div>
          <h3>{evidence.title || `Memória ${evidence.memory_id}`}</h3>
          <p>{contribution}</p>
          <div className="story-hes-evidence__metrics">
            <span><b>Importância</b>{evidence.importance ?? "Editorial"}</span>
            <span><b>Contribuição</b>{evidence.contribution ? "Explícita" : "Contextual"}</span>
            <span><b>Afinidade</b>{score(evidence.affinity ?? evidence.truth_score)}</span>
          </div>
        </div>
        {action ? <div className="story-hes-evidence__action">{action}</div> : null}
      </article>
    </EditorialPanel>
  );
}
