# Blueprint Skeleton — Plano de implementação

> **Objetivo:** construir uma biblioteca React que analisa a geometria de um componente já renderizado no DOM e gera uma representação de loading em estilo blueprint, composta por dots, contornos pontilhados e primitivas geométricas animadas.
>
> **Nome de trabalho:** `blueprint-skeleton`. O nome, os escopos npm e a identidade visual definitiva ainda podem mudar.
>
> **Público-alvo deste documento:** agente de desenvolvimento responsável por implementar a biblioteca. Este plano deve ser tratado como especificação de produto e engenharia para o MVP, não como uma sugestão superficial.

## Sumário

- [1. Visão geral e resultado esperado](#1-visão-geral-e-resultado-esperado)
- [2. Princípios e decisões que não devem ser quebradas](#2-princípios-e-decisões-que-não-devem-ser-quebradas)
- [3. Arquitetura resumida](#3-arquitetura-resumida)
- [4. Ordem de implementação](#4-ordem-de-implementação)
- [5. Etapas detalhadas](#5-etapas-detalhadas)
  - [Etapa 0 — Escopo, especificação e baseline](stages/00-scope-and-principles.md)
  - [Etapa 1 — Fundação do projeto e contratos](stages/01-foundation-and-package-design.md)
  - [Etapa 2 — DOM Analyzer](stages/02-dom-analyzer.md)
  - [Etapa 3 — Blueprint IR e geração geométrica](stages/03-blueprint-ir-and-dot-generation.md)
  - [Etapa 4 — SVG Renderer e linguagem visual](stages/04-svg-renderer-and-visual-language.md)
  - [Etapa 5 — Animation Engine](stages/05-animation-engine.md)
  - [Etapa 6 — Integração React e API pública](stages/06-react-integration-and-public-api.md)
  - [Etapa 7 — Responsividade, performance e acessibilidade](stages/07-observers-performance-a11y.md)
  - [Etapa 8 — Testes, exemplos, documentação e release](stages/08-testing-examples-docs-release.md)
- [6. Apêndices](#6-apêndices)
  - [Decisões arquiteturais](appendices/architecture-decisions.md)
  - [Contrato da API pública](appendices/api-contract.md)
  - [Critérios globais de aceite](appendices/acceptance-criteria.md)
- [7. Definição de pronto do MVP](#7-definição-de-pronto-do-mvp)
- [8. Instruções finais para o agente](#8-instruções-finais-para-o-agente)

---

## 1. Visão geral e resultado esperado

A biblioteca não deve ser apenas mais um conjunto de componentes skeleton com dimensões pré-definidas. Sua proposta central é **capturar a geometria de uma interface React que já foi renderizada e convertê-la em uma interpretação visual pontilhada**.

O usuário fornece o componente real, sem precisar duplicar manualmente sua estrutura:

```tsx
<BlueprintSkeleton loading={loading}>
  <ProductCard product={product} />
</BlueprintSkeleton>
```

Enquanto `loading` for `true`, a biblioteca deve:

1. manter o conteúdo original montado;
2. preservar o espaço ocupado pelo componente;
3. medir sua estrutura DOM e estilos computados;
4. converter containers, linhas de texto, imagens, controles e formas reconhecidas em uma representação intermediária;
5. gerar dots, contornos e outras primitivas;
6. renderizar essas primitivas em SVG;
7. animar a construção do blueprint;
8. opcionalmente revelar o componente real ao final ou quando `loading` mudar para `false`.

Quando `loading` for `false`, o componente original deve aparecer normalmente e o overlay de blueprint deve deixar de interceptar eventos.

### 1.1. Experiência visual pretendida

A referência é um desenho técnico/sketch de interface: fundo claro ou configurável, pontos pequenos em grid, linhas e contornos tracejados, cantos com pontos de ancoragem mais fortes, regiões internas desenhadas progressivamente e uma sensação de plotter/construção técnica.

Não usar como estilo principal:

- shimmer horizontal típico de skeletons;
- grandes blocos cinza sólidos;
- gradientes chamativos;
- animações que pareçam apenas um fade de placeholders genéricos.

A linguagem visual deve ser consistente e reconhecível em cards, formulários, perfis, dashboards e layouts compostos.

### 1.2. Escopo do MVP

O primeiro MVP deve suportar:

- containers comuns (`div`, `article`, `section`, `main`, `header`, `footer` e semelhantes);
- bordas e border-radius;
- headings e parágrafos;
- texto em múltiplas linhas;
- imagens e elementos substitutos de imagem;
- botões e inputs;
- flexbox e CSS grid na medida em que a geometria final aparece no DOM;
- SVG overlay;
- geração de dots limitada por orçamento;
- animação sequencial;
- mudança de loading sem desmontar o conteúdo;
- redimensionamento responsivo;
- configurações globais e anotações por `data-*`.

Fora do MVP, mas com pontos de extensão previstos:

- Canvas e WebGL;
- inferência visual de gráficos complexos;
- análise de pseudo-elementos;
- Shadow DOM fechado;
- portais React arbitrários fora da raiz observada;
- renderer Canvas próprio;
- integração com frameworks além de React.

---

## 2. Princípios e decisões que não devem ser quebradas

1. **Não inspecionar o Fiber interno do React.** Não acessar `__reactFiber`, `__reactProps`, propriedades privadas, reconciler ou qualquer estrutura interna não documentada.
2. **A fonte da verdade é o DOM renderizado.** O Analyzer mede o que o navegador efetivamente posicionou.
3. **Não exigir duplicação da árvore de componentes.** O caso principal deve envolver o componente real uma única vez.
4. **Não desmontar o componente ao iniciar o loading.** Hooks, estado local, efeitos e dados carregados devem continuar existindo.
5. **Separar análise, geometria, renderização e animação.** O Analyzer não deve produzir SVG diretamente.
6. **Ter uma representação intermediária independente do React e do SVG.** O Blueprint IR será o contrato entre os subsistemas.
7. **Ser determinístico.** A mesma entrada, configuração e dimensões devem gerar a mesma saída, exceto quando o usuário optar explicitamente por variação aleatória.
8. **Limitar recursos.** Não gerar um dot por pixel nem milhares de nós SVG sem um orçamento explícito.
9. **Degradar com elegância.** Elementos desconhecidos devem produzir uma forma básica ou ser ignorados; nunca quebrar a tela inteira.
10. **Preservar o layout real.** O wrapper e o overlay não devem alterar dimensões do componente de forma inesperada.
11. **Acessibilidade não é opcional.** O conteúdo oculto durante o loading não deve continuar interativo ou ser anunciado como se estivesse visível.
12. **Preferir APIs públicas do navegador.** `getBoundingClientRect`, `getComputedStyle`, `TreeWalker`, `Range`, `ResizeObserver` e `MutationObserver`.
13. **O core deve ser testável sem React.** O núcleo recebe snapshots/árvores geométricas e retorna primitivas/IR.
14. **A API pública deve ser pequena.** Expor uma experiência simples e deixar os controles avançados opcionais.

---

## 3. Arquitetura resumida

```text
Componente React real
        │
        ▼
React Adapter / Root Ref
        │
        ▼
DOM Layout Analyzer
  ├── element traversal
  ├── computed style reader
  ├── text range analyzer
  ├── geometry normalization
  └── semantic classifier
        │
        ▼
Blueprint Intermediate Representation (IR)
        │
        ▼
Blueprint Generator
  ├── container paths
  ├── text line regions
  ├── image regions
  ├── control shapes
  ├── dot grids
  └── corner anchors
        │
        ▼
SVG Renderer
        │
        ▼
Animation Engine / Timeline
        │
        ▼
Overlay SVG sobre o componente
```

### 3.1. Pacotes lógicos

Mesmo que o MVP seja publicado inicialmente como um único pacote, manter limites de módulos claros:

- `core/analyzer`: leitura de geometria/estilos do DOM;
- `core/ir`: tipos e normalização da representação intermediária;
- `core/generator`: conversão de nós em primitivas;
- `core/animation`: cálculo de delays, fases e progresso;
- `react`: wrapper, hook, refs, lifecycle e integração;
- `renderer-svg`: componentes SVG sem lógica de DOM;
- `shared`: tipos, defaults, validações e utilitários puros.

Não criar monorepo por obrigação. A separação deve existir no código; extrair pacotes npm independentes somente quando houver uma necessidade concreta.

### 3.2. Recomendação tecnológica

- TypeScript com `strict: true`;
- React como peer dependency;
- SVG nativo como primeiro renderer;
- CSS mínimo para wrapper/overlay e animações auxiliares;
- Vitest para testes unitários e de DOM;
- Playwright para testes reais de layout e screenshots;
- Storybook ou aplicação de examples para desenvolvimento visual;
- pnpm como gerenciador, salvo se o repositório já tiver convenção definida.

O agente deve primeiro inspecionar o repositório existente e respeitar as convenções já adotadas. Não substituir stack, formatter ou tooling sem justificativa.

---

## 4. Ordem de implementação

A ordem abaixo reduz risco: primeiro medir corretamente; depois gerar geometria; em seguida renderizar; só então integrar animação e API React completa.

| Ordem | Etapa | Resultado verificável |
|---:|---|---|
| 0 | Escopo e baseline | Decisões, limites e casos de referência definidos |
| 1 | Fundação | Projeto compilando, tipos e módulos iniciais |
| 2 | DOM Analyzer | Snapshot geométrico correto de um componente no browser |
| 3 | IR e Generator | Nós DOM convertidos em primitivas determinísticas |
| 4 | SVG Renderer | Blueprint estático convincente em exemplos reais |
| 5 | Animation Engine | Construção progressiva controlável |
| 6 | React API | API declarativa pronta para uso |
| 7 | Robustez | Resize, performance, acessibilidade e degradação |
| 8 | Qualidade e release | Testes, docs, exemplos, build e pacote publicável |

Cada etapa tem seu próprio documento com objetivos, tarefas, decisões, critérios de aceite e entregáveis.

---

## 5. Etapas detalhadas

### Etapa 0 — Escopo, especificação e baseline

[ Abrir documento da Etapa 0 ](stages/00-scope-and-principles.md)

Define o comportamento esperado, os cenários de referência, limites do MVP, princípios técnicos, decisões abertas e critérios visuais. O agente deve concluir esta etapa antes de começar a implementar mecanismos complexos.

### Etapa 1 — Fundação do projeto e contratos

[ Abrir documento da Etapa 1 ](stages/01-foundation-and-package-design.md)

Define estrutura de diretórios, tooling, tipos públicos/privados, configuração, nomenclatura, estratégia de build e fronteiras entre os módulos.

### Etapa 2 — DOM Analyzer

[ Abrir documento da Etapa 2 ](stages/02-dom-analyzer.md)

Implementa a leitura do DOM, estilos computados, caixas geométricas, linhas de texto com `Range.getClientRects()`, classificação semântica e normalização das coordenadas para a raiz observada.

### Etapa 3 — Blueprint IR e geração geométrica

[ Abrir documento da Etapa 3 ](stages/03-blueprint-ir-and-dot-generation.md)

Define a representação intermediária e converte os nós analisados em caminhos, linhas, regiões de dots, formas e pontos de ancoragem, aplicando orçamento e determinismo.

### Etapa 4 — SVG Renderer e linguagem visual

[ Abrir documento da Etapa 4 ](stages/04-svg-renderer-and-visual-language.md)

Renderiza as primitivas em SVG, define contornos pontilhados, cantos destacados, densidade, contraste, clipping, temas e estrutura acessível do overlay.

### Etapa 5 — Animation Engine

[ Abrir documento da Etapa 5 ](stages/05-animation-engine.md)

Implementa sequências `top-down`, `left-right`, `center-out` e `random` determinístico, delays por primitiva, construção progressiva, reveal e reduced motion.

### Etapa 6 — Integração React e API pública

[ Abrir documento da Etapa 6 ](stages/06-react-integration-and-public-api.md)

Cria `BlueprintSkeleton`, `useBlueprint`, medição inicial sem flash excessivo, preservação do conteúdo montado, overlay, estados de loading, refs e configurações.

### Etapa 7 — Responsividade, performance e acessibilidade

[ Abrir documento da Etapa 7 ](stages/07-observers-performance-a11y.md)

Trata resize, mutation, scroll/transform, orçamento de dots, batching, cleanup, foco, `inert`, atributos ARIA, SSR/hidratação e fallbacks.

### Etapa 8 — Testes, exemplos, documentação e release

[ Abrir documento da Etapa 8 ](stages/08-testing-examples-docs-release.md)

Fecha a qualidade com testes unitários, integração, Playwright, screenshots, exemplos, documentação de API, build, package exports e checklist de publicação.

---

## 6. Apêndices

- [Decisões arquiteturais e trade-offs](appendices/architecture-decisions.md)
- [Contrato proposto da API pública](appendices/api-contract.md)
- [Critérios globais de aceite](appendices/acceptance-criteria.md)

Os apêndices consolidam decisões que atravessam várias etapas. Se uma etapa precisar divergir de um apêndice, documentar a divergência e o motivo em vez de alterar o contrato silenciosamente.

---

## 7. Definição de pronto do MVP

O MVP estará pronto quando um consumidor conseguir instalar a biblioteca, envolver um componente React real e obter um blueprint que respeite a geometria renderizada sem duplicar o componente.

Fluxo mínimo obrigatório:

```tsx
<BlueprintSkeleton loading={loading}>
  <Card>
    <img src="/cover.png" alt="" />
    <h2>Meu título</h2>
    <p>Um parágrafo que ocupa mais de uma linha.</p>
    <button type="button">Abrir</button>
  </Card>
</BlueprintSkeleton>
```

A saída deve apresentar:

- contorno pontilhado do card;
- pontos de ancoragem nos cantos;
- região da imagem desenhada como retângulo/grid;
- linhas de dots respeitando as linhas reais do texto;
- botão com contorno e interior pontilhado;
- animação de construção;
- dimensões preservadas durante loading;
- conteúdo real revelado sem remontagem quando loading termina;
- comportamento correto após resize;
- ausência de erros no console e cleanup completo dos observers.

Também deve haver um modo avançado via hook/ref e opções para ignorar/forçar a classificação de elementos.

---

## 8. Instruções finais para o agente

1. Leia este documento inteiro e os documentos de cada etapa antes de escolher a implementação.
2. Inspecione o repositório e identifique stack, convenções, testes e restrições existentes.
3. Não comece pelo componente React final. Prove primeiro o Analyzer e o Generator com fixtures DOM reais.
4. Implemente uma etapa por vez, mantendo o projeto compilável e testável ao final de cada uma.
5. Não implemente features fora do MVP sem necessidade demonstrada.
6. Registre decisões que alterem API, compatibilidade ou arquitetura.
7. Use testes para validar geometria e comportamento; não confie somente em inspeção visual.
8. Sempre que uma inferência não for confiável, adote fallback explícito e configurável.
9. Não prometa suporte universal. Documente limitações conhecidas.
10. Ao concluir cada etapa, informe: arquivos criados/alterados, decisões, testes executados, resultado, limitações e próximo passo.

**Prioridade máxima:** um blueprint visualmente convincente, geometricamente fiel e tecnicamente estável para componentes comuns. É melhor suportar muito bem os elementos do MVP do que declarar compatibilidade ampla com resultados imprecisos.
