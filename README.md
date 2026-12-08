# @tscircuit/pcb-stackup-viewer

React viewer for physical PCB stackups in Circuit JSON, using `circuit-to-svg`.

```tsx
import { PcbStackupViewer } from "@tscircuit/pcb-stackup-viewer"

<PcbStackupViewer
  circuitJson={circuitJson}
  containerStyle={{ height: 600 }}
/>
```

Requires `pcb_board` and `pcb_stackup` records. Drag to pan, scroll to zoom,
and use **Fit** to show the stackup. Switch mm/mil or select a layer or via
for its properties. Pass `pcbBoardId` to select a specific board.

Install the peer dependencies in the host: React, `circuit-json`, and
`circuit-to-svg` (0.0.477 or newer).

## Preview and review

The preview is the Cosmos example gallery, following
[schematic-viewer](https://github.com/tscircuit/schematic-viewer/blob/main/package.json)
and [assembly-viewer](https://github.com/tscircuit/assembly-viewer/blob/main/package.json).
Open **Preview** in the Vercel bot's PR comment or the Vercel deployment check.

In the gallery, expand **pages** and try:

- **four-layer**: select copper, core/prepreg, and solder mask rows; inspect
  through, blind, and buried vias. Switch mm/mil, pan, zoom, and use Fit.
- **multiple-boards**: switch boards and check that layers, vias, and selection
  belong to the active board.
- **embedded**: check two viewers at different sizes with independent controls.
- **missing-stackup**: check the empty state for a board without physical layer
  construction.

For local review, check out the PR branch, run `bun install` and `bun start`,
then open the URL printed by Cosmos and select the same examples.

Vercel setup: import this repository into the tscircuit team once to enable
automatic PR previews. The tracked `vercel.json` runs `bun run vercel-build`
and serves `cosmos-export`; no custom workflow or routing rules are needed.
Until the repository is connected, use the local preview above.

## Development

```sh
bun install
bun start
bun test
bun run typecheck
bun run format:check
bun run build:site
```

Examples and tests use small illustrative Circuit JSON fixtures.
