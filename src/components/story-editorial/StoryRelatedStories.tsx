import { EditorialEmptyState, EditorialPanel, EditorialSection } from "../hes";

type Related = { id?: number | string; title?: string; summary?: string; status?: string };
type Props = { principalTitle: string; related?: Related[]; possibilities?: Related[] };
function Group({ title, items }: { title: string; items: Related[] }) {
  return <div className="story-hes-related__group"><h3>{title}</h3>{items.length ? items.map((item, index) => <EditorialPanel key={item.id || index} variant="soft" padding={16} radius={18}><strong>{item.title || "Possibilidade narrativa"}</strong><p>{item.summary || "Uma conexão editorial identificada a partir das mesmas memórias."}</p><small>{item.status || "Em descoberta"}</small></EditorialPanel>) : <EditorialEmptyState title="Nenhuma descoberta nesta camada" description="Novas relações aparecerão quando houver evidência narrativa suficiente." />}</div>;
}
export default function StoryRelatedStories({ principalTitle, related = [], possibilities = [] }: Props) {
  return <EditorialSection title="DESCOBERTAS" subtitle="Da história principal às novas possibilidades."><div className="story-hes-related"><div className="story-hes-related__principal"><span>História principal</span><strong>{principalTitle}</strong></div><div className="story-hes-related__arrow">↓</div><Group title="Histórias relacionadas" items={related}/><div className="story-hes-related__arrow">↓</div><Group title="Outras possibilidades" items={possibilities}/></div></EditorialSection>;
}
