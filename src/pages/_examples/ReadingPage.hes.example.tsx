import {
  EditorialCanvas,
  EditorialHero,
  EditorialSection,
  EditorialTimeline,
  EditorialWorkspace,
} from '../../components/editorial';
import '../../styles/hdud-editorial-system.css';

export function ReadingPageHesExample() {
  return (
    <EditorialWorkspace>
      <EditorialHero title="História — O nascimento de Felipe" subtitle="Uma história viva composta por memórias reais." />

      <EditorialCanvas>
        <p>
          Felipe nasceu no dia 11/03/2009. A chegada dele transformou completamente a minha vida.
        </p>
        <p>
          A partir daquele dia, a palavra presença passou a ter outro significado.
        </p>
        <blockquote>
          A memória não precisa gritar. Ela precisa permanecer.
        </blockquote>
      </EditorialCanvas>

      <EditorialSection eyebrow="Linha editorial" title="Como esta história nasceu">
        <EditorialTimeline
          items={[
            { id: 'm1', title: 'Memória original identificada', meta: 'Evidência' },
            { id: 'm2', title: 'Narrativa organizada pela IA Editorial', meta: 'Processamento' },
          ]}
        />
      </EditorialSection>
    </EditorialWorkspace>
  );
}
