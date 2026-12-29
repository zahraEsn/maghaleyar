import react from "@vitejs/plugin-react"
import tailwind from "@tailwindcss/vite"
export default {
  server: { proxy: { "/api": "http://localhost:3000" } },
  plugins: [react(), tailwind()],
}
