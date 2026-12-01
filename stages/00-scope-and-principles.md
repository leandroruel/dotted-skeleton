# Etapa 0 — Escopo, especificação e baseline

[← Voltar ao plano principal](../plan.md)

## Objetivo

Transformar a ideia em um contrato de comportamento verificável antes de implementar. Esta etapa evita que o agente construa um skeleton genérico ou tente resolver inferência visual universal cedo demais.

## 0.1. Produto que estamos construindo

A biblioteca recebe um componente React já renderizado, mede sua estrutura visual e cria uma representação alternativa com estética blueprint:

- grid de pontos com espaçamento configurável;
- contornos tracejados/pontilhados;
- pontos maiores nos cantos e pontos de ancoragem;
- texto representado por linhas de pontos cuja largura corresponde às linhas reais do texto;
- imagens representadas por regiões delimitadas, com grid interno opcional;
- botões e inputs representados como controles reconhecíveis;
- animação que desenha o componente gradualmente;
- reveal do conteúdo real quando o carregamento termina.

A biblioteca não deve exigir `CardSkeleton`, `ProfileSkeleton` etc. escritos manualmente para cada componente. A personalização manual é uma saída para casos não inferíveis, não o caminho principal.

## 0.2. Caso de uso de referência

```tsx
function Screen() {
  const [loading, setLoading] = useState(true);

  return (
    <BlueprintSkeleton loading={loading}>
      <article className="product-card">
        <img src="/product.jpg" alt="Produto" />
        <div>
          <h2>Produto de exemplo</h2>
          <p>Descrição do produto com texto suficiente para quebrar em linhas.</p>
          <button type="button">Comprar</button>
        </div>
      </article>
    </BlueprintSkeleton>
  );
}
```

A árvore de componentes deve ser montada apenas uma vez. A implementação não deve chamar o componente como função nem tentar extrair seu conteúdo dos objetos React.

## 0.3. Comportamento durante loading

Quando `loading=true`:

1. o conteúdo permanece montado;
2. o tamanho e o fluxo do layout devem ser mantidos;
3. o conteúdo é ocultado visualmente, sem `display:none`;
4. os descendentes não devem receber interação de usuário;
5. o overlay é posicionado sobre a área observada;
6. o Analyzer obtém geometria e atualiza o blueprint quando necessário;
7. leitores de tela recebem uma indicação concisa de loading, sem anunciar cada elemento do DOM original.

Quando `loading=false`:

1. o overlay deixa de interceptar eventos e é removido ou desmontado;
2. o conteúdo real volta a ficar visível;
3. `inert`/`aria-hidden` são removidos;
4. observers, timers, animation frames e listeners são limpos quando não forem mais necessários.

Não usar `display:none` no conteúdo original enquanto mede, pois isso remove as dimensões necessárias. `visibility:hidden` preserva layout, mas é preciso gerenciar acessibilidade e interação separadamente.

## 0.4. Princípios visuais

### Geometria

- O contorno de um container deve refletir sua caixa real.
- `border-radius` deve ser preservado quando mensurável.
- O grid interno deve ser recortado pela região apropriada, sem vazar para fora do elemento.
- Texto deve usar os retângulos reais de cada linha, não uma estimativa baseada no número de caracteres.
- Imagens devem respeitar proporção e caixa renderizada.
- Elementos não visíveis ou sem área útil devem ser ignorados.

### Dots

- `dotSpacing` determina densidade e deve ser consistente dentro de um mesmo estilo.
- `dotRadius` controla o tamanho base.
- Pontos de canto podem ter raio/opacidade maiores.
- A geração deve ter limites máximos de pontos e primitivas.
- A mesma configuração deve produzir o mesmo desenho.

### Cores

O default deve funcionar em fundo claro e escuro. Não assumir que a cor do texto será a cor dos dots. Preferir tokens semânticos do tema, com herança de `currentColor` ou custom properties. Incluir `color`, `mutedColor`, `accentColor` opcionais.

### Movimento

A animação deve parecer uma construção técnica, não um shimmer. O default recomendado:

1. contorno e pontos de ancoragem;
2. formas de imagem/containers;
3. conteúdo textual e controles;
4. estado de espera sutil após o desenho terminar.

Ao terminar o desenho e o loading continuar, não reiniciar continuamente a animação. Manter o blueprint estável ou executar um pulso discreto configurável.

## 0.5. Matriz de escopo

| Categoria | MVP | Fora do MVP |
|---|---|---|
| Containers | div/article/section e caixas comuns | semântica visual arbitrária perfeita |
| Layout | block, flex, grid já resolvidos pelo browser | reconstrução do algoritmo de layout CSS |
| Texto | nós de texto e linhas reais via Range | semântica de ícones de fonte e texto em Canvas |
| Imagem | img e elementos com caixa identificável | análise do conteúdo da imagem |
| Controles | button, input, textarea, select | widgets de terceiros complexos |
| SVG | overlay SVG | renderer Canvas/WebGL |
| Pseudo-elementos | ignorar no MVP ou suporte experimental | reconstrução completa de `::before/::after` |
| Portals | fora da raiz não incluídos por padrão | descoberta universal de portais |
| Shadow DOM | shadow roots abertos como extensão futura | roots fechados |
| SSR | fallback + análise após hidratação | geometria exata no servidor |

## 0.6. Limitações explícitas

O agente deve documentar que:

- o DOM revela o layout final, não a intenção semântica de cada `div`;
- pseudo-elementos não aparecem como nós comuns em `TreeWalker`;
- Canvas/WebGL não expõem seus elementos internos ao DOM;
- elementos em portais podem estar fora do root observado;
- CSS transforms, zoom, escrita vertical e layouts complexos exigem tratamento ou degradação documentada;
- uma medição depende de fonts e imagens terem dimensões estáveis naquele momento;
- a biblioteca não pode saber qual conteúdo futuro será renderizado em branches condicionais que ainda não existem.

## 0.7. Entregáveis

- Documento de comportamento (este arquivo pode ser incorporado à documentação do projeto).
- Matriz de elementos suportados.
- Lista de limitações do MVP.
- Fixtures visuais de referência: card simples, card com imagem, card responsivo, formulário, dashboard com grid.
- Decisão sobre nome do pacote e stack após inspeção do repositório.

## 0.8. Critérios de aceite

- [ ] O agente consegue explicar o fluxo completo sem depender de React Fiber.
- [ ] O escopo MVP está separado de extensões futuras.
- [ ] O comportamento de loading não desmonta o componente.
- [ ] A estratégia de ocultar conteúdo preserva geometria e bloqueia interação.
- [ ] Foram definidos ao menos cinco exemplos para validar o resultado visual.
- [ ] As limitações de Canvas, pseudo-elementos, portals e SSR foram registradas.

## 0.9. Não fazer nesta etapa

- Não criar a API pública completa.
- Não implementar animações.
- Não tentar cobrir todos os elementos HTML.
- Não escolher uma solução baseada em internals do React.
- Não começar por skeletons manuais com tamanho fixo.
