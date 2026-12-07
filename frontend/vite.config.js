import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// The proxy sends /api/* to your Express server, so the browser sees one origin.
// That means no CORS setup is needed and the login cookie just works.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:3000" } },
})
