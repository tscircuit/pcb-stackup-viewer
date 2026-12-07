export const formatThickness = ({
  thicknessMm,
  units,
}: {
  thicknessMm: number | undefined
  units: "mm" | "mil"
}) =>
  thicknessMm === undefined
    ? "Unknown"
    : `${Number((units === "mil" ? thicknessMm / 0.0254 : thicknessMm).toFixed(4))} ${units}`
