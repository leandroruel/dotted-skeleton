# Etapa 1 — Fundação do projeto e contratos

[← Voltar ao plano principal](../plan.md)

## Objetivo

Preparar uma base TypeScript clara, compilável e testável, definindo fronteiras entre DOM Analyzer, Blueprint IR, Generator, SVG Renderer, Animation Engine e integração React.

## 1.1. Inspecionar o repositório

Antes de modificar arquivos:

1. identificar se já existe um projeto e se é monorepo;
2. verificar package manager, scripts, convenções de nomes e estrutura;
3. identificar versões de React e TypeScript;
4. verificar ESLint/Biome/Prettier e configuração de testes;
5. verificar se há biblioteca de componentes, tokens ou CSS que devam ser respeitados;
6. não substituir ferramentas existentes apenas por preferência pessoal.

Se o repositório estiver vazio, adotar TypeScript strict, pnpm, Vitest e uma configuração de build de biblioteca simples.

## 1.2. Estrutura de diretórios sugerida

```text
src/
  core/
    analyzer/
      analyze-root.ts
      traverse-elements.ts
      read-computed-style.ts
      analyze-text.ts
      classify-element.ts
      geometry.ts
    ir/
      blueprint-node.ts
      blueprint-document.ts
      normalize-blueprint.ts
    generator/
      generate-blueprint.ts
      generate-container.ts
      generate-text.ts
      generate-image.ts
      generate-control.ts
      dot-grid.ts
      path-utils.ts
      budget.ts
    animation/
      create-timeline.ts
      sequence.ts
      progress.ts
  react/
    BlueprintSkeleton.tsx
    useBlueprint.ts
    useBlueprintController.ts
    RootHost.tsx
    Overlay.tsx
    context.ts
  renderer-svg/
    BlueprintSvg.tsx
    DotLayer.tsx
    PathLayer.tsx
    Primitive.tsx
  shared/
    defaults.ts
    validators.ts
    ids.ts
    types.ts
  styles/
    blueprint.css
  index.ts

tests/
  unit/
  browser/
examples/
  basic-card/
  responsive-card/
  form/
  dashboard/
```

A estrutura é sugestiva. Se o projeto for um monorepo, pode separar `packages/core` e `packages/react`. Não criar pacotes npm separados antecipadamente sem necessidade.

## 1.3. Dependências

### Dependências runtime

- `react` e `react-dom` como peer dependencies, não bundlar React dentro da library.
- Evitar dependências runtime para geometria simples, se as APIs nativas forem suficientes.
- Não adicionar biblioteca de animação pesada no MVP. A timeline pode ser calculada pelo próprio projeto e o SVG pode usar CSS/atributos de animação.

### Dependências de desenvolvimento

- TypeScript;
- Vitest;
- ambiente DOM de teste (happy-dom ou jsdom, conforme compatibilidade);
- Playwright para browser real;
- ferramenta de build de library compatível com o repositório;
- linter/formatter já adotado.

O Analyzer depende de APIs de browser reais para medições confiáveis. Testes JSDOM não devem ser tratados como prova de layout, pois `getBoundingClientRect()` pode não representar CSS layout real.

## 1.4. Separação de responsabilidades

### Analyzer

Entrada: `HTMLElement` root + opções de análise.

Saída: snapshot normalizado de elementos e geometrias. Não importa React nem SVG.

### IR

Representa o que será desenhado, em coordenadas relativas ao root. Não contém referências a elementos DOM após a normalização, salvo um identificador opcional para depuração.

### Generator

Entrada: snapshot/IR + opções visuais.

Saída: primitivas geométricas de desenho. Funções puras sempre que possível.

### Renderer

Entrada: primitivas + dimensões + estilos.

Saída: elementos SVG. Não mede DOM e não decide classificação semântica.

### Animation Engine

Entrada: primitivas + configuração + duração.

Saída: timeline/metadata de animação. Não deve controlar lifecycle React.

### React Adapter

Liga refs, estados, observers e atualização da representação. Não deve conter algoritmos geométricos complexos.

## 1.5. Tipos fundamentais

Criar tipos de geometria independentes do DOM:

```ts
export type Point = { x: number; y: number };

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type CornerRadii = {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
};

export type Geometry = {
  rect: Rect;
  radii?: CornerRadii;
  clip?: string;
};
```

Não usar `DOMRect` como tipo público do core. Converter APIs do browser para objetos simples, serializáveis e fáceis de testar.

## 1.6. Configuração e defaults

Centralizar defaults em um único módulo. Evitar espalhar números mágicos:

```ts
export const DEFAULTS = {
  dotSpacing: 7,
  dotRadius: 1.15,
  cornerRadius: 2.2,
  maxDots: 8_000,
  maxPrimitives: 1_500,
  borderSpacing: 5,
  borderRadius: 1.15,
  animation: {
    enabled: true,
    durationMs: 900,
    sequence: "top-down",
    staggerMs: 8,
    reveal: { enabled: false, durationMs: 260 },
  },
} as const;
```

Os números são valores iniciais de engenharia, não escolhas finais de design. Calibrar nos exemplos visuais. Expor apenas opções que realmente alterem o resultado.

Validar números: spacing e radius devem ser positivos; dimensões não devem ser NaN/Infinity; durations não negativas; maxDots/maxPrimitives positivos.

## 1.7. Convenções

- Preferir funções puras no core.
- Não usar estado global mutável para armazenar snapshots.
- Não guardar elementos DOM em IR serializável.
- Não usar `any`; quando API externa for desconhecida, usar `unknown` e validar.
- Dar nomes explícitos a unidades: `durationMs`, `spacingPx`, `radiusPx`.
- Coordenadas do IR sempre relativas ao root, em CSS pixels.
- IDs de primitivas determinísticos a partir da ordem e do caminho de origem, sem depender de `Math.random()`.
- Adicionar comentários somente quando explicarem decisões ou limitações, não comentários óbvios.

## 1.8. Build e exports

O pacote deve suportar pelo menos:

- ESM;
- tipos `.d.ts`;
- tree-shaking;
- `sideEffects` correto (não marcar CSS importado como side-effect-free sem avaliar);
- React como external/peer dependency;
- export público centralizado em `src/index.ts`.

Não exportar internals experimentais por acidente. Criar subpath exports apenas quando houver API estável.

## 1.9. Testes iniciais

- testes de validação de options;
- testes de normalização de Rect e CornerRadii;
- testes de geração de IDs estáveis;
- teste de import/build para garantir que React não foi embutido;
- teste para impedir dependência circular entre core e React.

## 1.10. Entregáveis

- base TypeScript configurada;
- módulos com fronteiras claras;
- tipos de geometria e configuração;
- defaults centralizados;
- build e testes executando;
- decisão registrada sobre pacote único versus monorepo.

## 1.11. Critérios de aceite

- [ ] Build de produção funciona.
- [ ] Typecheck funciona em strict mode.
- [ ] Testes unitários executam.
- [ ] React é peer dependency.
- [ ] Core não importa React ou SVG.
- [ ] Renderer não importa DOM Analyzer.
- [ ] Números configuráveis estão centralizados e validados.
- [ ] Exports públicos e internos estão separados.
