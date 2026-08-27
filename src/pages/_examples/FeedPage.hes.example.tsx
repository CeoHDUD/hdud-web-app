import {
  EditorialBadge,
  EditorialButton,
  EditorialCard,
  EditorialHero,
  EditorialInspector,
  EditorialMetric,
  EditorialMetrics,
  EditorialSection,
  EditorialTimeline,
  EditorialWorkspace,
} from '../../components/editorial';
import '../../styles/hdud-editorial-system.css';

export function FeedPageHesExample() {
  const inspector = (
    <EditorialInspector eyebrow="Minha presença" title="Presença narrativa">
      <EditorialCard title="Última memória" eyebrow="Publicado há 1m">
        O nascimento de Felipe Neves
      </EditorialCard>
      <EditorialSection eyebrow="Pulso narrativo" title="Memórias em movimento">
        <EditorialTimeline
          items={[
            { id: 1, meta: '#1 · Memória', title: 'Vesti Azul', description: '3 curtidas · 2 comentários' },
            { id: 2, meta: '#2 · Memória', title: 'Infância', description: '2 curtidas · 2 comentários' },
          ]}
        />
      </EditorialSection>
    </EditorialInspector>
  );

  return (
    <EditorialWorkspace inspector={inspector}>
      <EditorialHero
        title="Feed — o presente narrativo"
        subtitle="Aqui a história humana está viva."
        actions={[{ label: 'Atualizar', variant: 'secondary' }]}
      >
        <EditorialMetrics>
          <EditorialMetric label="Publicações reais" value="6" />
          <EditorialMetric label="Ecos sociais" value="16" />
        </EditorialMetrics>
      </EditorialHero>

      <EditorialCard
        eyebrow="Felipe Neves sentiu esta memória"
        title="O nascimento de Felipe Neves"
        action={<EditorialBadge>Memória</EditorialBadge>}
        footer={<EditorialButton variant="ghost">Abrir memória</EditorialButton>}
      >
        <p>
          Felipe nasceu no dia 11/03/2009, uma quarta-feira, às 16h51. Até hoje, foi a experiência
          mais incrível que já vivi: o nascimento do meu Zezo.
        </p>
        <p>
          Desde então, tudo o que faço tem um propósito: ser exemplo, ser presença, ser pai.
        </p>
      </EditorialCard>
    </EditorialWorkspace>
  );
}
