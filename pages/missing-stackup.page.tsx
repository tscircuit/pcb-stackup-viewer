import { PcbStackupViewer } from "lib"
import { fourLayerCircuitJson } from "tests/fixtures/stackup-circuits"

export default function MissingStackupPage() {
  return (
    <PcbStackupViewer
      circuitJson={fourLayerCircuitJson.filter(
        (element) => element.type !== "pcb_stackup",
      )}
    />
  )
}
