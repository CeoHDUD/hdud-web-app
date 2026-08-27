import { EditorialPanel, EditorialSection } from "../hes";
type Props = { insights?: string[]; gaps?: string[] };
export default function StoryInsights({ insights = [], gaps = [] }: Props) {
  return <EditorialSection title="INSIGHTS EDITORIAIS" subtitle="O que a história já revela e o que ainda pede memória."><div className="story-hes-insights"><EditorialPanel variant="soft"><h3>Descobertas</h3>{insights.length ? <ul>{insights.map((x,i)=><li key={i}>{x}</li>)}</ul> : <p>A narrativa já conecta acontecimentos, escolhas e permanências.</p>}</EditorialPanel><EditorialPanel variant="soft"><h3>Lacunas</h3>{gaps.length ? <ul>{gaps.map((x,i)=><li key={i}>{x}</li>)}</ul> : <p>Nenhuma lacuna editorial crítica foi informada.</p>}</EditorialPanel></div></EditorialSection>;
}
