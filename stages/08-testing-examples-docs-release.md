# Etapa 8 — Testes, exemplos, documentação e release

[← Voltar ao plano principal](../plan.md)

## Objetivo

Transformar a implementação em uma library consumível, demonstrável e publicável. Não considerar pronto apenas porque o componente aparece em um exemplo local.

## 8.1. Pirâmide de testes

### Unit tests (Vitest)

Cobrir funções puras:

- geometry normalization;
- style parsing;
- text fragment grouping;
- element classification;
- dot grid generation;
- path generation;
- point budget;
- deterministic IDs/seed;
- timeline ordering;
- options validation.

### DOM/integration tests

Cobrir lifecycle React e observers com mocks controlados:

- `BlueprintSkeleton`;
- `useBlueprint`;
- loading transitions;
- cleanup;
- errors;
- `data-blueprint` annotations.

Não afirmar que JSDOM valida layout visual real.

### Browser tests (Playwright)

Cobrir o layout efetivo e screenshots:

1. card básico;
2. card com imagem;
3. texto multilinha;
4. texto com links/spans;
5. botão e input;
6. layout flex;
7. layout grid;
8. root responsivo;
9. container com overflow;
10. dark/light theme;
11. resize enquanto loading;
12. mudança de conteúdo durante loading;
13. múltiplas instâncias;
14. reduced motion;
15. loading inicial no primeiro render.

## 8.2. Visual regression

Manter screenshots em viewports controladas, por exemplo:

- 360×800;
- 768×1024;
- 1440×900.

Capturar:

- conteúdo em loading com blueprint estático;
- começo da animação;
- animação concluída;
- estado revelado;
- tema claro e escuro.

O teste deve considerar que antialiasing SVG pode variar entre engines; evitar snapshots frágeis com tolerância excessivamente apertada. Validar a estética em pelo menos Chromium; Firefox/WebKit podem ser matriz adicional.

## 8.3. Examples obrigatórios

### Basic Card

Card com imagem, título, parágrafo e botão. Deve ser o exemplo principal e o primeiro mostrado na documentação.

### Responsive Card

Card muda de layout desktop para mobile com media queries. Demonstrar que Analyzer mede a geometria real após resize.

### Form

Labels, inputs, select, textarea e botão. Confirmar que valores reais não são copiados para IR.

### Profile

Avatar circular, nome, descrição, badges e botão. Avatar deve usar annotation se inferência automática não for confiável.

### Dashboard

Grid de cards, números, linhas e controles. Validar volume maior de primitivas e performance.

### Advanced Hook

Exemplo sem wrapper extra usando `useBlueprint`.

### Ignoring/Forcing Nodes

Exemplo de `data-blueprint="ignore"` e force types.

## 8.4. Documentação

Documentação mínima:

1. instalação;
2. quick start;
3. como funciona (DOM-driven, sem React Fiber);
4. API `BlueprintSkeleton`;
5. API `useBlueprint`;
6. opções visuais;
7. opções de animação;
8. `data-blueprint` attributes;
9. SSR e hydration;
10. acessibilidade/reduced motion;
11. performance e limits;
12. troubleshooting;
13. browser support;
14. exemplos completos.

Documentar com clareza que o conteúdo real permanece montado durante loading. Explicar efeitos/hooks do child e implicações disso.

## 8.5. TypeScript DX

- tipos exportados;
- autocomplete para sequences e data attributes conhecidos quando viável;
- options com defaults opcionais;
- exemplos TSX compiláveis;
- sem `any` nos tipos públicos;
- garantir que `children` aceita `ReactNode`;
- `as` tipado sem quebrar atributos do elemento host, se a complexidade for razoável.

## 8.6. Packaging

Conferir:

- `main`, `module`, `types`/`typings` e `exports`;
- ESM;
- declarations;
- peer dependencies corretas;
- React não aparece duplicado no bundle;
- CSS distribuído/importável;
- arquivos de licença/readme;
- `files` no package.json sem fixtures/testes desnecessários;
- versionamento semântico;
- build reproduzível.

Fazer smoke test em um projeto consumidor limpo, instalando o pacote via tarball local (`npm pack` ou equivalente) em vez de importar somente via alias do monorepo.

## 8.7. Browser support

Definir uma matriz suportada com base em APIs usadas. Não declarar browsers sem testes. Documentar fallback para ausência de observers e `inert`.

## 8.8. Segurança e privacidade

- não copiar texto real do DOM para o SVG/IR;
- não armazenar valores de inputs;
- não enviar dados para serviços externos;
- não realizar network requests;
- não serializar HTML completo em logs;
- remover referências DOM após lifecycle;
- garantir que debugging não revele conteúdo sensível.

## 8.9. Release checklist

- [ ] typecheck;
- [ ] lint;
- [ ] unit tests;
- [ ] integration tests;
- [ ] Playwright tests;
- [ ] screenshots revisados;
- [ ] build;
- [ ] package smoke test;
- [ ] exports verificados;
- [ ] README e API docs revisados;
- [ ] limitations documentadas;
- [ ] changelog;
- [ ] versão semver;
- [ ] licença;
- [ ] dry-run de publicação.

Não publicar automaticamente sem instrução do mantenedor. O agente pode preparar o pacote e relatar o comando de publicação.

## 8.10. Entregáveis

- suíte unitária e browser;
- galeria de examples;
- screenshots;
- README e API docs;
- package pronto para consumo;
- relatório final do MVP;
- lista de limitações e ideias para próxima versão.

## 8.11. Critérios de aceite

- [ ] Cenários essenciais estão cobertos por testes reais no browser.
- [ ] Examples demonstram casos simples e compostos.
- [ ] O pacote funciona instalado fora do monorepo.
- [ ] Tipos TS são utilizáveis e completos.
- [ ] Documentação explica arquitetura, uso e limitações.
- [ ] Não há vazamento de texto/valores do conteúdo para SVG/IR.
- [ ] Build final e smoke test passam.
