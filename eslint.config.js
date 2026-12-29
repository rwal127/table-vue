import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import pluginVue from 'eslint-plugin-vue'

const browserGlobals = {
  window: 'readonly',
  document: 'readonly',
  navigator: 'readonly',
  location: 'readonly',
  console: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly',
  queueMicrotask: 'readonly',
  getComputedStyle: 'readonly',
  matchMedia: 'readonly',
  localStorage: 'readonly',
  sessionStorage: 'readonly',
  fetch: 'readonly',
  HTMLElement: 'readonly',
  HTMLInputElement: 'readonly',
  HTMLTableElement: 'readonly',
  HTMLDivElement: 'readonly',
  HTMLButtonElement: 'readonly',
  Element: 'readonly',
  Node: 'readonly',
  Event: 'readonly',
  MouseEvent: 'readonly',
  KeyboardEvent: 'readonly',
  PointerEvent: 'readonly',
  DragEvent: 'readonly',
  FocusEvent: 'readonly',
  CustomEvent: 'readonly',
  MessageEvent: 'readonly',
  MutationObserver: 'readonly',
  ResizeObserver: 'readonly',
  IntersectionObserver: 'readonly',
  DOMRect: 'readonly',
  CSS: 'readonly',
  CSSStyleDeclaration: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
}

const nodeGlobals = {
  process: 'readonly',
  Buffer: 'readonly',
  console: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  __dirname: 'readonly',
  __filename: 'readonly',
  module: 'writable',
  require: 'readonly',
  exports: 'writable',
  global: 'readonly',
  structuredClone: 'readonly',
}

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'dist-demo/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'coverage/**',
    ],
  },
  {
    languageOptions: {
      globals: browserGlobals,
    },
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      'vue/block-order': [
        'error',
        { order: ['script', 'template', 'style'] },
      ],
      'vue/define-macros-order': 'error',
      'vue/no-mutating-props': 'error',
      'vue/no-v-html': 'error',
    },
  },
  {
    files: ['src/**/*.vue'],
    rules: {
      'vue/no-restricted-static-attribute': [
        'error',
        {
          key: 'type',
          value: 'number',
          message:
            'Use type="text" with inputmode="decimal" for locale-safe decimal inputs.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,vue}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'CallExpression[callee.name="ref"][arguments.length=1][arguments.0.type="Literal"]',
          message: 'Use shallowRef() for primitive literal state.',
        },
      ],
    },
  },
  {
    files: ['src/core/**/*.{ts,vue}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nuxt/ui', '@nuxt/ui/*'],
              message: 'src/core must stay independent of @nuxt/ui.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      '*.config.{js,mjs,ts}',
      'playground/vite.config.ts',
      'scripts/**/*.mjs',
      'eslint.config.js',
    ],
    languageOptions: {
      globals: {
        ...browserGlobals,
        ...nodeGlobals,
      },
    },
  },
)
