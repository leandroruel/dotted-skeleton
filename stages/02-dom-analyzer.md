# Etapa 2 — DOM Analyzer

[← Voltar ao plano principal](../plan.md)

## Objetivo

Implementar o subsistema mais importante e arriscado: obter um snapshot geométrico consistente do DOM real de um componente, sem depender de detalhes internos do React.

A saída desta etapa ainda não precisa ser bonita. Ela precisa ser correta, previsível, normalizada e testável no browser.

## 2.1. Contrato de entrada e saída

Entrada proposta:

```ts
export type AnalyzeOptions = {
  includeHidden?: boolean;
  ignoreSelectors?: string[];
  maxDepth?: number;
  classify?: boolean;
};

export function analyzeRoot(
  root: HTMLElement,
  options?: AnalyzeOptions,
): BlueprintSnapshot;
```

A implementação pode ser síncrona no MVP, desde que o React Adapter escolha o momento correto para chamá-la. Se imagens/fonts ainda não tiverem dimensões estáveis, o adapter poderá reanalisar em eventos posteriores.

Saída sugerida:

```ts
export type BlueprintSnapshot = {
  width: number;
  height: number;
  nodes: AnalyzedNode[];
  capturedAt?: number;
};

export type AnalyzedNode = {
  id: string;
  parentId?: string;
  tagName: string;
  role?: string;
  kind: BlueprintNodeKind;
  geometry: Geometry;
  textLines?: TextLine[];
  style: AnalyzedStyle;
  flags: {
    ignored: boolean;
    clipped: boolean;
    visible: boolean;
    interactive: boolean;
  };
};
```

`capturedAt` pode existir para debugging, mas não deve entrar em comparação determinística de snapshots. `id` deve ser gerado a partir da ordem estável de traversal e caminho de elementos, não de timestamp.

## 2.2. Captura do root

1. Receber um `HTMLElement` real.
2. Medir o root com `getBoundingClientRect()`.
3. Usar `width` e `height` em CSS pixels.
4. Criar coordenadas relativas ao root subtraindo `rootRect.left` e `rootRect.top`.
5. Normalizar valores inválidos e dimensões negativas para valores seguros.
6. Se o root tiver width/height zero, retornar snapshot vazio com diagnóstico; não gerar dots inválidos.

### Scrolling e coordenadas

`getBoundingClientRect()` retorna coordenadas relativas ao viewport. Subtrair o rect do root produz coordenadas relativas ao viewport interno do root no momento da captura.

O MVP deve definir que o overlay está alinhado ao box do root e que o snapshot representa a geometria visível no momento da captura. Para descendentes dentro de containers com scroll interno, decidir e documentar se as coordenadas são limitadas à viewport rolável do container. Preferir recortar pelo ancestral com `overflow: hidden/clip/auto/scroll` e representar somente o que está efetivamente visível.

Não misturar `offsetTop`, `offsetLeft` e `getBoundingClientRect()` sem conversão explícita. Usar uma fonte coerente de geometria.

## 2.3. Traversal

Usar traversal DOM público:

- `TreeWalker` com `NodeFilter.SHOW_ELEMENT` para elementos;
- traversal dos nós de texto para análise de texto;
- respeitar a ordem de leitura DOM;
- não percorrer `<script>`, `<style>`, `<template>` e elementos explicitamente ignorados;
- não atravessar `<svg>` interno de terceiros como se seus filhos fossem componentes HTML comuns no MVP, salvo estratégia específica;
- permitir `data-blueprint="ignore"` para excluir uma subárvore.

O Analyzer deve suportar um `maxDepth` defensivo para evitar árvores patológicas.

## 2.4. Visibilidade

Criar helper `isElementRenderable(element)` que avalia:

- `display !== "none"`;
- `visibility` não é `hidden`/`collapse`;
- `opacity` (definir se zero deve ser ignorado; default: ignorar elementos totalmente transparentes, com opção para incluir);
- retângulo com área positiva;
- ancestral não está `display:none` ou `visibility:hidden`;
- elemento está dentro da área efetivamente observável.

Não usar somente `offsetParent`, pois ele não é confiável em elementos fixed, flex/grid e situações específicas.

Elementos fora da viewport do navegador ainda podem fazer parte da geometria do root. A política de clipping deve levar em conta o root e seus ancestrais, não apenas `window.innerWidth/innerHeight`.

## 2.5. Estilos computados

Ler apenas propriedades necessárias para o blueprint. Não copiar todo o objeto de `getComputedStyle()`.

Campos sugeridos:

```ts
export type AnalyzedStyle = {
  display: string;
  position: string;
  boxSizing: string;
  backgroundColor?: string;
  borderTopWidth: number;
  borderRightWidth: number;
  borderBottomWidth: number;
  borderLeftWidth: number;
  borderStyle: string;
  borderColor?: string;
  borderRadius: CornerRadii;
  overflowX: string;
  overflowY: string;
  fontSize?: number;
  fontWeight?: string;
  lineHeight?: number;
  color?: string;
  objectFit?: string;
  aspectRatio?: string;
};
```

Converter medidas computadas que possam ser numéricas. `border-radius` pode ter valores diferentes por canto; parsear os quatro cantos e, quando o valor for percentual, converter para pixels com base nas dimensões da caixa segundo regras CSS aproximadas e documentadas. Se a conversão não for confiável, usar radius uniforme limitado às dimensões.

Evitar depender de background image, shadows e filters para o MVP. Esses estilos podem ser ignorados ou influenciar apenas a classificação, nunca tentar reproduzir imagens de background complexas.

## 2.6. Geometria dos elementos

Para cada elemento:

1. obter `getBoundingClientRect()`;
2. converter para coordenadas relativas ao root;
3. armazenar width/height;
4. ler border radius;
5. determinar ancestral de clipping relevante;
6. determinar se é interativo (`button`, inputs, links, role button etc.);
7. classificar tipo visual.

Elementos inline podem ter caixas fragmentadas. Para elementos que precisam de múltiplas caixas, usar `getClientRects()` e não assumir que existe sempre um único retângulo. No MVP, preservar um `geometry.rect` envolvente e usar fragmentos apenas para texto.

## 2.7. Análise de texto

Esta tarefa é obrigatória e deve ser feita com precisão suficiente para textos multilinha.

### Algoritmo proposto

1. Percorrer nós de texto dentro de cada elemento, sem atravessar subárvores ignoradas.
2. Ignorar conteúdo vazio ou formado apenas por whitespace.
3. Criar um `Range` para o conteúdo do nó de texto.
4. Obter `range.getClientRects()`.
5. Converter cada rect para coordenadas relativas ao root.
6. Agrupar fragmentos que pertençam à mesma linha visual, considerando tolerância de baseline/top.
7. Unir fragmentos inline contíguos quando fizer sentido, mantendo lacunas relevantes.
8. Produzir `TextLine[]` com x, y, width e height.
9. Limpar/desmontar Range após uso.

Tipo sugerido:

```ts
export type TextLine = {
  x: number;
  y: number;
  width: number;
  height: number;
  baseline?: number;
};
```

### Considerações

- Um nó de texto pode gerar vários retângulos por quebra de linha.
- Vários nós de texto podem pertencer à mesma linha por causa de `<strong>`, `<em>`, links ou spans.
- Não desenhar uma barra que atravesse a largura inteira do parágrafo quando a última linha é curta.
- Não usar `textContent.length` para adivinhar largura.
- Tratar line-height `normal` como valor computado/medido; não assumir que sempre será `fontSize * 1.2`.
- Texto vertical ou direção RTL deve ser detectado e inicialmente degradado para linhas simples, com limitação documentada.
- Evitar gerar uma linha para espaços sem conteúdo visual.

### Agregação de texto

Um heading pode conter spans decorativos e ícones. A classificação deve preferir o conjunto de fragmentos reais do texto. Não desenhar também um retângulo genérico para o heading se isso duplicar as linhas.

## 2.8. Classificação semântica/visual

A classificação combina:

1. tag HTML;
2. role ARIA;
3. propriedades CSS computadas;
4. atributos `data-blueprint`;
5. heurísticas limitadas e determinísticas.

Ordem de precedência:

1. `data-blueprint="ignore"` exclui;
2. valor explícito como `text`, `image`, `container`, `button`, `input`, `avatar` força o tipo;
3. tipo semântico nativo (img, button, input, textarea, select, heading);
4. heurística visual;
5. fallback `container` ou `unknown`.

Não tentar adivinhar que uma caixa é avatar apenas porque é circular, a menos que exista heurística conservadora configurável ou annotation.

Heurísticas mínimas:

- `img` => image;
- `button`, `[role=button]` => button;
- `input`, `textarea`, `select` => input;
- `h1`..`h6`, `p`, elementos de texto conhecidos => text container, com linhas de texto;
- elementos com filhos de layout => container;
- elementos somente com texto podem ser text/container conforme estratégia de agregação.

## 2.9. Evitar duplicação de nós

Um problema importante: se cada `div` e cada filho forem convertidos em retângulo, o blueprint ficará cheio de caixas sobrepostas.

Definir uma política de ownership:

- containers estruturais geram contorno somente quando têm aparência de painel ou uma annotation;
- containers transparentes sem borda/background geralmente não precisam de contorno;
- nós de texto são representados por linhas, não por caixas adicionais;
- imagem e controle são representados por uma primitiva própria;
- o mesmo conteúdo não deve ser desenhado duas vezes por pai e filho.

O Analyzer pode sinalizar candidatos; o Generator aplica regras de agregação.

## 2.10. Pseudo-elementos e Shadow DOM

MVP:

- não reconstruir `::before` e `::after` como elementos completos;
- opcionalmente ler `getComputedStyle(element, "::before")` para detectar content/background simples, mas não comprometer o MVP;
- `data-blueprint="ignore"` é a forma recomendada de remover decoração;
- Shadow DOM aberto pode ser explorado futuramente, mantendo a mesma normalização; Shadow DOM fechado não pode ser atravessado.

## 2.11. Debugging

Oferecer modo interno `debug` que permite visualizar caixas analisadas com cores/labels em ambiente de desenvolvimento. Não precisa entrar no bundle de produção se aumentar muito o custo.

O diagnóstico deve ajudar a responder:

- qual nó foi ignorado;
- qual classificação recebeu;
- qual rect foi medido;
- quantas linhas de texto foram encontradas;
- por que um elemento foi ignorado.

## 2.12. Testes

### Unitários

- conversão de coordenadas;
- parse de border radius;
- normalização de dimensões;
- classificação por tag/role/data attribute;
- agrupamento de fragmentos de texto;
- filtragem de elementos invisíveis;
- regra de clipping.

### Browser/Playwright

- flex row;
- grid com colunas;
- card com imagem e heading;
- texto com três linhas e última linha curta;
- texto com `<strong>` e link inline;
- botão com radius;
- elemento dentro de overflow hidden;
- root redimensionado;
- display none/visibility hidden;
- subárvore marcada como ignore.

Não validar valores de layout reais somente com mocks de DOM. Asserções geométricas devem acontecer em Chromium real e, idealmente, em mais de um engine na fase de robustez.

## 2.13. Entregáveis

- `analyzeRoot` funcional;
- tipos `BlueprintSnapshot`, `AnalyzedNode`, `TextLine`, `AnalyzedStyle`;
- traversal seguro;
- medição relativa ao root;
- suporte de linhas multilinha por Range;
- classificação inicial;
- política de duplicação documentada;
- testes unitários e browser.

## 2.14. Critérios de aceite

- [ ] Nenhuma dependência de React Fiber ou propriedades privadas.
- [ ] Coordenadas são relativas ao root.
- [ ] Texto multilinha retorna fragmentos/linhas com largura correta, inclusive última linha curta.
- [ ] Elementos invisíveis ou sem dimensão são filtrados.
- [ ] Classificação pode ser forçada por `data-blueprint`.
- [ ] Duplicação de contornos pai/filho é evitada por política explícita.
- [ ] Clipping básico de overflow é respeitado.
- [ ] Browser tests cobrem block, flex, grid, text, image e controls.
- [ ] Um erro em um elemento não impede o snapshot completo: registrar diagnóstico e continuar quando seguro.
