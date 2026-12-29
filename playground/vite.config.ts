import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import tailwindcss from '@tailwindcss/vite'

const playgroundRoot = fileURLToPath(new URL('.', import.meta.url))
const packageRoot = fileURLToPath(new URL('..', import.meta.url))
const isPlaywright = process.env.PLAYWRIGHT === '1'
const hmrHost = process.env.PLAYGROUND_HOST ?? 'vue-tables.test'

export default defineConfig({
  root: playgroundRoot,
  base: process.env.DEMO_BASE ?? '/',
  plugins: [
    vue(),
    ui({
      root: packageRoot,
      dts: false,
      colorMode: false,
      router: false,
      ui: {
        colors: {
          neutral: 'zinc',
          primary: 'amber',
        },
      },
    }),
    tailwindcss(),
  ],
  build: {
    outDir: resolve(packageRoot, 'dist-demo'),
    emptyOutDir: true,
  },
  server: {
    host: '127.0.0.1',
    port: 5179,
    strictPort: true,
    allowedHosts: ['table-vue.test', 'vue-tables.test'],
    ...(isPlaywright
      ? {}
      : {
          hmr: {
            host: hmrHost,
            clientPort: 443,
            protocol: 'wss',
          },
        }),
  },
})
