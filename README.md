# @tscircuit/pcb-stackup-viewer

Repository scaffold for a React viewer for PCB stackups in Circuit JSON.
The viewer is not implemented yet, and `lib/index.ts` has no public exports.

## Development

```sh
bun install
bun run start
```

Open the Cosmos URL printed in the terminal and select **hello-world**.

```sh
bun run typecheck
bun run format:check
bun run test
bun run build:site
```

There are no tests yet. The test command allows an empty suite during initialization.
Future viewer tests should use simple Circuit JSON fixtures without CAD converters
or imported board repositories.

## Package structure

- `lib/`: source-only library entrypoint, following `drawing-viewer`.
- `pages/`: Cosmos examples with a placeholder page.
- `tests/fixtures/`: reserved for small Circuit JSON test fixtures.
- `src/`: Vite entrypoint for the placeholder page.

React is a peer dependency. Circuit JSON and `circuit-to-svg` are installed for the
future viewer implementation. No CAD converter dependencies or board assets are
included.

The package points directly to `lib/index.ts` and packages only `lib/`; consumers
will need a TypeScript/TSX-aware runtime or bundler such as Bun or Vite. There is no
library build step. `build:site` exports the Cosmos site. Bun lockfiles are disabled
in `bunfig.toml` and ignored by Git.

`publishConfig` targets GitHub Packages. CI and release workflows are not included
in this initialization.

## References

- [Repository bootstrapping handbook](https://github.com/tscircuit/handbook/blob/main/guides/bootstrapping-repos.md)
- [Code guidelines](https://github.com/tscircuit/handbook/blob/main/guides/code.md)
- [Drawing Viewer](https://github.com/tscircuit/drawing-viewer)
