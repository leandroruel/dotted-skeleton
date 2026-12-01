# Contributing

Thanks for taking the time to improve `blueprint-skeleton`.

## Development setup

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm dev
```

The example gallery runs from `examples/`. Use `?loading=false` and `?theme=dark`
to preview the revealed and dark states.

## Pull requests

- Keep the public API small; discuss new options in an issue first.
- Add tests for behavior changes. Layout-sensitive changes should also be checked in
  the example gallery in a real browser.
- Never copy DOM text or form values into the IR, SVG, diagnostics or logs.
- Keep the core layers separated: Analyzer, IR, Generator, Renderer, Animation and the
  React adapter.
- Run `pnpm typecheck && pnpm test && pnpm build` before opening a PR.

## Reporting bugs

Include a minimal reproduction, browser version, React version, and whether the issue
happens in the basic wrapper or the `useBlueprint` hook. Please avoid pasting private
content; a structural DOM reproduction is usually enough.

## License

By contributing you agree that your changes are released under the MIT License.
