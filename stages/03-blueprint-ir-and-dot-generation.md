# Etapa 3 — Blueprint IR e geração geométrica

[← Voltar ao plano principal](../plan.md)

## Objetivo

Criar uma representação intermediária independente de DOM e React, e um Generator que transforme o snapshot em primitivas geométricas determinísticas.

Esta etapa é onde a estrutura observada passa a virar o desenho blueprint, mas ainda sem depender da implementação visual SVG.

## 3.1. Por que uma IR

Não acoplar `getBoundingClientRect()` ao JSX SVG. Uma IR explícita permite:

- testar geração sem browser;
- trocar SVG por Canvas no futuro;
- serializar snapshots para debugging;
- fazer comparação visual por fixture;
- testar limites de dots;
- aplicar animação sem reanalisar o DOM.

## 3.2. Tipos de IR

Sugestão inicial:

```ts
export type BlueprintKind =
  | "container"
  | "text"
  | "image"
  | "button"
  | "input"
  | "avatar"
  | "generic";

export type BlueprintNode = {
  id: string;
  sourceId?: string;
  kind: BlueprintKind;
  geometry: Geometry;
  children?: BlueprintNode[];
  textLines?: TextLine[];
  style: BlueprintStyle;
  metadata?: {
    depth: number;
    order: number;
    interactive?: boolean;
  };
};

export type BlueprintDocument = {
  width: number;
  height: number;
  nodes: BlueprintNode[];
  version: 1;
};
```

Não carregar o `HTMLElement` na IR. `sourceId` pode ser uma referência textual de diagnóstico, mas não deve exigir DOM no Generator.

## 3.3. Primitivas de desenho

A saída do Generator deve ser uma lista ordenada de primitivas:

```ts
export type BlueprintPrimitive =
  | DotPrimitive
  | DottedPathPrimitive
  | DottedLinePrimitive
  | DotRegionPrimitive
  | ShapeOutlinePrimitive;

export type DotPrimitive = {
  id: string;
  type: "dot";
  x: number;
  y: number;
  radius: number;
  role: "grid" | "anchor" | "detail";
  phase: "outline" | "structure" | "content";
  order: number;
};

export type DottedPathPrimitive = {
  id: string;
  type: "dotted-path";
  path: string;
  spacing: number;
  radius: number;
  phase: "outline" | "structure" | "content";
  order: number;
};

export type DottedLinePrimitive = {
  id: string;
  type: "dotted-line";
  x: number;
  y: number;
  width: number;
  spacing: number;
  radius: number;
  phase: "content";
  order: number;
};

export type DotRegionPrimitive = {
  id: string;
  type: "dot-region";
  bounds: Rect;
  clipPath?: string;
  spacing: number;
  radius: number;
  phase: "structure" | "content";
  order: number;
};

export type ShapeOutlinePrimitive = {
  id: string;
  type: "shape-outline";
  path: string;
  phase: "outline" | "structure";
  order: number;
};
```

O agente pode refinar os tipos, mas deve preservar a separação entre node semântico e primitiva geométrica.

## 3.4. Estratégia de contêineres

Gerar um contorno somente quando houver razão visual:

- borda existente;
- background perceptível;
- radius maior que zero combinado com forma de painel;
- role/annotation explícita;
- opção global para desenhar todos os containers.

Containers transparentes usados somente para layout não devem virar caixas aninhadas por padrão.

Para contorno arredondado:

1. calcular path equivalente a rounded rectangle;
2. respeitar os quatro radii quando possível;
3. limitar os radii à metade da menor dimensão;
4. emitir `dotted-path` ou `shape-outline` pontilhado;
5. emitir dots de ancoragem nos cantos, sem duplicar os dots da linha.

A biblioteca deve decidir se pontos de canto substituem pontos próximos ou são sobrepostos. Preferir substituir para evitar excesso de densidade.

## 3.5. Estratégia de texto

Cada `TextLine` vira uma sequência horizontal de dots. A quantidade aproximada é derivada de `width / spacing`, e os pontos são posicionados uniformemente ao longo da linha.

Regras:

- respeitar x/y/width/height medidos;
- centralizar verticalmente a linha no rect ou usar baseline quando disponível;
- encurtar naturalmente a última linha porque sua largura já vem do Range;
- permitir leve variação de raio/opacidade para aparência técnica, mas sem random não determinístico;
- não preencher a área inteira do parágrafo;
- opcionalmente usar `textLineInset` para evitar pontos colados às extremidades.

Texto muito curto pode produzir poucos pontos. Não inventar comprimento mínimo que extrapole a largura real.

## 3.6. Estratégia de imagem

Imagem é uma área visualmente distinta:

- produzir contorno com radius observado;
- produzir grid interno de dots, recortado pela caixa;
- opção futura de diagonal/placeholder icon, mas o padrão deve ser pontilhado;
- respeitar aspect ratio e `object-fit` somente no que afeta a caixa, não tentar inferir conteúdo da imagem.

No MVP, o grid pode ser regular. Não gerar uma imagem falsa nem usar cores/miniaturas da imagem original.

## 3.7. Estratégia de botão e input

Botão:

- contorno tracejado com radius;
- dots internos em grid mais esparso ou região simples;
- opcionalmente uma pequena linha interna representando label, baseada no texto real do botão;
- garantir que o texto do botão não seja desenhado duas vezes.

Input:

- contorno arredondado;
- uma linha de dots representando placeholder/valor, apenas se existir texto visível;
- não revelar valores sensíveis no skeleton. A IR não deve conter texto literal, apenas geometria.

Select/textarea:

- representar a caixa externa;
- para textarea, opcionalmente múltiplas linhas de dots;
- não desenhar o texto real.

## 3.8. Grid interno e recorte

Criar função pura para gerar posições de dots em uma região retangular:

```ts
export function generateDotGrid(
  bounds: Rect,
  options: DotGridOptions,
): DotPosition[];
```

Parâmetros:

```ts
export type DotGridOptions = {
  spacing: number;
  radius: number;
  offsetX?: number;
  offsetY?: number;
  inset?: number;
  maxDots?: number;
  align?: "root" | "region";
};
```

- `region`: o grid começa na origem da região.
- `root`: pontos seguem uma grade comum alinhada ao root, dando continuidade visual entre regiões.

A escolha padrão deve ser validada visualmente. Para um desenho técnico coeso, grid alinhado ao root tende a ser interessante, mas pode criar clipping e densidade irregular em componentes pequenos.

Quando a região tiver radius, recortar pelo path (no SVG) em vez de tentar verificar cada ponto com geometria complexa. Se o Generator precisar remover dots fora de um rounded rectangle, usar predicate geométrico simples.

## 3.9. Distribuição e determinismo

A estética pode usar variação pequena:

- raio alternado de forma determinística;
- opacidade de pontos por padrão periódico;
- micro jitter opcional, limitado a fração do spacing.

Não usar `Math.random()` sem seed. Para o MVP, preferir nenhuma aleatoriedade ou um hash estável baseado em `id` e índice. O resultado não deve mudar a cada re-render.

## 3.10. Orçamento de primitivas

Gerar o desenho respeitando `maxDots` e `maxPrimitives`.

Estratégia:

1. estimar custo por node/região antes de expandir todos os pontos;
2. priorizar contornos e linhas de texto em relação ao grid decorativo;
3. reduzir spacing quando houver orçamento? Não: aumentar spacing para reduzir densidade;
4. manter limite total global;
5. registrar se houve simplificação no metadata/debug;
6. evitar gerar arrays gigantes em uma única renderização React.

Prioridade sugerida:

1. contorno de root e painéis;
2. contornos de controles;
3. linhas de texto;
4. imagem/regions;
5. grid decorativo de fundo.

O fundo global de dots deve ser opcional, já que pode dominar o custo e reduzir legibilidade.

## 3.11. Ordenação e fases

Cada primitiva deve ter `phase` e `order` estáveis:

- `outline`: contorno exterior, pontos de ancoragem;
- `structure`: containers e caixas de imagem/controles;
- `content`: linhas de texto e detalhes internos.

O Animation Engine utilizará isso para sequência. A ordenação não deve depender da ordem de objetos criada acidentalmente em runtime.

## 3.12. Normalização de coordenadas

- origem `(0,0)` no canto superior esquerdo do root;
- unidades CSS pixels;
- `width`/`height` no document;
- não arredondar cedo demais; manter precisão decimal razoável;
- limitar precisão no renderer para evitar SVG excessivamente grande;
- suportar fractional pixels.

## 3.13. Testes

Unitários obrigatórios:

- grid para retângulo pequeno e grande;
- alinhamento `root` e `region`;
- contorno arredondado;
- contorno com radii diferentes;
- linha de texto curta e longa;
- última linha de parágrafo mais curta;
- imagem com clip;
- botão não duplica text lines;
- maxDots reduz densidade sem exceder orçamento;
- geração determinística para mesma entrada;
- IDs únicos e estáveis.

Criar snapshots JSON de IR e primitivas para fixtures de referência. Testes de snapshot devem ser legíveis e não depender de timestamps.

## 3.14. Entregáveis

- tipos IR;
- conversão de snapshot em document;
- generator por categoria;
- funções de grid/path;
- orçamento de pontos;
- metadata de simplificação;
- testes puros cobrindo geometry e determinismo.

## 3.15. Critérios de aceite

- [ ] Core Generator funciona sem React/DOM.
- [ ] Texto é representado usando as linhas medidas, inclusive linhas finais curtas.
- [ ] Containers invisíveis/transparente-layout não geram caixas em excesso.
- [ ] Imagens, botões e inputs têm representação específica.
- [ ] O total de pontos nunca excede `maxDots`.
- [ ] A saída é determinística.
- [ ] Primitivas têm fase e ordem definidas.
- [ ] Nenhum texto literal do usuário é copiado para o SVG/IR.
