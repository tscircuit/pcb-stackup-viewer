import { compose, scale, translate } from "transformation-matrix"
import type { useMouseMatrixTransform } from "use-mouse-matrix-transform"

export const shouldDragStackup = (
  event: MouseEvent | TouchEvent | WheelEvent,
) =>
  event.type !== "mousedown" ||
  !("button" in event) ||
  (event.button === 0 && !event.ctrlKey)

export const zoomStackup = (
  factor: number,
  { ref, transform, setTransform }: ReturnType<typeof useMouseMatrixTransform>,
) => {
  const viewport: HTMLDivElement | null = ref.current
  if (!viewport) return
  setTransform(
    compose(
      scale(
        factor,
        factor,
        viewport.clientWidth / 2,
        viewport.clientHeight / 2,
      ),
      transform,
    ),
  )
}

export const getFitTransform = ({
  viewportWidth,
  viewportHeight,
  drawingWidth,
  drawingHeight,
}: {
  viewportWidth: number
  viewportHeight: number
  drawingWidth: number
  drawingHeight: number
}) => {
  const factor = Math.min(
    Math.max(1, viewportWidth - 32) / drawingWidth,
    Math.max(1, viewportHeight - 32) / drawingHeight,
  )
  return compose(
    translate(viewportWidth / 2, viewportHeight / 2),
    scale(factor),
    translate(-drawingWidth / 2, -drawingHeight / 2),
  )
}
