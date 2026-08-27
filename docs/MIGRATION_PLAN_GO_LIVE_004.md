# GO LIVE 004 — Plano de Migração HES

## Ordem de execução

### 1. Instalar foundations

Copiar:

```txt
src/styles/hdud-editorial-system.css
src/components/editorial/*
```

Importar o CSS no ponto global da aplicação, preferencialmente em:

```txt
src/main.tsx
```

ou no arquivo global de estilos já usado pela HDUD.

```ts
import './styles/hdud-editorial-system.css';
```

---

### 2. Congelar o Feed como referência

O Feed atual não deve ser redesenhado primeiro.

Ele deve ser usado como régua visual para validar:

```txt
largura
hero
cards
inspector
ritmo vertical
tipografia
respiro
```

---

### 3. Migrar páginas na ordem correta

```txt
1. Feed
2. Dashboard
3. Memórias
4. Histórias
5. Capítulos
6. Livro
```

Motivo: Feed já contém a identidade aprovada. Dashboard herda percepção de vida. Depois vêm as telas de leitura e composição.

---

### 4. Substituições obrigatórias

```txt
*Hero.tsx       → EditorialHero
*Card.tsx       → EditorialCard
*Layout.tsx     → EditorialWorkspace
*Sidebar.tsx    → EditorialInspector quando for contextual
*Timeline.tsx   → EditorialTimeline
*Modal.tsx      → EditorialModal
```

Sidebar principal do produto continua existindo como navegação global. O que morre é sidebar contextual inventada por página.

---

### 5. Critérios de aceite

Uma página só passa no HES quando:

```txt
usa EditorialWorkspace
usa EditorialHero
não cria largura própria
não cria card estrutural próprio
não cria tipografia própria
não cria inspector próprio
não cria modal próprio
não usa métricas falsas
não inventa conteúdo
mantém leitura confortável
```

---

### 6. Checklist de PR

```txt
[ ] A página usa um template oficial?
[ ] O Hero é EditorialHero?
[ ] O conteúdo principal está dentro do Workspace?
[ ] Cards estruturais são EditorialCard?
[ ] Manuscrito usa EditorialCanvas?
[ ] Painel lateral contextual usa EditorialInspector?
[ ] Estados usam loading/empty/ready/saving/generating/publishing/error?
[ ] Não existe nova escala tipográfica?
[ ] Não existe nova largura local?
[ ] Não existe nova sombra/radius fora dos tokens?
```
