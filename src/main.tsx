import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import HelloWorldPage from "../pages/hello-world.page"

const root = document.getElementById("root")
if (!root) throw new Error("Missing root element")

createRoot(root).render(
  <StrictMode>
    <HelloWorldPage />
  </StrictMode>,
)
