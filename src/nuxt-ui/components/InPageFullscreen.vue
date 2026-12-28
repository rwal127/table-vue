<script lang="ts">
export interface InPageFullscreenProps {
  /** Named in the layer's top bar. */
  title?: string
}
</script>

<script setup lang="ts">
/* global document, HTMLElement, KeyboardEvent */
import UButton from '@nuxt/ui/components/Button.vue'
import UKbd from '@nuxt/ui/components/Kbd.vue'
import { useEventListener } from '@vueuse/core'
import { nextTick, watch } from 'vue'
import { useTableI18n } from '../../core'

/**
 * Its content in place, or — while `open` — over the whole browser tab:
 * the browser's own full screen stays off. Esc or the X at the top right
 * gives the content back to the page. The layer's top bar holds the `start`
 * slot on the left (the title unless given), the `center` slot in the middle
 * — on narrow screens a line of its own under the rest — and Esc with the X
 * on the right.
 *
 * The content stays mounted either way (only the wrappers' classes change),
 * so the state it holds survives the switch.
 */
defineProps<InPageFullscreenProps>()
const open = defineModel<boolean>('open', { default: false })

const { t } = useTableI18n()

// While a menu, popover, select or dialog is open (Reka marks each one with
// data-dismissable-layer), Esc closes that first; the next Esc leaves.
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) {
    return
  }
  if (document.querySelector('[data-dismissable-layer]') !== null) {
    return
  }

  event.preventDefault()
  open.value = false
}

useEventListener(() => (open.value ? document : null), 'keydown', onKeydown)

// Leaving by the X drops focus with it: hand it back to where it was before
// opening (the toggle, as a rule) instead of to the page's body.
let returnFocus: HTMLElement | null = null

watch(open, (value) => {
  if (value) {
    returnFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    return
  }

  const target = returnFocus
  returnFocus = null

  void nextTick(() => {
    const lost =
      document.activeElement === null || document.activeElement === document.body

    if (lost && target?.isConnected) {
      target.focus({ preventScroll: true })
    }
  })
})
</script>

<template>
  <div :class="open ? 'fixed inset-0 z-[35] flex flex-col bg-default' : undefined">
    <div
      v-if="open"
      class="flex min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-default px-4 py-2 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
    >
      <div class="flex min-w-0 items-center lg:justify-self-start">
        <slot name="start">
          <p
            v-if="title"
            class="min-w-0 truncate text-sm font-semibold text-highlighted"
          >
            {{ title }}
          </p>
        </slot>
      </div>

      <!-- Centred between the two sides; on narrow screens under them. -->
      <div
        v-if="$slots.center"
        class="order-last flex w-full min-w-0 justify-center lg:order-none lg:w-auto"
      >
        <slot name="center" />
      </div>
      <div
        v-else
        class="hidden lg:block"
      />

      <div class="ms-auto flex shrink-0 items-center gap-2 lg:justify-self-end">
        <UKbd
          value="escape"
          class="hidden sm:inline-flex"
        />
        <UButton
          icon="i-heroicons-x-mark"
          color="neutral"
          variant="ghost"
          size="sm"
          :aria-label="t('close')"
          @click="open = false"
        />
      </div>
    </div>

    <div :class="open ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6' : undefined">
      <slot />
    </div>
  </div>
</template>
