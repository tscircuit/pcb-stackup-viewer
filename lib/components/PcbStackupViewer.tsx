import type { CircuitJson, PcbBoard, PcbStackup } from "circuit-json"
import { convertCircuitJsonToPcbStackupSvg } from "circuit-to-svg"
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react"
import { formatThickness } from "../utils/format-thickness"
import type { StackupSelection } from "../utils/stackup-selection"
import { StackupProperties } from "./StackupProperties"
import { StackupViewport } from "./StackupViewport"
import { controlStyle, toolbarStyle } from "./viewer-styles"

export interface PcbStackupViewerProps {
  circuitJson: CircuitJson
  /** Select a specific board. Otherwise the viewer starts with the first board. */
  pcbBoardId?: string
  containerStyle?: CSSProperties
  className?: string
}

export const PcbStackupViewer = ({
  circuitJson,
  pcbBoardId,
  containerStyle,
  className,
}: PcbStackupViewerProps) => {
  const [selectedPcbBoardId, setSelectedPcbBoardId] = useState<string>()
  const pcbBoards = circuitJson.filter(
    (element) => element.type === "pcb_board",
  )
  const pcbBoard =
    pcbBoardId === undefined
      ? (pcbBoards.find((board) => board.pcb_board_id === selectedPcbBoardId) ??
        pcbBoards[0])
      : pcbBoards.find((board) => board.pcb_board_id === pcbBoardId)
  const pcbStackup = circuitJson.find(
    (element): element is PcbStackup =>
      element.type === "pcb_stackup" &&
      element.pcb_board_id === pcbBoard?.pcb_board_id,
  )
  const activePcbBoardId = pcbBoard?.pcb_board_id
  useEffect(() => {
    if (pcbBoardId === undefined) setSelectedPcbBoardId(activePcbBoardId)
  }, [activePcbBoardId, pcbBoardId])

  const heading = (
    <>
      <strong>PCB stackup</strong>
      {pcbBoardId === undefined && pcbBoards.length > 1 ? (
        <label>
          Board{" "}
          <select
            aria-label="Board"
            style={controlStyle}
            value={pcbBoard?.pcb_board_id}
            onChange={(event) => setSelectedPcbBoardId(event.target.value)}
          >
            {pcbBoards.map((board) => (
              <option key={board.pcb_board_id} value={board.pcb_board_id}>
                {board.pcb_board_id}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </>
  )

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        boxSizing: "border-box",
        overflow: "hidden",
        background: "#e8e8ea",
        color: "#334155",
        font: "13px system-ui, sans-serif",
        ...containerStyle,
      }}
    >
      {!pcbBoard || !pcbStackup ? (
        <header style={toolbarStyle}>{heading}</header>
      ) : null}
      {!pcbBoard ? (
        <p
          role={pcbBoardId === undefined ? "status" : "alert"}
          style={{ padding: 16 }}
        >
          {pcbBoardId === undefined
            ? "No PCB board in this circuit."
            : `PCB board '${pcbBoardId}' not found.`}
        </p>
      ) : !pcbStackup ? (
        <p role="status" style={{ padding: 16 }}>
          No physical stackup available for this board. Supply a pcb_stackup
          record with its layer construction.
        </p>
      ) : (
        <BoardStackup
          key={`${pcbBoard.pcb_board_id}:${pcbStackup.pcb_stackup_id}`}
          circuitJson={circuitJson}
          pcbBoard={pcbBoard}
          pcbStackup={pcbStackup}
          heading={heading}
        />
      )}
    </div>
  )
}

const BoardStackup = ({
  circuitJson,
  pcbBoard,
  pcbStackup,
  heading,
}: {
  circuitJson: CircuitJson
  pcbBoard: PcbBoard
  pcbStackup: PcbStackup
  heading: ReactNode
}) => {
  const [units, setUnits] = useState<"mm" | "mil">("mm")
  const [inspection, setInspection] = useState<{
    circuitJson: CircuitJson
    selection: StackupSelection
  } | null>(null)
  // A new document must never pass a stale layer index or via ID to the renderer.
  const selection =
    inspection?.circuitJson === circuitJson ? inspection.selection : null
  const renderedStackup = useMemo(() => {
    try {
      return {
        svg: convertCircuitJsonToPcbStackupSvg(circuitJson, {
          pcbBoardId: pcbBoard.pcb_board_id,
          units,
          selectedLayerIndex:
            selection && "layerIndex" in selection
              ? selection.layerIndex
              : undefined,
          selectedPcbViaId:
            selection && "pcb_via_ids" in selection
              ? selection.pcb_via_ids[0]
              : undefined,
        }),
      }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  }, [circuitJson, pcbBoard.pcb_board_id, units, selection])
  const layers = Array.isArray(pcbStackup.layers) ? pcbStackup.layers : []
  const copperLayerCount = layers.filter(
    (layer) => layer?.layer_type === "copper",
  ).length
  const totalThicknessMm = layers.length
    ? layers.reduce<number | undefined>(
        (sum, layer) =>
          sum === undefined ||
          typeof layer?.thickness !== "number" ||
          !Number.isFinite(layer.thickness)
            ? undefined
            : sum + layer.thickness,
        0,
      )
    : undefined

  return (
    <>
      <header style={toolbarStyle}>
        {heading}
        <span style={{ flex: 1 }}>
          {copperLayerCount} copper layers ·{" "}
          {formatThickness({ thicknessMm: totalThicknessMm, units })}
        </span>
        <div
          role="group"
          aria-label="Thickness units"
          style={{ display: "flex", gap: 4 }}
        >
          {(["mm", "mil"] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              aria-pressed={units === unit}
              onClick={() => setUnits(unit)}
              style={{
                ...controlStyle,
                ...(units === unit
                  ? {
                      background: "#eaf2ff",
                      borderColor: "#2a7fff",
                      color: "#1e5bb5",
                    }
                  : {}),
              }}
            >
              {unit}
            </button>
          ))}
        </div>
      </header>
      {renderedStackup.error !== undefined ? (
        <p role="alert" style={{ padding: 16 }}>
          Unable to render stackup: {renderedStackup.error}
        </p>
      ) : (
        <>
          <StackupViewport
            svg={renderedStackup.svg}
            onSelect={(selection) => setInspection({ circuitJson, selection })}
          />
          <StackupProperties
            pcbStackup={pcbStackup}
            selection={selection}
            units={units}
            onClear={() => setInspection(null)}
          />
        </>
      )}
    </>
  )
}
