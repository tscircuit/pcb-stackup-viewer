import { PcbStackupViewer } from "lib"
import { multipleBoardsCircuitJson } from "tests/fixtures/stackup-circuits"

export default function MultipleBoardsPage() {
  return <PcbStackupViewer circuitJson={multipleBoardsCircuitJson} />
}
