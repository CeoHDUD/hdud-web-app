import type { ReactNode } from "react";
import { EditorialHero } from "../hes";

type Props = {
  title: string;
  editorialLine?: string | null;
  transformation?: string | null;
  status?: string | null;
  evidenceCount?: number;
  confidence?: number | null;
  actions?: ReactNode;
  onBack?: () => void;
};

function confidenceLabel(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? `${Math.max(0, Math.min(100, Math.round(n)))}% de confiança` : "Confiança em avaliação";
}

export default function StoryHero(props: Props) {
  return (
    <div className="story-hes-hero-wrap">
      <button type="button" className="story-hes-back" onClick={props.onBack}>← Histórias</button>
      <EditorialHero
        className="story-hes-hero"
        eyebrow={props.status || "História editorial"}
        title={props.title || "História"}
        subtitle={props.editorialLine || "Uma narrativa construída a partir das memórias do autor."}
        metrics={[
          { label: "Transformação", value: props.transformation || "Transformação em leitura" },
          { label: "Evidências", value: `${props.evidenceCount || 0} evidências` },
          { label: "Confiança", value: confidenceLabel(props.confidence) },
        ]}
        actions={props.actions}
      />
    </div>
  );
}
