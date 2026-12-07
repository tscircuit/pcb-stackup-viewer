import type { CSSProperties } from "react"

export const controlStyle: CSSProperties = {
  minHeight: 32,
  padding: "4px 10px",
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: "#d6d9dd",
  borderRadius: 4,
  background: "white",
  color: "#334155",
  font: "inherit",
  cursor: "pointer",
}

export const toolbarStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 12,
  padding: "10px 14px",
  background: "white",
  borderBottom: "1px solid #d6d9dd",
}
