import { afterEach, expect, test } from "bun:test"
import * as publicApi from "@tscircuit/pcb-stackup-viewer"
import { any_circuit_element, type CircuitJson } from "circuit-json"
import { JSDOM } from "jsdom"
import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { PcbStackupViewer } from "../lib"
import {
  fourLayerCircuitJson,
  multipleBoardsCircuitJson,
  twoLayerCircuitJson,
} from "./fixtures/stackup-circuits"

class TestResizeObserver {
  constructor(private callback: () => void) {}
  observe() {
    this.callback()
  }
  disconnect() {}
}

const cleanups: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

const createViewerDom = () => {
  const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost" })
  const previousGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    Element: globalThis.Element,
    ResizeObserver: globalThis.ResizeObserver,
    IS_REACT_ACT_ENVIRONMENT: Reflect.get(
      globalThis,
      "IS_REACT_ACT_ENVIRONMENT",
    ),
  }
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    Element: dom.window.Element,
    ResizeObserver: TestResizeObserver,
    IS_REACT_ACT_ENVIRONMENT: true,
  })
  Object.defineProperties(dom.window.HTMLElement.prototype, {
    clientWidth: { get: () => 800 },
    clientHeight: { get: () => 600 },
    offsetWidth: { get: () => 1200 },
    offsetHeight: { get: () => 1000 },
  })
  const container = getElement<HTMLElement>(document, "#root")
  const root = createRoot(container)
  cleanups.push(async () => {
    await act(async () => root.unmount())
    Object.assign(globalThis, previousGlobals)
    dom.window.close()
  })
  return { dom, container, root }
}

const getElement = <T extends Element>(
  container: ParentNode,
  selector: string,
): T => {
  const element = container.querySelector<T>(selector)
  if (!element) throw new Error(`Missing element: ${selector}`)
  return element
}

const render = async (children: ReactNode, root: Root) => {
  await act(async () => root.render(children))
}

const click = async (button: HTMLElement) => {
  await act(async () => button.click())
}

const pointAt = async (element: Element, dom: JSDOM) => {
  await act(async () => {
    for (const type of ["pointerdown", "pointerup"]) {
      element.dispatchEvent(
        new dom.window.MouseEvent(type, {
          bubbles: true,
          clientX: 100,
          clientY: 100,
          button: 0,
        }),
      )
    }
  })
}

const getDrawingStyle = (container: ParentNode) =>
  getElement<HTMLElement>(
    container,
    '[aria-label="PCB stackup viewport"] > div',
  ).style.transform

test("exports only the viewer and supports server rendering and host sizing", () => {
  expect(Object.keys(publicApi)).toEqual(["PcbStackupViewer"])
  const html = renderToStaticMarkup(
    <PcbStackupViewer
      circuitJson={fourLayerCircuitJson}
      className="host-viewer"
      containerStyle={{ width: 720, height: 480 }}
    />,
  )
  expect(html).toContain('class="host-viewer"')
  expect(html).toContain("width:720px;height:480px")
  expect(html).toContain("Rendering PCB stackup")
  expect(html).toContain("4 copper layers")
  expect(html).toContain("1.6 mm")
})

test("every illustrative fixture field is accepted and retained by the Circuit JSON schema", () => {
  for (const element of multipleBoardsCircuitJson) {
    expect(any_circuit_element.parse(element)).toMatchObject(element)
  }
})

test("inspects layers and grouped vias, changes units, and preserves zoom during selection", async () => {
  const { container, root, dom } = createViewerDom()
  await render(<PcbStackupViewer circuitJson={fourLayerCircuitJson} />, root)
  expect(container.querySelector('[role="alert"]')).toBeNull()
  expect(container.querySelector("img")).toBeNull()
  expect(container.querySelectorAll("[data-stackup-layer-index]")).toHaveLength(
    9,
  )
  expect(container.querySelectorAll("[data-pcb-via-ids]")).toHaveLength(3)
  expect(
    getElement(container, "svg").getAttribute("data-stackup-inferred"),
  ).toBe("false")

  const fittedStyle = getDrawingStyle(container)
  const initialSvg = getElement(container, "svg")
  await click(getElement(container, '[aria-label="Zoom in"]'))
  const zoomedStyle = getDrawingStyle(container)
  expect(zoomedStyle).not.toBe(fittedStyle)
  expect(getElement(container, "svg")).toBe(initialSvg)
  await pointAt(
    getElement(container, '[data-stackup-layer-index="4"] .stackup-layer-row'),
    dom,
  )
  const properties = getElement(container, '[aria-label="Stackup properties"]')
  expect(properties.textContent).toContain("FR-4")
  expect(properties.textContent).toContain("core")
  expect(properties.textContent).toContain("4.4")
  expect(properties.textContent).toContain("1.095 mm")
  expect(
    getElement(
      container,
      '[data-stackup-layer-index="4"] .stackup-layer-highlight',
    ).getAttribute("opacity"),
  ).toBe("1")
  expect(getDrawingStyle(container)).toBe(zoomedStyle)

  await click(
    getElement(container, '[aria-label="Thickness units"] button:last-child'),
  )
  expect(properties.textContent).toContain("43.1102 mil")
  expect(
    getElement(
      container,
      '[aria-label="Thickness units"] button:last-child',
    ).getAttribute("aria-pressed"),
  ).toBe("true")
  expect(getElement(container, "svg").textContent).toContain("Thk (mil)")
  expect(getDrawingStyle(container)).toBe(zoomedStyle)

  await pointAt(getElement(container, '[data-via-kind="through"] rect'), dom)
  expect(properties.textContent).toContain("top → bottom")
  expect(properties.textContent).toContain("via_through_1, via_through_2")
  expect(
    getElement(
      container,
      '[data-via-kind="through"] .stackup-via-highlight',
    ).getAttribute("opacity"),
  ).toBe("1")
  expect(
    getElement(
      container,
      '[data-stackup-layer-index="4"] .stackup-layer-highlight',
    ).getAttribute("opacity"),
  ).toBe("0")
  await click(getElement(container, '[aria-label="Stackup properties"] button'))
  expect(properties.textContent).toContain("Inspect a layer or via")

  await click(
    getElement(container, '[aria-label="Stackup zoom"] button:nth-child(2)'),
  )
  expect(getDrawingStyle(container)).toBe(fittedStyle)
  await act(async () => {
    const layer = getElement<SVGElement>(
      container,
      '[data-stackup-layer-index="4"]',
    )
    layer.focus()
    layer.dispatchEvent(
      new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    )
  })
  expect(document.activeElement?.getAttribute("data-stackup-layer-index")).toBe(
    "4",
  )
  expect(document.activeElement?.getAttribute("aria-pressed")).toBe("true")
  await act(async () =>
    document.activeElement?.dispatchEvent(
      new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  )
  expect(properties.textContent).toContain("Inspect a layer or via")
  expect(document.activeElement?.getAttribute("data-stackup-layer-index")).toBe(
    "4",
  )
})

test("pans with the shared viewport hook and does not select a layer after dragging", async () => {
  const { container, root, dom } = createViewerDom()
  await render(<PcbStackupViewer circuitJson={fourLayerCircuitJson} />, root)
  const fittedStyle = getDrawingStyle(container)
  const layer = getElement(container, '[data-stackup-layer-index="4"]')
  await act(async () => {
    layer.dispatchEvent(
      new dom.window.MouseEvent("pointerdown", {
        bubbles: true,
        clientX: 10,
        clientY: 10,
      }),
    )
    layer.dispatchEvent(
      new dom.window.MouseEvent("mousedown", {
        bubbles: true,
        clientX: 10,
        clientY: 10,
      }),
    )
    layer.dispatchEvent(
      new dom.window.MouseEvent("pointermove", {
        bubbles: true,
        clientX: 90,
        clientY: 70,
      }),
    )
    dom.window.dispatchEvent(
      new dom.window.MouseEvent("mousemove", { clientX: 90, clientY: 70 }),
    )
    layer.dispatchEvent(
      new dom.window.MouseEvent("pointerup", {
        bubbles: true,
        clientX: 90,
        clientY: 70,
      }),
    )
    layer.dispatchEvent(
      new dom.window.MouseEvent("mouseup", {
        bubbles: true,
        clientX: 90,
        clientY: 70,
      }),
    )
  })
  expect(getDrawingStyle(container)).not.toBe(fittedStyle)
  expect(
    getElement(container, '[aria-label="Stackup properties"]').textContent,
  ).toContain("Inspect a layer or via")
})

test("isolates boards, clears stale inspection on document changes, and honors the host board ID", async () => {
  const { container, root, dom } = createViewerDom()
  await render(
    <PcbStackupViewer circuitJson={multipleBoardsCircuitJson} />,
    root,
  )
  await pointAt(getElement(container, '[data-via-kind="buried"]'), dom)
  expect(
    getElement(container, '[aria-label="Stackup properties"]').textContent,
  ).toContain("via_buried")
  await act(async () => {
    const select = getElement<HTMLSelectElement>(container, "select")
    select.value = "pcb_board_two"
    select.dispatchEvent(new dom.window.Event("change", { bubbles: true }))
  })
  expect(getElement(container, "svg").getAttribute("data-pcb-board-id")).toBe(
    "pcb_board_two",
  )
  expect(container.querySelectorAll("[data-stackup-layer-index]")).toHaveLength(
    5,
  )
  expect(container.querySelectorAll("[data-pcb-via-ids]")).toHaveLength(1)
  expect(
    getElement(container, "[data-pcb-via-ids]").getAttribute(
      "data-pcb-via-ids",
    ),
  ).toBe('["via_two"]')
  expect(
    getElement(container, '[aria-label="Stackup properties"]').textContent,
  ).not.toContain("via_buried")
  expect(container.textContent).toContain("2 copper layers · Unknown")

  await render(<PcbStackupViewer circuitJson={fourLayerCircuitJson} />, root)
  await render(
    <PcbStackupViewer circuitJson={multipleBoardsCircuitJson} />,
    root,
  )
  expect(getElement<HTMLSelectElement>(container, "select").value).toBe(
    "pcb_board_four",
  )
  await pointAt(getElement(container, '[data-via-kind="buried"]'), dom)
  const withoutVias = fourLayerCircuitJson.filter(
    (element) => element.type !== "pcb_via",
  )
  await render(<PcbStackupViewer circuitJson={withoutVias} />, root)
  expect(container.querySelector('[role="alert"]')).toBeNull()
  expect(container.querySelectorAll("[data-pcb-via-ids]")).toHaveLength(0)
  expect(
    getElement(container, '[aria-label="Stackup properties"]').textContent,
  ).toContain("Inspect a layer or via")

  await render(
    <PcbStackupViewer
      circuitJson={multipleBoardsCircuitJson}
      pcbBoardId="pcb_board_two"
    />,
    root,
  )
  expect(container.querySelector("select")).toBeNull()
  expect(getElement(container, "svg").getAttribute("data-pcb-board-id")).toBe(
    "pcb_board_two",
  )
  await render(
    <PcbStackupViewer
      circuitJson={multipleBoardsCircuitJson}
      pcbBoardId="missing"
    />,
    root,
  )
  expect(getElement(container, '[role="alert"]').textContent).toContain(
    "'missing' not found",
  )
  expect(container.querySelector("svg")).toBeNull()
})

test("shows empty states and renderer errors without inferring physical construction", async () => {
  const { container, root } = createViewerDom()
  await render(<PcbStackupViewer circuitJson={[]} />, root)
  expect(getElement(container, '[role="status"]').textContent).toContain(
    "No PCB board",
  )
  await render(
    <PcbStackupViewer
      circuitJson={fourLayerCircuitJson.filter(
        (element) => element.type !== "pcb_stackup",
      )}
    />,
    root,
  )
  expect(getElement(container, '[role="status"]').textContent).toContain(
    "No physical stackup",
  )
  expect(container.querySelector("svg")).toBeNull()
  const invalidCircuit: CircuitJson = fourLayerCircuitJson.map((element) =>
    element.type === "pcb_via"
      ? { ...element, layers: ["top", "inner8"] }
      : element,
  )
  await render(<PcbStackupViewer circuitJson={invalidCircuit} />, root)
  expect(getElement(container, '[role="alert"]').textContent).toContain(
    "Unable to render stackup",
  )
  expect(container.querySelector("svg")).toBeNull()
  await render(<PcbStackupViewer circuitJson={twoLayerCircuitJson} />, root)
  expect(container.querySelector('[role="alert"]')).toBeNull()
  expect(container.querySelector("svg")).not.toBeNull()
})

test("keeps units and selection independent between embedded viewers", async () => {
  const { container, root, dom } = createViewerDom()
  await render(
    <>
      <PcbStackupViewer circuitJson={fourLayerCircuitJson} className="first" />
      <PcbStackupViewer circuitJson={fourLayerCircuitJson} className="second" />
    </>,
    root,
  )
  const first = getElement(container, ".first")
  const second = getElement(container, ".second")
  await click(
    getElement(first, '[aria-label="Thickness units"] button:last-child'),
  )
  await pointAt(getElement(first, '[data-stackup-layer-index="4"]'), dom)
  expect(getElement(first, "svg").textContent).toContain("Thk (mil)")
  expect(getElement(second, "svg").textContent).toContain("Thk (mm)")
  expect(
    getElement(second, '[data-stackup-layer-index="4"]').getAttribute(
      "aria-pressed",
    ),
  ).toBe("false")
})

test("preserves XML label characters safely when embedding SVG in HTML", async () => {
  const { container, root } = createViewerDom()
  const material_name =
    'FR-4 & resin <woven> ]]> <image href="https://invalid.example/" onload="probe()"/>'
  const circuitJson: CircuitJson = fourLayerCircuitJson.map((element) =>
    element.type === "pcb_stackup"
      ? {
          ...element,
          layers: element.layers.map((layer) =>
            layer.layer_type === "dielectric"
              ? { ...layer, material_name }
              : layer,
          ),
        }
      : element,
  )
  await render(<PcbStackupViewer circuitJson={circuitJson} />, root)
  expect(container.querySelector('[role="alert"]')).toBeNull()
  expect(
    getElement(container, '[data-stackup-layer-index="4"] title').textContent,
  ).toContain(material_name)
  expect(
    container.querySelectorAll("image, script, [onload], [onerror]"),
  ).toHaveLength(0)
})

test("renders an alert instead of crashing when pcb_stackup has malformed layers", async () => {
  const { container, root } = createViewerDom()
  const malformedCircuit = fourLayerCircuitJson.map((element) =>
    element.type === "pcb_stackup"
      ? ({
          type: "pcb_stackup",
          pcb_stackup_id: element.pcb_stackup_id,
          pcb_board_id: element.pcb_board_id,
        } as unknown as CircuitJson[number])
      : element,
  )

  await render(<PcbStackupViewer circuitJson={malformedCircuit} />, root)
  expect(getElement(container, '[role="alert"]').textContent).toContain(
    "Unable to render stackup",
  )
  expect(container.querySelector("svg")).toBeNull()
})

test("ignores viewport fit and zoom shortcuts when browser modifier keys are held", async () => {
  const { container, root, dom } = createViewerDom()
  await render(<PcbStackupViewer circuitJson={fourLayerCircuitJson} />, root)

  await click(getElement(container, '[aria-label="Zoom in"]'))
  const zoomedStyle = getDrawingStyle(container)
  const viewport = getElement<HTMLElement>(
    container,
    '[aria-label="PCB stackup viewport"]',
  )

  for (const init of [
    { key: "f", ctrlKey: true, bubbles: true },
    { key: "f", metaKey: true, bubbles: true },
    { key: "=", ctrlKey: true, bubbles: true },
    { key: "+", metaKey: true, bubbles: true },
    { key: "-", ctrlKey: true, bubbles: true },
    { key: "-", altKey: true, bubbles: true },
  ]) {
    await act(async () => {
      viewport.dispatchEvent(new dom.window.KeyboardEvent("keydown", init))
    })
    expect(getDrawingStyle(container)).toBe(zoomedStyle)
  }

  // Plain shortcuts without modifiers continue to work.
  await act(async () => {
    viewport.dispatchEvent(
      new dom.window.KeyboardEvent("keydown", { key: "f", bubbles: true }),
    )
  })
  expect(getDrawingStyle(container)).not.toBe(zoomedStyle)
})
