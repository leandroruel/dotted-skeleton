# Etapa 4 — SVG Renderer e linguagem visual

[← Voltar ao plano principal](../plan.md)

## Objetivo

Transformar as primitivas geométricas em um SVG limpo, escalável e visualmente fiel ao estilo blueprint. Nesta etapa, o desenho deve funcionar estaticamente; animação sofisticada vem na etapa seguinte.

## 4.1. Responsabilidade do Renderer

O Renderer:

- recebe `BlueprintDocument` ou lista de primitivas;
- recebe dimensões e tokens visuais;
- produz um `<svg>` alinhado ao root;
- não lê DOM;
- não classifica elementos;
- não modifica a geometria;
- não contém estado de loading;
- não controla observers.

Manter renderer puro facilita testes de render e futura troca de engine.

## 4.2. Estrutura SVG sugerida

```tsx
<svg
  className="blueprint-skeleton__svg"
  viewBox={`0 0 ${width} ${height}`}
  width="100%"
  height="100%"
  preserveAspectRatio="none"
  aria-hidden="true"
  focusable="false"
>
  <defs>
    {/* clip paths, masks, reusable patterns */}
  </defs>
  <g className="blueprint-skeleton__background-grid">...</g>
  <g className="blueprint-skeleton__outlines">...</g>
  <g className="blueprint-skeleton__structure">...</g>
  <g className="blueprint-skeleton__content">...</g>
</svg>
```

Avaliar `preserveAspectRatio="none"` com cuidado. Ele garante preenchimento da caixa, mas pode distorcer se as dimensões do overlay divergirem da geometria medida. Preferir atualizar width/height e viewBox juntos; não depender de scale distorcido.

## 4.3. Camadas visuais

1. **Background grid:** dots muito sutis, opcional e normalmente recortados no root.
2. **Outer outline:** contorno externo e anchors do root.
3. **Structural outlines:** containers, image boxes e controles.
4. **Text/detail layer:** linhas de dots e detalhes internos.
5. **Optional guide marks:** marcas técnicas pequenas, desativadas por padrão no MVP.

O fundo de grid não deve competir com os elementos estruturais.

## 4.4. Contorno pontilhado

A aparência principal deve ser feita com círculos pequenos ao longo de paths ou com strokes `stroke-dasharray` quando a densidade for equivalente.

Trade-off:

- `stroke-dasharray` é mais leve e simples, mas a forma dos traços pode parecer segmentos, não dots circulares;
- círculos explícitos permitem controlar radius/opacidade e destacar cantos, porém aumentam o número de nós SVG.

Recomendação: usar dots explícitos para os contornos principais/cantos e avaliar `stroke-dasharray` para detalhes secundários. Não renderizar milhares de círculos para um contorno longo se um path pontilhado simples atender ao design.

## 4.5. Pontos de canto

Os cantos são parte distintiva da referência:

- emitir um dot de anchor em cada canto de container destacado;
- raio do anchor maior que o raio do grid;
- opcionalmente uma pequena marca de seleção/handle em modo debug;
- evitar duplicar o dot da borda no mesmo ponto;
- para radius arredondado, decidir se anchor fica no vértice teórico da caixa ou no início tangencial da curva. Preferir uma posição visualmente consistente no início da curva e documentar.

## 4.6. Grid interno

- dots pequenos e com opacidade menor que os contornos;
- clip path correspondente à região;
- evitar preencher áreas muito estreitas em que os dots se sobreponham;
- spacing adaptado pelo Generator antes do render;
- fundo de grid pode ser global ou por regiões; não habilitar ambos por padrão.

## 4.7. Tokens visuais

API proposta:

```ts
export type BlueprintTheme = {
  color?: string;
  mutedColor?: string;
  accentColor?: string;
  dotSpacing?: number;
  dotRadius?: number;
  borderSpacing?: number;
  cornerRadius?: number;
  backgroundGrid?: boolean;
  cornerMarkers?: boolean;
  opacity?: number;
};
```

Definir defaults que funcionem em background claro e escuro. O componente pode herdar `currentColor`, mas `currentColor` por si só pode ter contraste ruim sobre determinado fundo. Oferecer tokens explícitos e recomendar que o consumidor controle `color`/CSS custom properties.

CSS variables internas sugeridas:

```css
.blueprint-skeleton {
  --bp-color: currentColor;
  --bp-muted-color: color-mix(in srgb, currentColor 32%, transparent);
  --bp-accent-color: currentColor;
  --bp-opacity: 0.78;
}
```

`color-mix()` deve ter fallback aceitável caso browsers suportados não o implementem.

## 4.8. Densidade e legibilidade

O estilo deve permanecer legível em elementos pequenos:

- se width/height for menor que 2-3 vezes o spacing, reduzir número de dots ou usar contorno simplificado;
- não desenhar grid interno em botões minúsculos;
- definir limites de radius;
- não usar dots tão pequenos que desapareçam em telas HiDPI;
- oferecer `minDotRadius` opcional ou ajustar por device pixel ratio? Preferir CSS pixels como base e validar visualmente em DPR 1 e 2.

## 4.9. Clipping e overflow

Usar `clipPath` SVG com IDs únicos e determinísticos dentro do componente. Evitar colisões quando houver vários `BlueprintSkeleton` na página.

Gerar IDs com `useId()` no adapter ou receber prefix único e combinar com IDs locais das primitivas. O core não deve depender de React `useId`.

Clipping deve respeitar o border radius de caixas de imagem/containers quando necessário.

## 4.10. Interação e stacking

SVG overlay:

- `position:absolute; inset:0; width:100%; height:100%`;
- `pointer-events:none`;
- `aria-hidden="true"`;
- não deve criar scrollbars;
- z-index configurável com cuidado, default acima do conteúdo oculto e abaixo de overlays externos intencionais.

O wrapper deve criar stacking context somente quando necessário. Evitar `transform` no wrapper para não mudar comportamento de elementos fixed dentro dele.

## 4.11. Renderer incremental

MVP pode renderizar a lista completa de primitivas. Ainda assim:

- agrupar dots em `<g>` por layer/phase;
- evitar um componente React por dot se isso gerar reconciliação excessiva; considerar um componente de camada que mapeia a lista;
- memoizar documento e renderer por referência/assinatura estável;
- usar `key` estável;
- não criar filtros SVG pesados.

Se o volume de dots ficar alto, avaliar agrupar pontos em `path` com múltiplos `M...a...` ou `<use>` de símbolo compartilhado. A decisão deve ser baseada em benchmark.

## 4.12. Estados de renderização

- sem snapshot: fallback discreto/placeholder enquanto mede;
- snapshot vazio: não produzir SVG quebrado;
- snapshot válido: renderizar layers;
- erro de análise: fallback de root outline ou estado neutro, sem derrubar a aplicação.

## 4.13. Testes e validação visual

- SVG tem viewBox correto;
- IDs de clipPath não colidem com múltiplas instâncias;
- overlay não recebe pointer events;
- contorno arredondado é renderizado;
- anchors de canto aparecem;
- grid é recortado;
- tema muda cor sem modificar geometria;
- screenshot em fundo claro/escuro;
- screenshot em elemento pequeno, médio e grande.

## 4.14. Entregáveis

- SVG Renderer;
- camadas visuais;
- tema/tokens;
- clipping;
- anchors de canto;
- fallback para snapshot ausente/vazio;
- galeria visual de comparação.

## 4.15. Critérios de aceite

- [ ] Renderer não importa DOM Analyzer nem React hooks.
- [ ] SVG acompanha exatamente a caixa medida do root.
- [ ] Contornos e dots têm aparência pontilhada, não shimmer.
- [ ] Cantos destacados são visíveis sem excesso.
- [ ] Grid interno respeita clipping.
- [ ] Múltiplas instâncias coexistem sem colisões de IDs.
- [ ] Overlay não bloqueia interação.
- [ ] Screenshots cobrem claro/escuro e diferentes dimensões.
