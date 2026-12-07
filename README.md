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
