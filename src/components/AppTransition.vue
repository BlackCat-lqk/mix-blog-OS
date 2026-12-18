<script setup lang="ts">
import { enterPanel, leavePanel, cancelPanel } from '@/utils/motion'
import { onBeforeUnmount } from 'vue'
withDefaults(defineProps<{ mode?: 'out-in' | 'in-out' | 'default'; appear?: boolean }>(), {
  mode: 'out-in',
  appear: true,
})
const elements = new Set<Element>()
function enter(element: Element, done: () => void) {
  elements.add(element)
  enterPanel(element, () => {
    elements.delete(element)
    done()
  })
}
function leave(element: Element, done: () => void) {
  elements.add(element)
  leavePanel(element, () => {
    elements.delete(element)
    done()
  })
}
function cancel(element: Element) {
  elements.delete(element)
  cancelPanel(element)
}
onBeforeUnmount(() => {
  elements.forEach(cancelPanel)
  elements.clear()
})
</script>

<template>
  <Transition
    :css="false"
    :mode="mode"
    :appear="appear"
    @enter="enter"
    @leave="leave"
    @enter-cancelled="cancel"
    @leave-cancelled="cancel"
  >
    <slot />
  </Transition>
</template>
