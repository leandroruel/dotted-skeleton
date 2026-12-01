# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
semantic versioning.

## [0.1.0] - 2026-12-01

### Added

- `BlueprintSkeleton` wrapper with continuous child mounting, hidden/inert content
  layer, decorative SVG overlay and polite loading status.
- `useBlueprint` advanced hook for attaching the analyzer to an existing root.
- DOM Analyzer using `TreeWalker`, computed styles, `getBoundingClientRect` and
  `Range.getClientRects`; no React internals and no stored text.
- DOM-free Blueprint IR, deterministic generator, dot-grid budget and simplified output.
- Pure SVG renderer with dotted outlines, corner anchors, clipped regions and unique
  clip ids.
- Deterministic phase-aware animation timeline, reduced-motion support and optional
  reveal.
- Resize/Mutation observers, RAF batching, font-ready re-measurement, Strict Mode-safe
  cleanup and SSR-safe rendering.
- `data-blueprint` annotations: `ignore`, `container`, `text`, `image`, `button`,
  `input`, `avatar`, `generic`.
- Examples gallery and initial documentation.
