import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClientProvider } from "@tanstack/react-query"
import { CookiesProvider } from "react-cookie"
import "./index.css"
import App from "./App.tsx"
import { queryClient } from "@/common/lib/queryClient.ts"
import StudioToaster from "@/common/components/Toast/StudioToaster"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CookiesProvider>
      <QueryClientProvider client={queryClient}>
        <StudioToaster />
        <App />
      </QueryClientProvider>
    </CookiesProvider>
  </StrictMode>
)
