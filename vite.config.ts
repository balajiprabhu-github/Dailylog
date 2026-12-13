/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  test: {
    // The MCP server in mcp-server/ has its own deps and test run.
    exclude: ['**/node_modules/**', 'mcp-server/**'],
  },
})
