import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development Vite serves the pages on port 4000 and forwards the real-time channel to the Node server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 4000,
    host: true,
    proxy: { '/licence': 'http://localhost:4001', '/notice': 'http://localhost:4001', '/media': 'http://localhost:4001', '/api': 'http://localhost:4001', '/socket.io': { target: 'http://localhost:4001', ws: true } },
  },
  build: { outDir: 'dist' },
})
