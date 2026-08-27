import React from "react";

type Item = Record<string, any>;

export default function NetworkInsights({ insights, orbit, topPeople }: { insights?: Item[]; orbit?: Item[]; topPeople?: Item[] }) {
  const safeInsights = Array.isArray(insights) ? insights : [];
  const safeOrbit = Array.isArray(orbit) ? orbit : [];
  const firstPerson = Array.isArray(topPeople) && topPeople.length ? topPeople[0] : null;

  const editorialCopy = firstPerson?.name
    ? `${firstPerson.name} surge como uma presença recorrente na sua rede. A aproximação combina sinais reais de conexão, atividade narrativa e memórias públicas, sem transformar afinidade em métrica artificial.`
    : "Sua rede ainda está encontrando os primeiros ecos da sua narrativa. Conforme pessoas reais se aproximarem, a HDUD começará a identificar afinidades genuínas entre histórias, temas e momentos de vida.";

  return (
    <section style={styles.panel}>
      <div style={styles.kicker}>IA Editorial da Rede</div>
      <h3 style={styles.title}>Leitura da sua presença</h3>
      <p style={styles.copy}>{editorialCopy}</p>

      <div style={styles.stack}>
        {safeInsights.slice(0, 3).map((item, idx) => (
          <article key={item.id || idx} style={styles.insight}>
            <strong>{item.title}</strong>
            <span>{item.subtitle}</span>
          </article>
        ))}
      </div>

      {safeOrbit.length ? (
        <div style={styles.orbit}>
          {safeOrbit.slice(0, 3).map((item, idx) => <span key={item.id || idx}>{item.name}</span>)}
        </div>
      ) : null}
    </section>
  );
}

const styles: Record<string, React.CSSProperties> = {
  panel: { border: "1px solid color-mix(in srgb, var(--hdud-border) 78%, transparent)", background: "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 97%, transparent), color-mix(in srgb, var(--hdud-surface-2) 94%, transparent))", borderRadius: 24, padding: 18, boxShadow: "var(--hdud-shadow-soft)", display: "grid", gap: 11 },
  kicker: { fontSize: 10, fontWeight: 950, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--hdud-muted)" },
  title: { margin: 0, fontSize: 18, letterSpacing: "-0.05em", lineHeight: 1.08 },
  copy: { margin: 0, color: "color-mix(in srgb, var(--hdud-text) 72%, transparent)", fontSize: 13, fontWeight: 780, lineHeight: 1.62 },
  stack: { display: "grid", gap: 8 },
  insight: { display: "grid", gap: 3, borderTop: "1px solid color-mix(in srgb, var(--hdud-border) 74%, transparent)", paddingTop: 9, fontSize: 12, lineHeight: 1.42 },
  orbit: { display: "flex", gap: 6, flexWrap: "wrap" },
};
