import { useCallback, useEffect, useRef } from "react"
import { toCSS } from "transformation-matrix"
import { useMouseMatrixTransform } from "use-mouse-matrix-transform"
import {
  focusStackupSelection,
  getStackupSelection,
  type StackupSelection,
} from "../utils/stackup-selection"
import {
  getFitTransform,
  shouldDragStackup,
  zoomStackup,
} from "../utils/viewport-controls"
import { controlStyle } from "./viewer-styles"
import { StackupSvg } from "./StackupSvg"

export const StackupViewport = ({
  svg,
  onSelect,
}: {
  svg: string
  onSelect: (selection: StackupSelection) => void
}) => {
  const drawingRef = useRef<HTMLDivElement>(null)
  const keyboardSelection = useRef<StackupSelection>(null)
  const gesture = useRef({ x: 0, y: 0, wasDragged: false })
  const viewportControls = useMouseMatrixTransform({
    shouldDrag: shouldDragStackup,
  })
  const { ref: viewportRef, transform, setTransform } = viewportControls
  const fitStackup = useCallback(() => {
    const viewport: HTMLDivElement | null = viewportRef.current
    const drawing = drawingRef.current
    if (
      !viewport?.clientWidth ||
      !viewport.clientHeight ||
      !drawing?.offsetWidth ||
      !drawing.offsetHeight
    )
      return
    // Tabbing to an offscreen layer or via can scroll even an overflow-hidden
    // viewport. Fit positions the drawing relative to the unscrolled origin.
    viewport.scrollLeft = 0
    viewport.scrollTop = 0
    setTransform(
      getFitTransform({
        viewportWidth: viewport.clientWidth,
        viewportHeight: viewport.clientHeight,
        drawingWidth: drawing.offsetWidth,
        drawingHeight: drawing.offsetHeight,
      }),
    )
  }, [setTransform, viewportRef])

  useEffect(() => {
    fitStackup()
    const viewport: HTMLDivElement | null = viewportRef.current
    const drawing = drawingRef.current
    if (!viewport || !drawing) return
    const observer = new ResizeObserver(fitStackup)
    observer.observe(viewport)
    observer.observe(drawing)
    return () => observer.disconnect()
  }, [fitStackup, viewportRef])

  useEffect(() => {
    if (drawingRef.current) {
      if (keyboardSelection.current) {
        focusStackupSelection({
          drawing: drawingRef.current,
          selection: keyboardSelection.current,
        })
        keyboardSelection.current = null
      }
    }
  }, [svg])

  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
      <div
        ref={viewportRef}
        role="region"
        aria-label="PCB stackup viewport"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            const selection = getStackupSelection(event.target)
            if (selection) {
              event.preventDefault()
              keyboardSelection.current = selection
              onSelect(selection)
            }
          }
          if (event.key === "Escape") {
            keyboardSelection.current = getStackupSelection(event.target)
            onSelect(null)
          }
          if (event.key.toLowerCase() === "f") fitStackup()
          if (event.key === "+" || event.key === "=")
            zoomStackup(1.2, viewportControls)
          if (event.key === "-") zoomStackup(1 / 1.2, viewportControls)
        }}
        onPointerDownCapture={(event) => {
          if (event.isPrimary === false) gesture.current.wasDragged = true
          else
            gesture.current = {
              x: event.clientX,
              y: event.clientY,
              wasDragged: false,
            }
        }}
        onPointerMoveCapture={(event) => {
          if (
            Math.hypot(
              event.clientX - gesture.current.x,
              event.clientY - gesture.current.y,
            ) > 4
          )
            gesture.current.wasDragged = true
        }}
        onPointerUp={(event) => {
          if (!gesture.current.wasDragged && event.button === 0)
            onSelect(getStackupSelection(event.target))
        }}
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          cursor: "grab",
          touchAction: "none",
          userSelect: "none",
        }}
      >
        <div
          ref={drawingRef}
          style={{
            width: 1200,
            lineHeight: 0,
            transform: toCSS(transform),
            transformOrigin: "0 0",
          }}
        >
          <StackupSvg svg={svg} />
        </div>
      </div>
      <div
        role="group"
        aria-label="Stackup zoom"
        style={{
          position: "absolute",
          right: 12,
          bottom: 12,
          display: "flex",
          gap: 4,
        }}
      >
        <button
          type="button"
          aria-label="Zoom out"
          style={controlStyle}
          onClick={() => zoomStackup(1 / 1.2, viewportControls)}
        >
          −
        </button>
        <button type="button" style={controlStyle} onClick={fitStackup}>
          Fit
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          style={controlStyle}
          onClick={() => zoomStackup(1.2, viewportControls)}
        >
          +
        </button>
      </div>
    </div>
  )
}
