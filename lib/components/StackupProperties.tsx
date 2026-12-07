import type { PcbStackup } from "circuit-json"
import { formatThickness } from "../utils/format-thickness"
import type { StackupSelection } from "../utils/stackup-selection"
import { controlStyle } from "./viewer-styles"

export const StackupProperties = ({
  pcbStackup,
  selection,
  units,
  onClear,
}: {
  pcbStackup: PcbStackup
  selection: StackupSelection
  units: "mm" | "mil"
  onClear: () => void
}) => {
  const properties: [string, string][] = []
  let heading = "Inspect a layer or via"
  if (selection && "layerIndex" in selection) {
    const layer = pcbStackup.layers[selection.layerIndex]
    heading = `Layer ${selection.layerIndex + 1}`
    if (layer) {
      properties.push(["Type", layer.layer_type])
      if (layer.layer_type === "copper") properties.push(["Layer", layer.layer])
      else if (layer.layer_type === "dielectric") {
        properties.push(["Material", layer.material_name ?? "Unknown"])
        if (layer.dielectric_type)
          properties.push(["Construction", layer.dielectric_type])
      }
      if (
        layer.layer_type !== "copper" &&
        layer.relative_permittivity !== undefined
      ) {
        properties.push([
          "Relative permittivity",
          String(layer.relative_permittivity),
        ])
      }
      properties.push([
        "Thickness",
        formatThickness({ thicknessMm: layer.thickness, units }),
      ])
    }
  } else if (selection) {
    heading = "Via span"
    properties.push(
      ["Type", selection.via_kind],
      ["Span", `${selection.from_layer} → ${selection.to_layer}`],
      ["Vias", String(selection.pcb_via_ids.length)],
      ["Via IDs", selection.pcb_via_ids.join(", ")],
    )
  }

  return (
    <aside
      aria-label="Stackup properties"
      style={{
        height: 88,
        flexShrink: 0,
        overflowY: "auto",
        boxSizing: "border-box",
        padding: "12px 14px",
        background: "white",
        borderTop: "1px solid #d6d9dd",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 16,
      }}
    >
      <strong>{heading}</strong>
      {selection ? (
        <>
          <dl
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px 20px",
              margin: 0,
              flex: 1,
            }}
          >
            {properties.map(([label, text]) => (
              <div key={label} style={{ minWidth: 0 }}>
                <dt style={{ color: "#64748b", fontSize: 11, marginBottom: 3 }}>
                  {label}
                </dt>
                <dd
                  style={{
                    margin: 0,
                    fontFamily: "ui-monospace, monospace",
                    overflowWrap: "anywhere",
                  }}
                >
                  {text}
                </dd>
              </div>
            ))}
          </dl>
          <button type="button" onClick={onClear} style={controlStyle}>
            Clear selection
          </button>
        </>
      ) : (
        <span style={{ color: "#64748b" }}>
          Select the cross-section or a table row.
        </span>
      )}
    </aside>
  )
}
