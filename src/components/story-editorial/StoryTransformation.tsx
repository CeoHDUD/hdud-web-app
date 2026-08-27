import { EditorialPanel, EditorialSection } from "../hes";

type Props = { before?: string | null; turningPoint?: string | null; after?: string | null };
export default function StoryTransformation({ before, turningPoint, after }: Props) {
  return (
    <EditorialSection title="TRANSFORMAÇÃO" subtitle="O movimento humano que dá sentido à história.">
      <EditorialPanel variant="soft" padding={0} radius={24}>
        <div className="story-hes-transformation">
          <div><span>Antes</span><p>{before || "O contexto inicial preservado pelas primeiras memórias."}</p></div>
          <div className="story-hes-transformation__turn"><span>Ponto de mudança</span><p>{turningPoint || "O acontecimento que altera o significado da trajetória."}</p></div>
          <div><span>Depois</span><p>{after || "A consequência que permanece e projeta continuidade."}</p></div>
        </div>
      </EditorialPanel>
    </EditorialSection>
  );
}
