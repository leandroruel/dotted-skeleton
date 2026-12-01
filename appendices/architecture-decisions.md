# Apêndice A — Decisões arquiteturais e trade-offs

[← Voltar ao plano principal](../plan.md)

Este documento consolida as decisões que afetam várias etapas. O agente deve seguir as decisões abaixo para o MVP. Caso encontre uma razão técnica forte para alterá-las, registrar a alternativa, o trade-off e o impacto antes de mudar o desenho.

## A.1. DOM renderizado, não React internals

**Decisão:** inspecionar o DOM final usando APIs públicas do navegador.

**Não fazer:** ler `__reactFiber`, `__reactProps`, reconciler internals ou tentar reconstruir JSX a partir de elementos React.

**Motivo:** o DOM contém a geometria real depois que CSS, fonts, flexbox, grid, media queries e o browser resolveram o layout. Internals do React não são API estável e não representam com precisão a geometria final.

**Consequência:** a análise só pode acontecer no client, depois do mount. SSR precisa de fallback e hidratação.

## A.2. Manter o componente montado

**Decisão:** durante loading, manter children montados e ocultar apenas a layer de conteúdo visualmente.

**Motivo:** evita desmontagem, perda de estado local, reinício de effects e duplicação de componentes.

**Consequência:** efeitos e requisições do componente continuam executando. A library não é responsável por suspender a lógica de negócio do componente.

## A.3. Wrapper como API principal; hook como API avançada

**Decisão:** fornecer um wrapper de uso simples e um hook/ref para layouts em que um elemento extra alteraria a composição.

**Motivo:** wrapper não exige `forwardRef` do usuário; hook permite integração sem wrapper quando o consumidor controla a raiz.

**Trade-off:** wrapper adiciona um host node e pode afetar layout. `as`, `className`, `style` e documentação devem reduzir surpresa. O hook exige ref para um DOM node real.

## A.4. Blueprint IR independente

**Decisão:** Analyzer retorna snapshot, Generator retorna primitivas e Renderer desenha primitivas.

**Motivo:** separação permite testar cada parte, trocar renderer e depurar cada transformação.

**Consequência:** haverá mais tipos e uma etapa de conversão, mas menos acoplamento.

## A.5. SVG primeiro

**Decisão:** usar SVG como renderer do MVP.

**Motivo:** desenho vetorial, paths, clipPath, coordenadas e animação de contorno combinam com a linguagem visual. SVG é fácil de inspecionar no DOM e funciona bem em layouts de interface.

**Trade-off:** muitos `<circle>` podem ser caros. Usar orçamento, agrupamento por `<g>`, paths compostos ou `<use>` quando benchmark justificar.

## A.6. Range para texto

**Decisão:** usar `Range.getClientRects()` para obter as linhas reais dos nós de texto.

**Motivo:** estimar linhas por tamanho de fonte e quantidade de caracteres falha com fonts, pesos, spans, links e largura responsiva.

**Trade-off:** há casos complexos de inline fragments, bidi e escrita vertical. O MVP cobre fluxo comum horizontal e documenta degradações.

## A.7. Classificação híbrida

**Decisão:** combinar tag, role, computed style e `data-blueprint`.

**Motivo:** HTML semântico fornece bons sinais, mas componentes de design system frequentemente usam wrappers genéricos. Annotation permite ao consumidor corrigir ambiguidades.

**Prioridade:** ignore > force annotation > semântica nativa > heurística conservadora > fallback.

## A.8. Não copiar conteúdo textual

**Decisão:** o Analyzer coleta apenas retângulos de texto. A IR e o SVG não devem guardar o texto real.

**Motivo:** o blueprint só precisa de geometria; copiar texto é desnecessário, pode expor conteúdo sensível e torna snapshots instáveis.

**Exceção:** o DOM já contém o texto, mas o Analyzer não deve persistir a string no output.

## A.9. Dots explícitos versus stroke dash

**Decisão:** escolher por primitiva e validar visualmente.

- dots explícitos: melhor controle de tamanho, variação e anchors;
- `stroke-dasharray`: menos nós e eficiente para linhas/paths secundários;
- paths compostos ou `<use>`: otimização caso o número de SVG nodes seja alto.

Não padronizar em uma única técnica se o custo/estética forem diferentes.

## A.10. Limite global de pontos

**Decisão:** sempre aplicar `maxDots` e `maxPrimitives`.

**Motivo:** uma tela com muitas regiões pode produzir dezenas de milhares de círculos; custo de DOM e reconciliação pode superar o benefício visual.

**Degradação:** aumentar spacing e remover primeiro o grid decorativo, preservando contornos, controles e linhas de texto.

## A.11. Timeline por fases

**Decisão:** `outline → structure → content`.

**Motivo:** cria hierarquia visual e sensação de desenho técnico.

**Consequência:** ordem geográfica é aplicada dentro de cada fase.

## A.12. Sem shimmer como identidade default

**Decisão:** não usar shimmer como efeito principal.

**Motivo:** não corresponde à referência nem à proposta do produto. A animação é uma construção progressiva de dots e paths.

## A.13. Sem morphing de conteúdo no MVP

**Decisão:** o reveal é crossfade/transição entre blueprint e conteúdo real, não morph de cada dot para pixels do componente.

**Motivo:** morphing demandaria correspondência entre primitivas abstratas e pixels/elementos reais e acrescentaria complexidade desproporcional.

## A.14. Observers por instância

**Decisão:** cada instância tem controller/scheduler próprio ou compartilha scheduler com isolamento robusto; no MVP, priorizar controller por instância.

**Motivo:** ownership e cleanup são fáceis de entender. Otimização compartilhada pode vir após benchmark.

## A.15. Não criar um monorepo desnecessariamente

**Decisão:** manter limites lógicos de módulos; separar pacotes npm somente quando houver necessidade real.

**Motivo:** evitar overhead de tooling e versionamento antes de validar a API.

## A.16. Compatibilidade com Strict Mode

**Decisão:** todo setup de observer/listener/RAF precisa de cleanup idempotente.

**Motivo:** React Strict Mode em desenvolvimento pode executar ciclos de setup/cleanup adicionais para revelar efeitos inseguros.

## A.17. SSR como fallback, não pré-análise

**Decisão:** server render não mede DOM. A primeira medição é client-side.

**Motivo:** não existe layout browser no servidor.

**Consequência:** suportar fallback visual e evitar flash por meio de estratégia de montagem/hidratação, sem inventar dimensões no server.

## A.18. Decisões abertas a validar no MVP

1. Wrapper default `div` versus tentativa de preservar display do filho.
2. Grid alinhado ao root versus alinhado por região.
3. Contornos como circles explícitos versus paths dash em determinados elementos.
4. Valor inicial de spacing/radius/maxDots após benchmarks visuais.
5. Se `observeMutations` deve ser true por default ou exigir opt-in.
6. Política de `loading` em conteúdo inicialmente invisível.
7. Se o reveal vem desabilitado por default ou habilitado com duração curta.

O agente deve resolver essas decisões com exemplos e testes, não apenas preferência.
