import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  optimizeDeps: { entries: ['index.html'] },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 720,
    rollupOptions: {
      output: { manualChunks(id) {
        if (id.includes('node_modules/three/build')) return 'three'
        if (id.includes('node_modules/three/examples')) return 'rendering'
      } }
    }
  }
})
