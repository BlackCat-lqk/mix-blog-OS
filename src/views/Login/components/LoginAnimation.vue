<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DotLottie } from '@lottiefiles/dotlottie-web'

const resources = Object.values(
  import.meta.glob<string>('/src/assets/lottie/login/*.{lottie,json}', {
    query: '?url',
    import: 'default',
    eager: true,
  }),
)
const source = resources[Math.floor(Math.random() * resources.length)]
const canvas = ref<HTMLCanvasElement>()
const wide = ref(false)
const ready = ref(false)
const playing = ref(false)
let player: DotLottie | undefined
let generation = 0
let viewport: MediaQueryList | undefined
let motion: MediaQueryList | undefined

function dispose() {
  player?.destroy()
  player = undefined
  ready.value = false
  playing.value = false
}
function updatePlayback() {
  if (!player?.isLoaded) return
  if (document.hidden || motion?.matches || !wide.value) {
    player.pause()
    if (motion?.matches) player.setFrame(Math.min(30, player.totalFrames - 1))
  } else player.play()
  playing.value = player.isPlaying
}
function updateViewport() {
  wide.value = viewport?.matches ?? false
}
watch(canvas, async (element) => {
  const request = ++generation
  dispose()
  if (!element || !source) return
  try {
    const [{ DotLottie }, { default: wasmUrl }] = await Promise.all([
      import('@lottiefiles/dotlottie-web'),
      import('@lottiefiles/dotlottie-web/dotlottie-player.wasm?url'),
    ])
    if (request !== generation) return
    DotLottie.setWasmUrl(wasmUrl)
    player = new DotLottie({
      canvas: element,
      src: source,
      autoplay: false,
      loop: true,
      layout: { fit: 'contain', align: [0.5, 0.5] },
      renderConfig: {
        autoResize: true,
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        freezeOnOffscreen: true,
      },
    })
    player.addEventListener('load', () => {
      ready.value = true
      updatePlayback()
    })
    player.addEventListener('loadError', dispose)
  } catch {
    // Decorative content must never prevent using the account form.
    if (request === generation) dispose()
  }
})
onMounted(() => {
  viewport = window.matchMedia('(min-width: 681px)')
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  viewport.addEventListener('change', updateViewport)
  motion.addEventListener('change', updatePlayback)
  document.addEventListener('visibilitychange', updatePlayback)
  updateViewport()
})
onBeforeUnmount(() => {
  generation++
  dispose()
  viewport?.removeEventListener('change', updateViewport)
  motion?.removeEventListener('change', updatePlayback)
  document.removeEventListener('visibilitychange', updatePlayback)
})
</script>

<template>
  <div class="login-animation" aria-hidden="true">
    <canvas
      v-if="wide"
      ref="canvas"
      :data-animation-src="source"
      :data-ready="ready"
      :data-playing="playing"
    />
  </div>
</template>

<style scoped>
/* The canvas backing-store size must not contribute to the dialog's intrinsic height. */
.login-animation {
  position: absolute;
  inset: 24px;
  min-width: 0;
  min-height: 0;
}
.login-animation canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
