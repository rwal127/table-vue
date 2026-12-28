import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import tailwindcss from '@tailwindcss/vite'

const playgroundRoot = fileURLToPath(new URL('.', import.meta.url))
const packageRoot = fileURLToPath(new URL('..', import.meta.url))
const isPlaywright = process.env.PLAYWRIGHT === '1'

export default defineConfig({
  root: playgroundRoot,
  plugins: [
    vue(),
    ui({
      root: packageRoot,
      dts: false,
      colorMode: false,
      router: false,
    }),
    tailwindcss(),
  ],
  server: {
    host: '127.0.0.1',
    port: 5179,
    strictPort: true,
    allowedHosts: ['vue-tables.test'],
    ...(isPlaywright
      ? {}
      : {
          hmr: {
            host: 'vue-tables.test',
            clientPort: 443,
            protocol: 'wss',
          },
        }),
  },
})
