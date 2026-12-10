import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import localBuildEditor from './src/editor/local-server.js'
import { editorDemo, demoPrefix } from './src/editor/demo-server.js'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ command, mode, isPreview }) => {
  const demo = command === 'serve' && !isPreview && mode === 'editor-demo' ? editorDemo() : null
  return {
    plugins: [react(), demo?.plugin, localBuildEditor(demo)],
    ...(demo && { envPrefix: 'TACET_EDITOR_DEMO_' }),
    define: {
      __TACET_EDITOR_DEMO__: JSON.stringify(Boolean(demo)),
      ...(demo && {
        'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(demoPrefix),
        'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('editor-demo'),
      }),
    },
    build: {
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          editor: fileURLToPath(new URL('./editor.html', import.meta.url)),
        },
      },
    },
  }
})
