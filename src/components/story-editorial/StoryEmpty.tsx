import { EditorialEmptyState } from "../hes";
type Props = { onBack?: () => void };
export default function StoryEmpty({ onBack }: Props) { return <EditorialEmptyState title="Esta história ainda não foi materializada" description="Quando o Story Runtime reunir evidências suficientes, a experiência editorial aparecerá aqui." actionLabel="Voltar para Histórias" onAction={onBack} />; }
