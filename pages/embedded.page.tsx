import { PcbStackupViewer } from "lib"
import {
  fourLayerCircuitJson,
  twoLayerCircuitJson,
} from "tests/fixtures/stackup-circuits"

export default function EmbeddedPage() {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 16,
        padding: 16,
        background: "#f6f7f8",
      }}
    >
      <PcbStackupViewer
        circuitJson={fourLayerCircuitJson}
        containerStyle={{ width: 640, maxWidth: "100%", height: 560 }}
      />
      <PcbStackupViewer
        circuitJson={twoLayerCircuitJson}
        containerStyle={{ width: 360, maxWidth: "100%", height: 400 }}
      />
    </div>
  )
}
