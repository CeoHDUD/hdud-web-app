# HDUD Editorial Experience System v1.0

## Status

Oficial para GO LIVE 004.

## Missão

Congelar a linguagem editorial da HDUD para que Dashboard, Feed, Memórias, Histórias, Capítulos e Livro pareçam pertencer à mesma experiência.

A partir deste sistema, nenhuma tela deve inventar layout próprio. Toda tela deve ser composta pelos blocos editoriais oficiais.

---

## 1. Foundations congeladas

### Grid

Desktop oficial:

```txt
Sidebar:   320px
Workspace: 960px
Inspector: 420px
```

Variações permitidas:

```txt
full          = Sidebar + Workspace + Inspector
no-sidebar    = Workspace + Inspector
no-inspector  = Sidebar + Workspace
single        = Workspace
```

### Larguras

```txt
Workspace: 960px
Reading:   760px
Inspector: 420px
Modal:     720px
Dialog:    520px
```

### Ritmo vertical

```txt
Hero:          80px de respiro macro
Section:       48px
Card:          32px
Paragraph:     24px
Small section: 16px
```

### Tipografia

```txt
Display: 48px
Hero:    36px
Section: 28px
Story:   22px
Body:    19px
Caption: 15px
Meta:    13px
```

### Leitura

```txt
Reading width: 760px
Line-height:   1.75
Paragraph gap: 24px
Imagem:        contain, nunca crop obrigatório
```

---

## 2. Componentes oficiais

Os únicos componentes estruturais autorizados são:

```txt
EditorialWorkspace
EditorialHero
EditorialCard
EditorialSection
EditorialCanvas
EditorialInspector
EditorialTimeline
EditorialBadge
EditorialMetric
EditorialButton
EditorialComposer
EditorialEmptyState
EditorialModal
EditorialToolbar
EditorialEvidence
```

Qualquer novo componente estrutural deve ser proposto como evolução do HES, não criado isoladamente dentro de uma página.

---

## 3. Templates oficiais

### Collection Template

Usado por Feed, Dashboard, Biblioteca, Rede.

```txt
Hero
↓
Cards
↓
Cards
↓
Fim editorial
```

### Reading Template

Usado por Memória, História, Capítulo, Livro.

```txt
Hero
↓
Canvas
↓
Timeline / Evidências / Relações
```

### Discovery Template

Usado por Descoberta de Histórias, IA Editorial, Exploração narrativa.

```txt
Hero
↓
Overview
↓
Evidence
↓
Timeline
↓
Insights
```

### Workspace Template

Usado por composição, edição e revisão.

```txt
Hero
↓
Composer
↓
Cards de apoio
↓
Inspector quando necessário
```

---

## 4. Estados oficiais

Toda página deve reutilizar estes estados:

```txt
loading
empty
ready
saving
generating
publishing
error
```

Nenhuma página cria loading, empty state ou erro visual próprio.

---

## 5. Layout Freeze

É proibido criar:

```txt
DashboardHero
MemoryHero
StoryHero
BookHero
```

Usar:

```txt
EditorialHero
```

É proibido criar:

```txt
StoryCard
MemoryCard
BookCard
```

Usar:

```txt
EditorialCard
```

É proibido criar:

```txt
StoryLayout
BookLayout
MemoryLayout
```

Usar:

```txt
EditorialWorkspace
```

---

## 6. Ordem oficial de construção

```txt
Necessidade
↓
Experiência
↓
Template
↓
Componentes
↓
Design Tokens
↓
Implementação
```

Nunca o contrário.

---

## 7. Implementação entregue

Arquivos:

```txt
src/styles/hdud-editorial-system.css
src/components/editorial/index.ts
src/components/editorial/types.ts
src/components/editorial/EditorialWorkspace.tsx
src/components/editorial/EditorialHero.tsx
src/components/editorial/EditorialCard.tsx
src/components/editorial/EditorialSection.tsx
src/components/editorial/EditorialCanvas.tsx
src/components/editorial/EditorialInspector.tsx
src/components/editorial/EditorialTimeline.tsx
src/components/editorial/EditorialBadge.tsx
src/components/editorial/EditorialMetric.tsx
src/components/editorial/EditorialButton.tsx
src/components/editorial/EditorialComposer.tsx
src/components/editorial/EditorialEmptyState.tsx
src/components/editorial/EditorialModal.tsx
src/components/editorial/EditorialToolbar.tsx
src/components/editorial/EditorialEvidence.tsx
```

Exemplos de migração:

```txt
src/pages/_examples/FeedPage.hes.example.tsx
src/pages/_examples/ReadingPage.hes.example.tsx
```
