# Etapa 5 — Animation Engine

[← Voltar ao plano principal](../plan.md)

## Objetivo

Criar a sensação de que o blueprint está sendo desenhado progressivamente, usando uma timeline determinística e independente do React Renderer.

A animação deve comunicar construção técnica: primeiro contorno e anchors, depois estrutura, depois detalhes internos.

## 5.1. Princípios

- A animação deve ser previsível e reproduzível.
- Não reiniciar em todo re-render.
- `loading=true` deve iniciar a sequência uma vez, salvo `replayKey`/comando explícito.
- Depois de completar, manter o desenho estático enquanto loading continuar.
- `prefers-reduced-motion` deve reduzir ou desativar movimento.
- A animação não pode gerar custo contínuo de CPU quando o desenho já terminou.

## 5.2. Timeline

Cada primitiva recebe:

```ts
export type PrimitiveAnimation = {
  primitiveId: string;
  startMs: number;
  durationMs: number;
  phase: "outline" | "structure" | "content";
  order: number;
};

export type BlueprintTimeline = {
  totalDurationMs: number;
  items: PrimitiveAnimation[];
};
```

A função `createTimeline(primitives, config)` deve ser pura.

## 5.3. Sequências suportadas

### `top-down`

Ordenar por y crescente, desempatar por x e depois por order. É o default recomendado porque se aproxima de uma máquina desenhando do topo para baixo.

### `left-right`

Ordenar por x crescente, depois y.

### `center-out`

Calcular distância do centro de cada primitiva ao centro do root e ordenar da menor para a maior. Para primitives longas, usar centro geométrico aproximado.

### `random`

Não usar aleatoriedade não determinística. Implementar shuffle com seed fixa, derivada de `seed` fornecida ou hash estável do documento. A mesma tela não deve mudar de sequência entre renders.

## 5.4. Prioridade de fases

O default deve respeitar fases:

1. `outline`;
2. `structure`;
3. `content`.

Dentro de cada fase, aplicar a estratégia escolhida. A timeline pode usar um pequeno gap entre fases. Não permitir que linhas de texto terminem antes de o contorno do card aparecer, salvo opção explícita.

## 5.5. Cálculo de delays

Configuração proposta:

```ts
export type AnimationOptions = {
  enabled?: boolean;
  durationMs?: number;
  sequence?: "top-down" | "left-right" | "center-out" | "random";
  staggerMs?: number;
  phaseDelayMs?: number;
  seed?: string | number;
  reveal?: {
    enabled?: boolean;
    durationMs?: number;
    mode?: "fade" | "blueprint-to-content";
  };
};
```

`staggerMs` não deve ser aplicado cegamente por dot quando houver milhares de dots. Agrupar dots em primitiva/célula e animar a região como unidade. Para contornos, pode haver progressão por path; para grid interno, revelar grupos em blocos.

## 5.6. Técnicas de animação SVG

Escolher a técnica por tipo de primitiva:

- Path: `stroke-dasharray`/`stroke-dashoffset` para revelar o traçado, se visualmente compatível.
- Dot individual: opacity/scale com atraso, limitado a número moderado.
- Dot region: clip/mask ou grupos progressivos; evitar milhares de delays independentes.
- Text line: revelar grupos de pontos da esquerda para a direita ou a linha completa com stagger entre linhas.
- Anchor: aparecer junto com a fase outline ou ligeiramente antes.

Não usar filtros blur/glow por padrão.

## 5.7. Progresso

Implementar helper puro que mapeie `elapsedMs` para progresso 0..1 de cada item. `requestAnimationFrame` pertence ao adapter/controller ou renderer animado, não ao core de timeline.

Quando possível, usar CSS animations declarativas para evitar loop JS por frame. Se for necessário controlar progresso global, manter um único RAF por instância, não um por primitiva.

## 5.8. Reveal do componente real

A opção `reveal` é separada da animação de construção.

Modos:

- `fade`: fade out do blueprint enquanto o conteúdo real aparece;
- `blueprint-to-content`: o blueprint perde opacidade e o conteúdo real ganha opacidade; o resultado deve parecer uma transição, não um crossfade confuso.

No MVP, não tentar converter cada ponto em um pixel do conteúdo real. O reveal é uma transição entre duas layers, não morphing real de geometria.

Regras:

- se `loading` muda para false antes da timeline terminar, encerrar a animação e revelar o conteúdo imediatamente ou aplicar reveal curto configurado;
- evitar estado em que ambos blueprint e conteúdo ficam invisíveis;
- se `loading` volta a true, só reproduzir novamente quando policy disser; default recomendado: iniciar uma nova animação por nova transição false→true;
- oferecer `replayKey` opcional para solicitar replay sem alterar loading.

## 5.9. Reduced motion e pausa

Respeitar `matchMedia('(prefers-reduced-motion: reduce)')`.

Com reduced motion:

- mostrar blueprint estático imediatamente;
- desativar stagger e scale;
- reveal pode ser instantâneo ou fade mínimo configurável.

Quando a instância sair da viewport, considerar pausar a animação. Isso pode ser implementado com `IntersectionObserver` na etapa 7. Não usar `setInterval` para animação.

## 5.10. Estados da animação

```ts
export type AnimationStatus =
  | "idle"
  | "measuring"
  | "building"
  | "complete"
  | "revealing";
```

Não expor necessariamente todos esses estados na API pública. São úteis internamente e para debugging.

## 5.11. Testes

- timeline top-down ordenada por y;
- left-right ordenada por x;
- center-out por distância;
- random com seed determinística;
- fases respeitam precedência;
- totalDuration respeita limites;
- primitivas vazias resultam em timeline vazia;
- loading interrompido termina sem leak;
- reduced motion não agenda RAF;
- replayKey reinicia uma vez.

## 5.12. Validação visual

Criar stories para:

- desenho inicial;
- construção completa;
- loading muito curto;
- loading longo;
- replay;
- reveal;
- reduced motion.

Garantir que duração padrão não seja longa demais para um card simples. A animação deve dar feedback sem atrasar artificialmente a experiência quando os dados já chegaram.

## 5.13. Entregáveis

- timeline pura;
- sequências suportadas;
- estratégia de animação por primitiva;
- estado de animação no adapter;
- reveal opcional;
- reduced motion;
- testes de ordenação e lifecycle.

## 5.14. Critérios de aceite

- [ ] Sequências têm ordenação determinística.
- [ ] Fases outline → structure → content são respeitadas.
- [ ] A animação completa uma vez e permanece estável.
- [ ] Não há RAF contínuo após conclusão.
- [ ] Loading encerrado antes do fim não deixa overlay preso.
- [ ] Reveal não causa frame branco.
- [ ] Reduced motion mostra estado estático sem stagger.
- [ ] Dots são agrupados para evitar custo por ponto em larga escala.
