import { EditorialEmptyState, EditorialPanel, EditorialSection } from "../hes";

export type StoryTimelineItem = {
  year?: number | string;
  type?: string;
  title?: string;
  description?: string;
  memory_count?: number;
};

type Props = { items: StoryTimelineItem[] };
const stages = ["Origem", "Desenvolvimento", "Transformações", "Consequências", "Continuidade"];

export default function StoryTimeline({ items }: Props) {
  return (
    <EditorialSection title="STORY TIMELINE" subtitle="A progressão editorial que sustenta esta história.">
      {!items.length ? (
        <EditorialEmptyState title="Timeline ainda não disponível" description="A progressão aparecerá quando a história possuir marcos narrativos suficientes." />
      ) : (
        <EditorialPanel variant="flat" padding={0} radius={0}>
          <div className="story-hes-timeline">
            {items.map((item, index) => (
              <article className="story-hes-timeline__item" key={`${item.year || "stage"}-${index}`}>
                <div className="story-hes-timeline__rail"><span>{index + 1}</span></div>
                <div className="story-hes-timeline__copy">
                  <div className="story-hes-timeline__meta">{stages[index] || "Evidências"} · {item.year || "Tempo narrativo"}</div>
                  <h3>{item.title || "Marco narrativo"}</h3>
                  <p>{item.description || "Memórias conectadas neste ponto da história."}</p>
                  {item.memory_count ? <small>{item.memory_count} memórias relacionadas</small> : null}
                </div>
              </article>
            ))}
          </div>
        </EditorialPanel>
      )}
    </EditorialSection>
  );
}
