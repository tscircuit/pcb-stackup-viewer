import { afterEach, describe, expect, test } from "bun:test"
import { formatThickness } from "../lib/utils/format-thickness"
import {
  focusStackupSelection,
  getStackupSelection,
} from "../lib/utils/stackup-selection"

class MockSvgElement {
  focused = false
  constructor(private readonly attrs: Record<string, string | null>) {}

  closest(selector: string) {
    const match = selector.match(/^\[([^\]]+)\]$/)
    if (!match) return null
    const attrName = match[1]!
    return this.attrs[attrName] !== undefined && this.attrs[attrName] !== null
      ? this
      : null
  }

  getAttribute(name: string) {
    return this.attrs[name] ?? null
  }

  focus() {
    this.focused = true
  }
}

const originalElement = globalThis.Element

afterEach(() => {
  globalThis.Element = originalElement
})

describe("formatThickness", () => {
  test("returns Unknown for non-finite thicknesses", () => {
    expect(formatThickness({ thicknessMm: Number.NaN, units: "mm" })).toBe(
      "Unknown",
    )
    expect(
      formatThickness({ thicknessMm: Number.POSITIVE_INFINITY, units: "mil" }),
    ).toBe("Unknown")
    expect(formatThickness({ thicknessMm: 1.6, units: "mm" })).toBe("1.6 mm")
  })
})

describe("getStackupSelection", () => {
  test("returns null for malformed or non-array data-pcb-via-ids", () => {
    globalThis.Element = MockSvgElement as unknown as typeof Element
    const malformed = new MockSvgElement({
      "data-pcb-via-ids": "{not-json",
      "data-from-layer": "top",
      "data-to-layer": "bottom",
      "data-via-kind": "through",
    })
    const nonArray = new MockSvgElement({
      "data-pcb-via-ids": '{"id":"v1"}',
      "data-from-layer": "top",
      "data-to-layer": "bottom",
      "data-via-kind": "through",
    })

    expect(getStackupSelection(malformed as unknown as EventTarget)).toBeNull()
    expect(getStackupSelection(nonArray as unknown as EventTarget)).toBeNull()
  })

  test("returns null for empty, negative, or non-integer data-stackup-layer-index", () => {
    globalThis.Element = MockSvgElement as unknown as typeof Element
    const empty = new MockSvgElement({ "data-stackup-layer-index": "" })
    const negative = new MockSvgElement({ "data-stackup-layer-index": "-1" })
    const fractional = new MockSvgElement({ "data-stackup-layer-index": "1.5" })
    const invalid = new MockSvgElement({ "data-stackup-layer-index": "abc" })
    const valid = new MockSvgElement({ "data-stackup-layer-index": "0" })

    expect(getStackupSelection(empty as unknown as EventTarget)).toBeNull()
    expect(getStackupSelection(negative as unknown as EventTarget)).toBeNull()
    expect(getStackupSelection(fractional as unknown as EventTarget)).toBeNull()
    expect(getStackupSelection(invalid as unknown as EventTarget)).toBeNull()
    expect(getStackupSelection(valid as unknown as EventTarget)).toEqual({
      layerIndex: 0,
    })
  })
})

describe("focusStackupSelection", () => {
  test("does not match empty pcb_via_ids arrays or partial prefix collisions", () => {
    globalThis.Element = MockSvgElement as unknown as typeof Element
    const emptySpan = new MockSvgElement({
      "data-pcb-via-ids": "[]",
      "data-from-layer": "top",
      "data-to-layer": "bottom",
      "data-via-kind": "through",
    })
    const singleViaSpan = new MockSvgElement({
      "data-pcb-via-ids": '["via_1"]',
      "data-from-layer": "top",
      "data-to-layer": "inner1",
      "data-via-kind": "blind",
    })
    const multiViaSpan = new MockSvgElement({
      "data-pcb-via-ids": '["via_1","via_2"]',
      "data-from-layer": "top",
      "data-to-layer": "bottom",
      "data-via-kind": "through",
    })

    const drawing = {
      querySelectorAll: () => [emptySpan, singleViaSpan, multiViaSpan],
    } as unknown as HTMLDivElement

    focusStackupSelection({
      drawing,
      selection: {
        pcb_via_ids: [],
        from_layer: "inner1",
        to_layer: "bottom",
        via_kind: "buried",
      },
    })
    expect(emptySpan.focused).toBe(false)

    focusStackupSelection({
      drawing,
      selection: {
        pcb_via_ids: ["via_1", "via_2"],
        from_layer: "top",
        to_layer: "bottom",
        via_kind: "through",
      },
    })
    expect(singleViaSpan.focused).toBe(false)
    expect(multiViaSpan.focused).toBe(true)
  })
})
