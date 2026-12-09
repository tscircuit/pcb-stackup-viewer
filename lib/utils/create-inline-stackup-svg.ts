import createDOMPurify from "dompurify"

/** Preserve XML CDATA labels when the SVG is embedded in an HTML document. */
export const createInlineStackupSvg = (svg: string) => {
  const svgDocument = new window.DOMParser().parseFromString(
    svg,
    "image/svg+xml",
  )
  if (svgDocument.querySelector("parsererror"))
    throw new Error("Invalid stackup SVG")
  const cdataWalker = svgDocument.createTreeWalker(
    svgDocument,
    window.NodeFilter.SHOW_CDATA_SECTION,
  )
  const cdataSections: Node[] = []
  while (cdataWalker.nextNode()) cdataSections.push(cdataWalker.currentNode)
  for (const section of cdataSections) {
    section.parentNode?.replaceChild(
      svgDocument.createTextNode(section.textContent ?? ""),
      section,
    )
  }
  return createDOMPurify(window).sanitize(
    new window.XMLSerializer().serializeToString(svgDocument.documentElement),
    {
      USE_PROFILES: { svg: true },
      FORBID_TAGS: ["style"],
      FORBID_ATTR: ["style", "href", "xlink:href"],
    },
  )
}
