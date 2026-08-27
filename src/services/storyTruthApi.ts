export async function generateStoryWithTruth({
  storyId,
  token,
  language = 'pt-BR',
}: {
  storyId: number | string;
  token: string;
  language?: string;
}) {
  const response = await fetch(`/api/stories/${storyId}/generate-truth`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ language }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Não foi possível gerar a história com validação documental.');
  }

  return response.json();
}
