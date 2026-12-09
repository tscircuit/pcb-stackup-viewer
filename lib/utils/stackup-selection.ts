export type StackupSelection =
  | { layerIndex: number }
  | {
      pcb_via_ids: string[]
      from_layer: string
      to_layer: string
      via_kind: string
    }
  | null

export const getStackupSelection = (
  target: EventTarget | null,
): StackupSelection => {
  if (!(target instanceof Element)) return null
  const viaSpan = target.closest("[data-pcb-via-ids]")
  if (viaSpan) {
    return {
      pcb_via_ids: JSON.parse(viaSpan.getAttribute("data-pcb-via-ids") ?? "[]"),
      from_layer: viaSpan.getAttribute("data-from-layer") ?? "",
      to_layer: viaSpan.getAttribute("data-to-layer") ?? "",
      via_kind: viaSpan.getAttribute("data-via-kind") ?? "",
    }
  }
  const layer = target.closest("[data-stackup-layer-index]")
  return layer
    ? { layerIndex: Number(layer.getAttribute("data-stackup-layer-index")) }
    : null
}

/** Add keyboard interaction to the renderer's stable layer and via metadata. */
export const enableStackupKeyboardSelection = (drawing: HTMLDivElement) => {
  drawing.querySelector("svg")?.setAttribute("role", "group")
  for (const element of Array.from(
    drawing.querySelectorAll("[data-stackup-layer-index], [data-pcb-via-ids]"),
  )) {
    element.setAttribute("role", "button")
    element.setAttribute("tabindex", "0")
    element.setAttribute(
      "aria-pressed",
      String(
        element
          .querySelector(".stackup-layer-highlight, .stackup-via-highlight")
          ?.getAttribute("opacity") === "1",
      ),
    )
    element.setAttribute(
      "aria-label",
      element.querySelector("title")?.textContent ?? "Inspect stackup",
    )
  }
}

export const focusStackupSelection = ({
  drawing,
  selection,
}: {
  drawing: HTMLDivElement
  selection: NonNullable<StackupSelection>
}) => {
  for (const element of Array.from(
    drawing.querySelectorAll<SVGElement>(
      "[data-stackup-layer-index], [data-pcb-via-ids]",
    ),
  )) {
    const candidate = getStackupSelection(element)
    if (
      candidate &&
      (("layerIndex" in candidate &&
        "layerIndex" in selection &&
        candidate.layerIndex === selection.layerIndex) ||
        ("pcb_via_ids" in candidate &&
          "pcb_via_ids" in selection &&
          candidate.pcb_via_ids[0] === selection.pcb_via_ids[0]))
    ) {
      element.focus()
      return
    }
  }
}
