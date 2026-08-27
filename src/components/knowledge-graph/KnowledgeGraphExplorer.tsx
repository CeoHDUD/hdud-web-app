import React, { useMemo, useState } from 'react';

type GraphNode = { key: string; type: string; label: string; memory_ids?: number[] };
type GraphEdge = { key: string; source_key: string; target_key: string; type: string };
type Graph = { summary?: any; nodes?: GraphNode[]; edges?: GraphEdge[] };

export default function KnowledgeGraphExplorer({ graph }: { graph?: Graph | null }) {
  const [query, setQuery] = useState('');
  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return nodes;
    return nodes.filter((n) => `${n.type} ${n.label} ${n.key}`.toLowerCase().includes(q));
  }, [nodes, query]);

  const keys = new Set(filteredNodes.map((n) => n.key));
  const filteredEdges = edges.filter((e) => keys.has(e.source_key) || keys.has(e.target_key));

  return (
    <section className="kg-explorer">
      <header className="kg-explorer__header">
        <div>
          <span>Author Knowledge Graph</span>
          <h2>Mapa autobiográfico</h2>
          <p>Pessoas, lugares, eventos, períodos e emoções extraídos das memórias reais.</p>
        </div>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar no grafo..." />
      </header>

      <section className="kg-summary">
        <article><strong>{graph?.summary?.node_count || 0}</strong><span>Nós</span></article>
        <article><strong>{graph?.summary?.edge_count || 0}</strong><span>Relações</span></article>
        <article><strong>{Object.keys(graph?.summary?.node_types || {}).length}</strong><span>Tipos</span></article>
      </section>

      <div className="kg-grid">
        <section>
          <h3>Nós</h3>
          {filteredNodes.map((node) => (
            <article key={node.key} className="kg-card">
              <strong>{node.label}</strong>
              <span>{node.type}</span>
              <small>{node.memory_ids?.length || 0} memória(s)</small>
            </article>
          ))}
        </section>

        <section>
          <h3>Relações</h3>
          {filteredEdges.map((edge) => (
            <article key={edge.key} className="kg-card">
              <strong>{edge.type}</strong>
              <span>{edge.source_key}</span>
              <small>{edge.target_key}</small>
            </article>
          ))}
        </section>
      </div>
    </section>
  );
}
