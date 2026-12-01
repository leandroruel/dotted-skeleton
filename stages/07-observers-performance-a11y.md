# Etapa 7 — Responsividade, performance e acessibilidade

[← Voltar ao plano principal](../plan.md)

## Objetivo

Tornar o componente seguro para uso real: reanalisar quando a geometria mudar, controlar custo de geração, limpar recursos e manter comportamento acessível.

## 7.1. ResizeObserver

Usar `ResizeObserver` no root e, se necessário, em elementos internos selecionados.

Comportamento:

- observar root durante loading;
- quando tamanho mudar, agendar uma nova análise;
- não recalcular dentro do callback de ResizeObserver de modo síncrono que possa gerar loop de layout;
- agrupar alterações em um único `requestAnimationFrame`;
- comparar dimensões antes de regenerar;
- desconectar ao encerrar loading ou desmontar, conforme estratégia de caching.

Evitar observar todos os descendentes se observar o root e MutationObserver for suficiente. Se conteúdo interno muda de posição sem root mudar de tamanho, pode ser necessário observar subtree; escolher baseado em fixtures e profiling.

## 7.2. MutationObserver

Observar o content layer, não o wrapper inteiro.

Configuração inicial:

```ts
{
  childList: true,
  subtree: true,
  characterData: true,
  attributes: false,
}
```

`attributes` pode ser habilitado seletivamente para casos onde class/style mudam durante loading, mas pode gerar muitas mutações. Não observar `style` e `class` por padrão sem medir custo.

Ignorar alterações provocadas pelo próprio sistema (overlay fora do subtree observado).

## 7.3. Fontes e imagens

Mudanças de fonte podem alterar quebras de linha sem mudar inicialmente o root. No ciclo de loading:

- aguardar `document.fonts.ready` quando disponível, sem bloquear indefinidamente;
- ouvir `document.fonts` `loadingdone` se apropriado;
- usar `img.decode()`/load quando o dimensionamento intrínseco puder alterar o layout;
- observar root após conclusão de font/image loading;
- permitir timeout configurável ou política não bloqueante.

Não esperar todas as imagens baixarem se CSS já define dimensões fixas.

## 7.4. IntersectionObserver

Opcional, mas recomendado para performance:

- se o skeleton estiver muito fora da viewport, pausar timeline;
- preservar o último snapshot;
- retomar quando entrar na viewport;
- não atrasar a primeira aparição de forma perceptível.

Se IntersectionObserver não existir, animação continua normalmente.

## 7.5. Debounce e batching

Criar scheduler por instância:

- múltiplas mutações/resize no mesmo frame => uma análise;
- não executar análise recursivamente;
- usar RAF para batching visual;
- usar debounce curto apenas se necessário para fluxos de mutação intensos;
- cancelar RAF e timers no cleanup.

Não usar `setInterval`.

## 7.6. Orçamento e performance

Metas iniciais a validar, não promessas absolutas:

- card simples: análise + geração em poucos milissegundos em desktop moderno;
- evitar mais de 8.000 dots por instância por default;
- manter no máximo 1 RAF ativo por instância durante construção;
- análise não deve acontecer em cada render React;
- não guardar referências a DOM após cleanup;
- não gerar um React component por dot se volume afetar reconciliação.

Criar benchmark com:

- card com 10-20 elementos;
- dashboard com 100-200 elementos;
- página longa com vários roots;
- texto grande;
- grade de imagens.

Se for lento:

1. medir qual subsistema domina;
2. reduzir traversal e leituras repetidas de computed style;
3. agrupar primitivas;
4. aumentar spacing adaptativamente;
5. reanalisar somente regiões alteradas, se justified;
6. considerar Worker somente se os dados já forem serializáveis e o custo de transferência fizer sentido. DOM measurement continuará no main thread.

## 7.7. Cache

Não criar cache global por HTMLElement sem estratégia de invalidação. Um cache por instância pode guardar último snapshot e assinatura de dimensões/configuração.

Invalidar quando:

- root muda de tamanho;
- mutações relevantes ocorrem;
- fonts/images mudam layout;
- options geométricas mudam;
- `replayKey` não precisa invalidar geometria, apenas timeline.

## 7.8. Acessibilidade

### Conteúdo original

Durante loading:

- `aria-hidden=true` no content layer;
- `inert` para remover descendentes da navegação e interação;
- não permitir que botões invisíveis continuem focáveis;
- se um elemento interno tiver foco quando loading iniciar, definir comportamento previsível (preferir mover foco para um elemento de status focável somente quando necessário, sem roubar foco sem justificativa).

Quando loading termina, restaurar foco de forma conservadora se o mesmo controle ainda existir. Não implementar gestão de foco agressiva no MVP sem caso reproduzível.

### Status

Oferecer `loadingLabel` com default curto, por exemplo `Carregando conteúdo`.

- usar `role="status"` e `aria-live="polite"`;
- não anunciar o status a cada reanálise;
- se houver `aria-busy`, aplicá-lo ao container apropriado;
- evitar duplicar status se o consumidor já fornecer um.

### SVG

- `aria-hidden="true"`;
- `focusable="false"`;
- sem nomes acessíveis para cada dot;
- não depender apenas de cor para comunicar loading.

### Reduced motion

Respeitar `prefers-reduced-motion`; oferecer override explícito, mas não contrariar preferência do usuário por padrão.

### Contraste

O skeleton é decoração de loading, mas deve ser perceptível. Fornecer defaults com contraste mínimo adequado em tema claro/escuro e permitir customização.

## 7.9. SSR e hidratação

- Não acessar `window`, `document`, `ResizeObserver`, `MutationObserver` no top-level de módulos.
- O import do pacote deve funcionar no servidor.
- O primeiro HTML SSR pode conter o content layer com status de loading e fallback CSS neutro.
- Medição só acontece no client após montar.
- Evitar diferenças de markup entre server/client determinadas por `window.matchMedia` durante render inicial. Detectar reduced motion em effect ou usar CSS media query.
- Não depender de dimensões do servidor.

## 7.10. Cleanup

Ao desmontar ou desativar loading:

- disconnect ResizeObserver;
- disconnect MutationObserver;
- disconnect IntersectionObserver;
- cancelar RAF;
- limpar timers;
- remover event listeners de fonts/media queries;
- limpar referências DOM;
- garantir cleanup seguro em React Strict Mode (mount → cleanup → remount em desenvolvimento).

## 7.11. Compatibilidade e fallback

Se API não existir:

- ResizeObserver: fallback para resize window se necessário, ou manter snapshot inicial;
- MutationObserver: desabilitar reanálise automática;
- inert: fallback com `aria-hidden` e desabilitação de tab stops, se for requisito e implementado com cuidado; preferir documentar browser baseline;
- SVG: suporte moderno amplamente disponível.

Não implementar polyfill interno grande sem necessidade.

## 7.12. Testes

- ResizeObserver atualiza dimensões e não cria loop;
- mutations são agrupadas;
- mutations no overlay não disparam análise;
- fonts ready dispara nova medição conforme policy;
- IntersectionObserver pausa/retoma;
- unmount limpa observers e RAF;
- Strict Mode não duplica recursos;
- `inert`/aria-hidden alternam com loading;
- status acessível é anunciado apenas quando necessário;
- reduced motion desativa animação;
- page com múltiplas instâncias fica dentro do orçamento esperado.

## 7.13. Entregáveis

- observer manager;
- scheduler por instância;
- batching;
- cleanup;
- policy para fontes/imagens;
- reduced motion;
- ARIA/inert;
- benchmark e documentação de performance.

## 7.14. Critérios de aceite

- [ ] Resize atualiza o blueprint.
- [ ] Mutações não geram loops nem múltiplas análises redundantes.
- [ ] Recursos são limpos no unmount e no fim do loading.
- [ ] Strict Mode não causa leaks.
- [ ] Conteúdo invisível não permanece interativo.
- [ ] Status acessível é fornecido sem expor o SVG inteiro.
- [ ] Reduced motion funciona.
- [ ] SSR/import server não acessa DOM.
- [ ] Há benchmark com componentes pequenos e compostos.
