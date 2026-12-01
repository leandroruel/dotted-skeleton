# Apêndice C — Critérios globais de aceite

[← Voltar ao plano principal](../plan.md)

Este checklist deve ser usado pelo agente e pelo mantenedor para avaliar se o MVP está realmente pronto.

## C.1. Produto e visual

- [ ] O resultado se parece com desenho técnico pontilhado, não skeleton cinza convencional.
- [ ] Contornos são pontilhados/tracejados.
- [ ] Cantos relevantes têm anchors visualmente destacados.
- [ ] Grid interno tem espaçamento consistente.
- [ ] Densidade não domina o conteúdo.
- [ ] Texto tem linhas de dots proporcionais à largura real.
- [ ] Última linha de parágrafo é naturalmente menor.
- [ ] Imagens, botões e inputs têm representações reconhecíveis.
- [ ] Tema funciona em background claro e escuro.
- [ ] O desenho se adapta ao tamanho real do componente.

## C.2. Fidelidade geométrica

- [ ] Coordenadas são relativas ao root.
- [ ] Flexbox e CSS grid refletem o layout real.
- [ ] Border radius é preservado em casos comuns.
- [ ] Texto multilinha usa Range geometry.
- [ ] Overflow/clipping básico é aplicado.
- [ ] Resize atualiza o desenho.
- [ ] Nenhum elemento com display none gera dots.

## C.3. Arquitetura

- [ ] Nenhum React internals é acessado.
- [ ] Analyzer, IR, Generator, Renderer, Animation e React adapter estão separados.
- [ ] Core pode ser testado sem React.
- [ ] Renderer pode ser testado com primitivas estáticas.
- [ ] IR não contém HTMLElement nem texto real.
- [ ] IDs são estáveis/determinísticos.

## C.4. React lifecycle

- [ ] Children permanecem montados durante loading.
- [ ] Hooks/effects do componente alvo não reiniciam ao alternar loading.
- [ ] Wrapper não força altura fixa.
- [ ] API avançada permite integração sem wrapper quando necessário.
- [ ] Transições false→true→false funcionam.
- [ ] Loading interrompido cancela animação.
- [ ] Strict Mode não causa observers duplicados/leaks.

## C.5. Performance

- [ ] Existe limite de dots e primitivas.
- [ ] Mutações são agrupadas.
- [ ] Análise não roda em todo render.
- [ ] Não existe RAF contínuo após concluir a animação.
- [ ] O overlay não produz scrollbars.
- [ ] Há benchmark com card simples e dashboard composto.

## C.6. Acessibilidade

- [ ] Conteúdo oculto tem `aria-hidden` durante loading.
- [ ] Elementos ocultos não são interativos/focáveis.
- [ ] Há status de loading configurável.
- [ ] SVG é decorativo para tecnologias assistivas.
- [ ] Reduced motion é respeitado.
- [ ] Há contraste suficiente nos temas padrão.

## C.7. SSR e compatibilidade

- [ ] Import do pacote não acessa DOM no top-level.
- [ ] SSR não depende de `window`/`document`.
- [ ] Hidratação não gera mismatch conhecido.
- [ ] Fallback é renderizado enquanto mede.
- [ ] APIs não suportadas degradam sem quebrar o app.

## C.8. Distribuição

- [ ] Build ESM funciona.
- [ ] Declarações TypeScript são geradas.
- [ ] React é peer dependency.
- [ ] CSS é distribuído/documentado.
- [ ] Package exports estão corretos.
- [ ] Smoke test fora do monorepo passa.
- [ ] README e limitações estão claros.
