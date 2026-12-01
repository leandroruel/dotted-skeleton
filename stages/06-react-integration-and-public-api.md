# Etapa 6 — Integração React e API pública

[← Voltar ao plano principal](../plan.md)

## Objetivo

Entregar uma API React simples que use o DOM Analyzer, Generator, Renderer e Animation Engine sem exigir que o consumidor altere o componente original.

## 6.1. API principal

Forma recomendada:

```tsx
<BlueprintSkeleton loading={loading} options={options}>
  <ProductCard product={product} />
</BlueprintSkeleton>
```

A prop pode receber `loading` e `options`. Evitar exigir `skeleton={CardSkeleton}` ou fornecer um segundo componente por padrão.

## 6.2. Por que manter o componente montado

Não implementar isto:

```tsx
return loading ? <Skeleton /> : children;
```

Isso desmonta o componente real e pode:

- reiniciar hooks e estado interno;
- repetir chamadas em effects;
- perder estado de formulário;
- perder scroll/foco;
- causar diferença de layout;
- exigir uma versão skeleton manual.

A biblioteca deve renderizar `children` continuamente e colocar o SVG como overlay.

## 6.3. Estratégia de wrapper

A API wrapper provavelmente adicionará um nó ao DOM. Isso é aceitável para o caminho simples, desde que o wrapper seja configurável:

```tsx
<BlueprintSkeleton
  loading={loading}
  as="div"
  className="card-skeleton-host"
  style={{ width: "100%" }}
>
  <Card />
</BlueprintSkeleton>
```

Defaults sugeridos:

- `position: relative`;
- `width: 100%` ou comportamento que preserve a largura disponível;
- `minWidth: 0` para uso em flex/grid quando apropriado;
- não definir `height` fixa;
- não usar `display: block` indiscriminadamente se puder alterar inline formatting.

Investigar como manter comportamento em layouts inline/flex/grid. Se necessário, permitir `as` e `wrapperStyle`. Documentar que a API wrapper introduz elemento host.

Não usar `display: contents` como solução padrão, pois o elemento deixa de ser uma caixa de posicionamento confiável para overlay.

## 6.4. API avançada com hook/ref

Para casos em que wrapper extra não é aceitável, expor `useBlueprint`:

```tsx
function Card({ loading }: { loading: boolean }) {
  const { ref, overlay, state } = useBlueprint({
    loading,
    options: { dotSpacing: 6 },
  });

  return (
    <article ref={ref} className="card">
      <CardContent />
      {overlay}
    </article>
  );
}
```

A forma exata pode mudar para evitar render prop complexa, mas precisa existir uma alternativa que anexe o Analyzer a uma raiz existente.

Para hook:

- `ref` deve ser tipado como `RefCallback` ou `RefObject` de forma compatível;
- `overlay` deve ser um elemento SVG/portal com posicionamento coerente;
- o consumidor deve garantir que o elemento com ref seja o root da região a analisar;
- se overlay for filho absoluto, o root precisa ser `position:relative` ou o hook deve documentar e configurar isso;
- não alterar estilo inline existente silenciosamente.

## 6.5. API para customização pontual

Usar atributos declarativos:

```tsx
<div data-blueprint="ignore">...</div>
<div data-blueprint="container">...</div>
<div data-blueprint="image">...</div>
<p data-blueprint="text">...</p>
<div data-blueprint="avatar">...</div>
```

Valores inicialmente suportados:

- `ignore`;
- `container`;
- `text`;
- `image`;
- `button`;
- `input`;
- `avatar`;
- `generic`.

`data-blueprint-lines` deve ser opcional e usado como hint somente quando a geometria real de texto não puder ser lida; não substituir Range quando ele funciona.

## 6.6. Medição inicial e flash

Problema: se `loading=true` já no primeiro render, o adapter ainda não tem snapshot.

Estratégia recomendada:

1. renderizar children montados, mas invisíveis visualmente enquanto loading;
2. executar medição em `useLayoutEffect` no client para obter geometria antes do paint seguinte quando possível;
3. renderizar overlay após snapshot;
4. enquanto não houver snapshot, mostrar fallback básico (ex.: root outline/grid) ou estado neutro, configurável;
5. evitar renderizar conteúdo visível por um frame e escondê-lo depois.

SSR não tem `useLayoutEffect` efetivo no servidor. Usar isomorphic layout effect ou efeito client-side apropriado, sem warning e sem assumir geometria do servidor.

## 6.7. Ocultação e interação

Durante loading:

- aplicar `visibility: hidden` ao conteúdo real, mantendo dimensões;
- overlay precisa continuar visível, então não aplicar visibility ao wrapper inteiro;
- separar host/wrapper, content layer e overlay layer;
- usar `inert` no content layer, quando suportado, e fallback documentado;
- definir `aria-hidden="true"` no conteúdo oculto;
- fornecer status acessível `role="status"` com `loadingLabel` opcional;
- o SVG decorativo deve ter `aria-hidden="true"` e `focusable="false"`;
- não capturar pointer events no overlay.

Como `visibility:hidden` em um container pai também oculta filhos, o overlay deve ser irmão do content layer, não descendente visualmente ocultado junto com o conteúdo.

## 6.8. Children e fragmentos

A API wrapper pode receber:

- um elemento;
- múltiplos elementos;
- fragment;
- componente funcional customizado.

O Analyzer deve medir o host wrapper completo, não exigir `forwardRef` nos filhos.

A API hook/ref exige um elemento DOM final para anexar ref; se o componente não encaminhar ref, o hook não consegue obter root sem wrapper adicional. Explicar isso na documentação.

## 6.9. Mudanças de loading

Ciclo esperado:

- `false → true`: marcar loading, ocultar conteúdo, medir/atualizar snapshot e iniciar timeline;
- `true → true` com children mudando: atualizar snapshot conforme observers/policy;
- `true → false`: cancelar animações, executar reveal opcional e restaurar conteúdo;
- `false → false`: não medir continuamente;
- `false → true` novamente: iniciar novo ciclo.

Não recalcular snapshot a cada render React sem motivo.

## 6.10. Mudanças de children enquanto loading

`MutationObserver` pode detectar mudanças estruturais, mas alterações de texto e atributos também podem gerar mutações. Debounce/batch na etapa 7.

Definir policy:

- default: reanalisar mudanças estruturais enquanto loading;
- oferecer `observeMutations={false}` para conteúdo estável/performance;
- não observar atributos irrelevantes por padrão;
- evitar loop em que o próprio overlay gera mutações observadas. Observar somente o content layer, nunca o overlay.

## 6.11. Erros

A falha do Analyzer não deve lançar durante render React. Capturar em boundary interno/controller, registrar callback opcional `onError`, e exibir fallback.

Não esconder erros silenciosamente em desenvolvimento: emitir warning com contexto e instrução para `data-blueprint="ignore"` ou configuração manual.

## 6.12. API proposta resumida

```ts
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

Evitar adicionar dezenas de props no componente principal. Opções visuais e animação ficam dentro de `options`.

## 6.13. Testes React

- wrapper renderiza children uma vez;
- children permanecem montados durante loading;
- efeito do child não reexecuta por toggle loading;
- toggle loading esconde/revela;
- overlay não bloqueia click quando loading false;
- overlay não bloqueia pointer enquanto loading (conteúdo inert);
- hook anexa ref e remove observers;
- children fragment/múltiplos elementos funcionam;
- erro no Analyzer chama onError e não derruba página;
- SSR renderiza markup sem acessar `window`/`document` durante import/render server.

## 6.14. Entregáveis

- `BlueprintSkeleton`;
- hook `useBlueprint` ou API avançada equivalente;
- wrapper configurável;
- overlay integrado;
- lifecycle de loading;
- `data-blueprint`;
- loadingLabel/onError;
- testes de comportamento React.

## 6.15. Critérios de aceite

- [ ] Uso básico não requer `forwardRef` no componente alvo.
- [ ] O componente original não é desmontado quando loading muda.
- [ ] A geometria continua disponível enquanto conteúdo fica invisível.
- [ ] Wrapper não impõe height fixa.
- [ ] Há estratégia para layouts em que wrapper altera display.
- [ ] Hook permite integrar sem wrapper extra.
- [ ] O SVG não recebe eventos de ponteiro nem foco.
- [ ] Server import/render não acessa APIs do browser.
- [ ] Os atributos de customização funcionam e têm precedência documentada.
