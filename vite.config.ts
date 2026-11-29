import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  // Relative asset paths so the same build works on GitHub Pages
  // (served from /<repo>/) and inside the Tauri webview.
  base: './',

  // Clear base for Tauri
  clearScreen: false,

  // Tauri expects localhost for development
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
})
