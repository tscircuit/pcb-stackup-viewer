import { PcbStackupViewer } from "lib"
import { fourLayerCircuitJson } from "tests/fixtures/stackup-circuits"

export default function FourLayerPage() {
  return <PcbStackupViewer circuitJson={fourLayerCircuitJson} />
}
