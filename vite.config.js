import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import localBuildEditor from './src/editor/local-server.js'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react(), localBuildEditor()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        editor: fileURLToPath(new URL('./editor.html', import.meta.url)),
      },
    },
  },
})
