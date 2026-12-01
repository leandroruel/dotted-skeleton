# Apêndice B — Contrato proposto da API pública

[← Voltar ao plano principal](../plan.md)

Este é o contrato inicial recomendado. Ajustes são permitidos durante implementação, mas a API final deve permanecer pequena, tipada e coerente.

## B.1. Componente principal

```tsx
import { BlueprintSkeleton } from "blueprint-skeleton";

<BlueprintSkeleton
  loading={loading}
  options={{
    dotSpacing: 7,
    dotRadius: 1.2,
    cornerMarkers: true,
    backgroundGrid: false,
    animation: {
      enabled: true,
      durationMs: 900,
      sequence: "top-down",
      staggerMs: 8,
      reveal: {
        enabled: true,
        durationMs: 260,
        mode: "fade",
      },
    },
  }}
>
  <Card />
</BlueprintSkeleton>
```

## B.2. Tipos sugeridos

```ts
export type BlueprintSequence =
  | "top-down"
  | "left-right"
  | "center-out"
  | "random";

export type BlueprintRevealOptions = {
  enabled?: boolean;
  durationMs?: number;
  mode?: "fade" | "blueprint-to-content";
};

export type BlueprintAnimationOptions = {
  enabled?: boolean;
  durationMs?: number;
  sequence?: BlueprintSequence;
  staggerMs?: number;
  phaseDelayMs?: number;
  seed?: string | number;
  reveal?: BlueprintRevealOptions;
};

export type BlueprintOptions = {
  dotSpacing?: number;
  dotRadius?: number;
  borderSpacing?: number;
  cornerRadius?: number;
  cornerMarkers?: boolean;
  backgroundGrid?: boolean;
  color?: string;
  mutedColor?: string;
  accentColor?: string;
  opacity?: number;
  maxDots?: number;
  maxPrimitives?: number;
  animation?: BlueprintAnimationOptions;
};

export type BlueprintSkeletonProps = {
  loading: boolean;
  children: React.ReactNode;
  options?: BlueprintOptions;
  as?: React.ElementType;
  className?: string;
  style?: React.CSSProperties;
  loadingLabel?: string;
  observeMutations?: boolean;
  onError?: (error: Error) => void;
};
```

O tipo público pode mudar quando a implementação validar as necessidades reais. Não expor `AnalyzeOptions`/primitives internas no componente principal se isso ampliar demais a API.

## B.3. Hook avançado

Uso conceitual:

```tsx
function CustomCard({ loading }: { loading: boolean }) {
  const { ref, overlay, status } = useBlueprint({
    loading,
    options: {
      dotSpacing: 6,
      animation: { sequence: "left-right" },
    },
  });

  return (
    <article ref={ref} className="custom-card">
      <CardContent />
      {overlay}
    </article>
  );
}
```

Retorno sugerido:

```ts
export type UseBlueprintResult<T extends HTMLElement> = {
  ref: React.RefCallback<T>;
  overlay: React.ReactNode;
  status: "idle" | "measuring" | "building" | "complete" | "revealing";
};
```

O hook deve documentar se exige `position: relative` no root e como manter conteúdo acessível. Pode retornar props para content layer em vez de tentar manipular a raiz automaticamente. Escolher a implementação que não dependa de mutações surpresa em atributos/style do consumidor.

## B.4. Attributes de anotação

```tsx
<div data-blueprint="ignore">Elemento decorativo</div>
<div data-blueprint="container">Painel</div>
<div data-blueprint="image">Imagem customizada</div>
<div data-blueprint="button">Botão não semântico</div>
<div data-blueprint="input">Campo customizado</div>
<div data-blueprint="avatar">Avatar</div>
```

Valores:

| Valor | Ação |
|---|---|
| `ignore` | ignorar elemento e descendentes |
| `container` | forçar contorno de container |
| `text` | forçar extração de linhas de texto |
| `image` | caixa com grid interno |
| `button` | controle arredondado com representação de label |
| `input` | campo de formulário |
| `avatar` | forma circular/oval com grid interno |
| `generic` | fallback geométrico simples |

Precedência: `ignore` sempre vence; depois force annotation; depois semântica; depois heurística.

## B.5. Configurações avançadas futuras

Não precisam entrar no MVP sem necessidade, mas a arquitetura deve permitir:

- callback `onAnalyze(snapshot)` para debugging avançado, cuidando para não expor strings;
- callback `onStatusChange`;
- `replayKey`;
- `observeMutations`;
- `pauseWhenOffscreen`;
- `fallback` customizado;
- `theme` nomeado além de tokens diretos;
- renderer customizado futuro;
- overrides por seletor ou função de classificação.

Não antecipar todas essas opções na primeira versão. Uma API com poucas opções bem definidas é preferível.

## B.6. Defaults sugeridos

| Opção | Default inicial | Observação |
|---|---:|---|
| `dotSpacing` | 7 px | calibrar em screenshots |
| `dotRadius` | 1.15 px | calibrar em DPR 1/2 |
| `borderSpacing` | 5 px | contorno um pouco mais denso |
| `cornerRadius` | 2.2 px | radius dos anchors |
| `cornerMarkers` | true | característica visual da library |
| `backgroundGrid` | false | evitar excesso visual/performance |
| `opacity` | 0.78 | ajustar com theme |
| `maxDots` | 8.000 | limite inicial por instância |
| `maxPrimitives` | 1.500 | limite inicial |
| `animation.enabled` | true | respeitar reduced motion |
| `animation.durationMs` | 900 ms | timeline total aproximada |
| `sequence` | `top-down` | fase + geografia |
| `reveal.enabled` | false inicialmente | avaliar UX no example |

## B.7. Comportamento e compatibilidade

- `loading` é obrigatório; não inferir loading a partir de ausência de conteúdo.
- `children` nunca são substituídos por um skeleton manual.
- A library não deve executar o componente recebido como função.
- Não armazenar o texto dos elementos.
- `options` podem mudar durante loading; options geométricas exigem regeneração, options só de animação podem exigir apenas nova timeline.
- A API principal deve funcionar sem `forwardRef` do componente filho.
- O hook avançado exige uma raiz DOM real.
