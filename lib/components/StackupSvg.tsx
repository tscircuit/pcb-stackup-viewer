import { memo, useEffect, useMemo, useRef, useState } from "react"
import { createInlineStackupSvg } from "../utils/create-inline-stackup-svg"
import { enableStackupKeyboardSelection } from "../utils/stackup-selection"

// Pan and zoom change the wrapper transform, without replacing the SVG's nodes.
export const StackupSvg = memo(({ svg }: { svg: string }) => {
  const drawingRef = useRef<HTMLDivElement>(null)
  const [hasMounted, setHasMounted] = useState(false)
  useEffect(() => setHasMounted(true), [])
  const renderedSvg = useMemo(() => {
    if (!hasMounted) return {}
    try {
      return { html: createInlineStackupSvg(svg) }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  }, [hasMounted, svg])
  useEffect(() => {
    if (drawingRef.current) enableStackupKeyboardSelection(drawingRef.current)
  }, [renderedSvg.html])
  if (renderedSvg.error !== undefined)
    return <p role="alert">Unable to display stackup: {renderedSvg.error}</p>
  if (renderedSvg.html === undefined)
    return <p role="status">Rendering PCB stackup…</p>
  return (
    <>
      <style>
        {
          ".pcb-stackup-svg .stackup-layer:hover .stackup-layer-highlight,.pcb-stackup-svg .stackup-via-span:hover .stackup-via-highlight{opacity:1}"
        }
      </style>
      <div
        ref={drawingRef}
        // biome-ignore lint/security/noDangerouslySetInnerHtml: createInlineStackupSvg parses and sanitizes this renderer output.
        dangerouslySetInnerHTML={{ __html: renderedSvg.html }}
      />
    </>
  )
})
