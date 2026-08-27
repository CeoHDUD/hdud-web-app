import React from "react";
import FollowingCard from "./FollowingCard";

type Person = Record<string, any>;

export default function FollowingList({ people, onPreview }: { people: Person[]; onPreview?: (person: Person) => void }) {
  return <div style={styles.grid}>{(people || []).map((person, idx) => <FollowingCard key={person?.id || person?.author_id || idx} person={person} onPreview={onPreview} />)}</div>;
}

const styles: Record<string, React.CSSProperties> = {
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))", gap: 10 },
};
