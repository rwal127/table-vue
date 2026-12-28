import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.{test,spec}.ts'],
    exclude: ['tests/e2e/**', '**/node_modules/**', '**/dist/**'],
    passWithNoTests: true,
  },
})
