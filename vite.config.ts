import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'

const rootDir = fileURLToPath(new URL('.', import.meta.url))

function copyRawStyles(): Plugin {
  return {
    name: 'table-vue:copy-raw-styles',
    apply: 'build',
    closeBundle() {
      const tokens = readFileSync(
        resolve(rootDir, 'src/styles/tokens.css'),
        'utf8',
      )
      writeFileSync(
        resolve(rootDir, 'dist/styles.css'),
        `@source ".";\n\n${tokens}`,
      )
    },
  }
}

export default defineConfig({
  plugins: [
    vue(),
    dts({
      tsconfigPath: resolve(rootDir, 'tsconfig.build.json'),
      entryRoot: resolve(rootDir, 'src'),
      outDir: resolve(rootDir, 'dist'),
      include: [resolve(rootDir, 'src/**/*')],
      insertTypesEntry: false,
      rollupTypes: false,
    }),
    copyRawStyles(),
  ],
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: true,
    sourcemap: false,
    minify: false,
    lib: {
      entry: {
        index: resolve(rootDir, 'src/index.ts'),
        'core/index': resolve(rootDir, 'src/core/index.ts'),
        'nuxt-ui/index': resolve(rootDir, 'src/nuxt-ui/index.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: [
        'vue',
        '@tanstack/vue-table',
        '@vueuse/core',
        /^@nuxt\/ui(\/.*)?$/,
      ],
    },
  },
})
