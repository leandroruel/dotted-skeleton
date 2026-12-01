# blueprint-skeleton

[![CI](https://github.com/leandroruel/dotted-skeleton/actions/workflows/ci.yml/badge.svg)](https://github.com/leandroruel/dotted-skeleton/actions/workflows/ci.yml)

DOM-driven dotted "blueprint" skeletons for React.

`blueprint-skeleton` measures the real, already-rendered DOM of your component and
draws a decorative SVG overlay from its geometry. Your component stays mounted the
whole time, so state, effects, scroll position, focus and layout survive the loading
cycle.

- No React internals (`__reactFiber`, etc.) are inspected.
- No text or form values are copied into the IR or the SVG.
- Pure SVG renderer, no canvas, no images.
- Deterministic output and a hard primitive/dot budget.
- Respects `prefers-reduced-motion`, `inert`, ARIA and SSR.

## Install

```bash
pnpm add blueprint-skeleton
```

`react` and `react-dom` (>= 18) are peer dependencies.

```tsx
import { BlueprintSkeleton } from "blueprint-skeleton";
import "blueprint-skeleton/styles.css";
```

The CSS file is optional for rendering, but it provides the keyframes, reduced-motion
rules and a few defensive defaults.

## Quick start

```tsx
<BlueprintSkeleton loading={loading}>
  <ProductCard product={product} />
</BlueprintSkeleton>
```

The wrapper adds one host element with `position: relative`. While `loading` is true:

- the content layer stays mounted and keeps its layout, but becomes
  `visibility: hidden`, `aria-hidden` and `inert`;
- an SVG overlay is measured from the same geometry and drawn above it;
- a polite `role="status"` announces the optional `loadingLabel`;
- the overlay ignores pointer events and is hidden from assistive technology.

When `loading` becomes false the content is restored and the overlay is removed.

## How it works

```
DOM Analyzer -> Blueprint IR -> Generator -> SVG Renderer
                                     \-> Animation timeline
React adapter (BlueprintSkeleton / useBlueprint)
```

1. **Analyzer** walks the real DOM with `TreeWalker`, reads public computed styles,
   `getBoundingClientRect()` and `Range.getClientRects()` for line boxes. It never
   reads React internals.
2. **IR** is a serialisable tree of nodes with geometry, kind, text-line boxes and
   style flags. Invisible layout-only nodes are dropped and visible descendants are
   re-parented.
3. **Generator** turns the IR into ordered primitives: dotted paths, corner anchors,
   clipped dot grids, measured text lines and optional background grids. A budget
   grows spacing (never shrinks it) when limits would be exceeded.
4. **SVG renderer** maps primitives to plain SVG. Outlines use
   `stroke-dasharray="0 spacing"` with round caps, which produces dots with very few
   DOM nodes.
5. **Animation engine** builds a deterministic, phase-aware timeline. The React
   adapter owns RAF/clock state; the core is pure.

## API

### `<BlueprintSkeleton />`

```tsx
type BlueprintSkeletonProps = {
  loading: boolean;
  children?: React.ReactNode;
  options?: BlueprintOptions;
  as?: React.ElementType;
  className?: string;
  style?: React.CSSProperties;
  loadingLabel?: string; // default: "Loading content"
  observeMutations?: boolean; // default: true
  onError?: (error: Error) => void;
};
```

- `loading` is explicit. The library never infers loading from missing content.
- `children` can be one element, several elements or a fragment. No `forwardRef` is
  required on the child component.
- `as` changes the wrapper element. If you pass a custom component, it must accept a
  `ref` to a DOM element.
- `style` is merged onto the wrapper; pass `position: "static"` only if you provide
  another positioning context explicitly.
- Wrapper defaults are deliberately small: `position: relative; minWidth: 0`. No
  fixed height and no `display` override.
- `observeMutations={false}` disables re-analysis on DOM changes while loading.
- `onError` receives analyzer/generator failures. The component keeps the last
  snapshot and never throws during React render.

### `useBlueprint(options)`

Advanced integration without an extra wrapper. The consumer owns the root element:

```tsx
function Card({ loading }: { loading: boolean }) {
  const { ref, overlay, status } = useBlueprint({ loading });

  return (
    <article ref={ref} className="card" style={{ position: "relative" }}>
      <div
        aria-hidden={loading || undefined}
        style={loading ? { visibility: "hidden" } : undefined}
      >
        <CardContent />
      </div>
      {overlay}
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
    </article>
  );
}
```

```ts
type UseBlueprintOptions = {
  loading: boolean;
  options?: BlueprintOptions;
  observeMutations?: boolean;
  onError?: (error: Error) => void;
};

type UseBlueprintResult<T extends HTMLElement = HTMLElement> = {
  ref: React.RefCallback<T>;
  overlay: React.ReactNode;
  status: "idle" | "measuring" | "building" | "complete" | "revealing";
};
```

The hook does **not** modify your root's styles. Add `position: relative` yourself and
hide your content while loading. The hook measures hidden (`visibility: hidden`)
content on purpose; `display: none` and `[hidden]` subtrees are still excluded.

## Options

All visual options are optional. Invalid numeric values are clamped to safe defaults;
run `validateOptions(options)` if you want human-readable warnings.

| Option | Default | Description |
|---|---:|---|
| `dotSpacing` | `7` | Base grid spacing in CSS pixels. |
| `dotRadius` | `1.15` | Grid dot radius. |
| `borderSpacing` | `5` | Spacing between outline dots. |
| `cornerRadius` | `2.2` | Radius of corner anchor dots. |
| `cornerMarkers` | `true` | Draw corner anchors on outlined boxes. |
| `backgroundGrid` | `false` | Add a subtle full-root background grid. |
| `color` | `"currentColor"` | Main outline/text colour. |
| `mutedColor` | `"currentColor"` | Grid/background dots. |
| `accentColor` | `"currentColor"` | Corner anchors. |
| `opacity` | `0.78` | Overlay opacity (`0..1`). |
| `maxDots` | `8000` | Per-instance dot budget. |
| `maxPrimitives` | `1500` | Per-instance primitive budget. |
| `animation.enabled` | `true` | Enable the reveal timeline. |
| `animation.durationMs` | `900` | Soft total duration target. |
| `animation.sequence` | `"top-down"` | `top-down`, `left-right`, `center-out`, `random`. |
| `animation.staggerMs` | `8` | Delay between primitives. |
| `animation.phaseDelayMs` | `24` | Extra delay between outline/structure/content phases. |
| `animation.seed` | `1` | Deterministic seed for `random`. |
| `animation.reveal.enabled` | `false` | Keep the overlay briefly after loading ends. |
| `animation.reveal.durationMs` | `260` | Reveal duration. |
| `animation.reveal.mode` | `"fade"` | `fade` or `blueprint-to-content`. |

`currentColor` inherits from the surrounding CSS, so the simplest theming is to set
`color` on an ancestor. For explicit themes:

```tsx
<BlueprintSkeleton
  loading={loading}
  options={{ color: "#4f8cff", mutedColor: "#9bb8e8", accentColor: "#ff9f43" }}
>
  <Card />
</BlueprintSkeleton>
```

Geometry changes (`dotSpacing`, `cornerMarkers`, budgets, `backgroundGrid`) trigger a
new measurement. Colour-only and animation-only changes reuse the last snapshot.

## Annotations

Use `data-blueprint` to override classification. `ignore` always wins, then the
explicit annotation, then native semantics, then conservative heuristics.

```tsx
<div data-blueprint="ignore">Decorative layer</div>
<div data-blueprint="container">Panel</div>
<div data-blueprint="image">Custom image box</div>
<div data-blueprint="button">Non-semantic button</div>
<div data-blueprint="input">Custom field</div>
<div data-blueprint="avatar">Circular avatar</div>
<p data-blueprint="text">Text block</p>
<div data-blueprint="generic">Fallback geometry</div>
```

Known values: `ignore`, `container`, `text`, `image`, `button`, `input`, `avatar`,
`generic`.

## Animation

Each primitive gets `animationDelay`/`animationDuration` from the timeline. The overlay
class names are `.bp-anim-fade` for paths/lines/regions and `.bp-anim-dot` for dots.
They rely on the keyframes in `blueprint-skeleton/styles.css`.

- Timeline ordering is phase-first (`outline -> structure -> content`) and then
  geographic.
- The same options and seed always produce the same timeline.
- If the requested choreography would exceed `durationMs`, stagger and phase gaps are
  scaled down together.
- `prefers-reduced-motion: reduce` disables animation by default. The server and the
  first client render assume motion is allowed so hydration markup matches; the real
  preference is applied in an effect.

## Observers, SSR and cleanup

- `ResizeObserver` watches the root while loading and regenerates on size changes.
- `MutationObserver` observes the root with `childList`, `subtree` and
  `characterData` (not attributes by default). Mutations inside
  `[data-blueprint="ignore"]` — including the overlay itself — are ignored.
- Updates are batched in one `requestAnimationFrame` per instance.
- `document.fonts.ready` triggers a re-measure when fonts are still loading.
- All observers, RAF handles and timers are disconnected on loading end and unmount.
- The controller is reusable, so React Strict Mode's mount → cleanup → mount cycle
  does not leak or break it.
- SSR renders the content layer and status only; no overlay is generated on the server.
  No browser API is touched at module scope.

## Accessibility

- The real content is `aria-hidden` and `inert` while hidden, so invisible buttons do
  not receive focus.
- A polite `role="status"` announces `loadingLabel`; it is not re-announced on every
  re-analysis.
- The SVG is `aria-hidden="true"`, `focusable="false"` and `pointer-events: none`.
- Dot patterns never rely on colour alone for meaning; the status text communicates
  loading.

## Performance and limits

Defaults cap an instance at 8,000 dots and 1,500 primitives. When a candidate does not
fit, the generator increases spacing (making the pattern sparser) and marks the result
as `simplified`; it never silently exceeds the budget. Outlines and text are drawn with
dash patterns rather than one `<circle>` per dot.

If you render many large skeletons on one page:

1. keep `observeMutations` off for stable content;
2. reduce `maxDots`/`maxPrimitives`;
3. prefer `useBlueprint` for roots that already exist;
4. raise `dotSpacing` for very large areas.

## Troubleshooting

**Nothing appears while loading.** The root or wrapper has zero width/height, or a
parent is `display: none`. Check that the component has a real layout box.

**The host changes my layout.** The wrapper is a real element. Use `as` or the
`useBlueprint` hook to attach to an existing root. The hook requires
`position: relative` on that root.

**A decorative layer shows up as dots.** Add `data-blueprint="ignore"` to it.

**My custom element is classified oddly.** Force a type with
`data-blueprint="image"`, `"avatar"`, `"container"`, etc.

**Text lines look wrong in a custom font.** Make sure fonts are loaded; the controller
listens to `document.fonts.ready` when the font set is still loading.

**SSR/hydration warning.** The library does not read `window` during render. If you use
`useBlueprint`, keep the root markup identical on server and client; the overlay is
client-only.

## Browser support

Tested through the Vitest/jsdom integration suite. The runtime relies on modern
APIs: `ResizeObserver`, `MutationObserver`, `Range.getClientRects`,
`Element.getBoundingClientRect`, SVG `clipPath` and CSS `stroke-dasharray`. Missing
`ResizeObserver`/`MutationObserver` degrade to the initial snapshot. `inert` is
progressive enhancement; `visibility: hidden` already removes the content from
hit-testing.

No polyfills are bundled.

## Privacy

The library performs no network requests, sends no telemetry and stores no text or form
values. The IR contains geometry, classifications and style flags only. Debugging
diagnostics contain tag names and node ids, never user content.

## Examples

```bash
pnpm dev            # examples/ gallery
pnpm build:examples
```

The gallery covers a basic card, responsive layout, form, profile/avatar, dashboard,
the advanced hook and `data-blueprint` annotations. Use `?loading=false` and
`?theme=dark` to preview the revealed and dark states directly.

## Development

```bash
pnpm typecheck
pnpm test
pnpm build
```

Contributions are welcome; see [CONTRIBUTING.md](./CONTRIBUTING.md).

## Limitations

- The visual language is intentionally a dotted blueprint; it is not a pixel-perfect
  clone of the content.
- Rounded clipping for internal dot grids is approximated with SVG paths; nested
  non-rectangular clipping is not modelled.
- Cross-origin images and external fonts can change layout after the first snapshot;
  the font listener covers fonts, while images with intrinsic sizing should have CSS
  dimensions for stable measurement.
- Browser screenshot/visual-regression tests are not part of this MVP; jsdom tests
  validate structure and lifecycle, not aesthetics.

## License

MIT
