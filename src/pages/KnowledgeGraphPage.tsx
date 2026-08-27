import React, { useEffect, useState } from 'react';
import KnowledgeGraphExplorer from '../components/knowledge-graph/KnowledgeGraphExplorer';
import { buildKnowledgeGraph, getKnowledgeGraph } from '../services/knowledgeGraphApi';
import '../styles/knowledge-graph.css';

function getToken() {
  return localStorage.getItem('token') || localStorage.getItem('hdud_token') || '';
}

export default function KnowledgeGraphPage() {
  const [payload, setPayload] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const token = getToken();

  async function load() {
    const data = await getKnowledgeGraph(token);
    setPayload(data);
  }

  async function rebuild() {
    setLoading(true);
    try {
      const data = await buildKnowledgeGraph(token);
      setPayload({ graph: data.graph, validation: data.validation });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load().catch(() => setPayload(null));
  }, []);

  return (
    <main className="kg-page">
      <section className="kg-hero">
        <span>GO LIVE 004.3</span>
        <h1>Author Knowledge Graph</h1>
        <p>A camada que transforma memórias em conhecimento autobiográfico estruturado.</p>
        <button type="button" onClick={rebuild} disabled={loading}>
          {loading ? 'Construindo...' : 'Construir grafo'}
        </button>
      </section>

      <KnowledgeGraphExplorer graph={payload?.graph || null} />
    </main>
  );
}
