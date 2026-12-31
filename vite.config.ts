import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages project URL includes the repository's leading hyphen.
  base: '/-sk-archi-studio/',
})
