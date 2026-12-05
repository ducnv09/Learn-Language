import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        // Long-lived vendor chunks: app deploys don't invalidate the browser cache for React & co.
        manualChunks: {
          react: ['react', 'react-dom', 'react-dom/client', 'scheduler', 'react-router-dom'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
})
