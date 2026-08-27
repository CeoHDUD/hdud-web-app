import React from "react";
import FollowerCard from "./FollowerCard";

type Person = Record<string, any>;

export default function FollowersList({ people, onPreview }: { people: Person[]; onPreview?: (person: Person) => void }) {
  return <div style={styles.grid}>{(people || []).map((person, idx) => <FollowerCard key={person?.id || person?.author_id || idx} person={person} onPreview={onPreview} />)}</div>;
}

const styles: Record<string, React.CSSProperties> = {
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))", gap: 10 },
};
