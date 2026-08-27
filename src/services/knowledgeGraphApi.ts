export async function buildKnowledgeGraph(token: string) {
  const response = await fetch('/api/knowledge-graph/build', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error('Não foi possível construir o Knowledge Graph.');
  return response.json();
}

export async function getKnowledgeGraph(token: string) {
  const response = await fetch('/api/knowledge-graph', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  return response.json();
}
