import { EditorialPanel, EditorialSection } from "../hes";

type Props = { represents?: string; reason?: string; transformation?: string; legacy?: string };
export default function StorySummary(props: Props) {
  const rows = [
    ["O que esta história representa", props.represents],
    ["Por que ela existe", props.reason],
    ["Qual transformação demonstra", props.transformation],
    ["Qual legado revela", props.legacy],
  ];
  return (
    <EditorialSection title="STORY SUMMARY" subtitle="A leitura essencial desta narrativa.">
      <EditorialPanel variant="soft" padding={0} radius={24}>
        <div className="story-hes-summary">
          {rows.map(([label, value]) => <div key={label}><span>{label}</span><p>{value || "Esta dimensão será revelada conforme a narrativa amadurecer."}</p></div>)}
        </div>
      </EditorialPanel>
    </EditorialSection>
  );
}
