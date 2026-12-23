<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { DotLottie } from '@lottiefiles/dotlottie-web'
import animationUrl from '@/assets/lottie/404/error404page.lottie?url'

const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
const playing = ref(false)
const failed = ref(false)
let player: DotLottie | undefined
let disposed = false
let motion: MediaQueryList | undefined

function updatePlayback() {
  if (!player?.isLoaded) return
  if (document.hidden || motion?.matches) {
    player.pause()
    if (motion?.matches) player.setFrame(Math.min(30, player.totalFrames - 1))
  } else player.play()
  playing.value = player.isPlaying
}
function fail() {
  failed.value = true
  ready.value = false
  playing.value = false
  player?.destroy()
  player = undefined
}
onMounted(async () => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', updatePlayback)
  document.addEventListener('visibilitychange', updatePlayback)
  try {
    const [{ DotLottie }, { default: wasmUrl }] = await Promise.all([
      import('@lottiefiles/dotlottie-web'),
      import('@lottiefiles/dotlottie-web/dotlottie-player.wasm?url'),
    ])
    if (disposed || !canvas.value) return
    DotLottie.setWasmUrl(wasmUrl)
    player = new DotLottie({
      canvas: canvas.value,
      src: animationUrl,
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
    player.addEventListener('loadError', fail)
    player.addEventListener('renderError', fail)
  } catch {
    if (!disposed) fail()
  }
})
onBeforeUnmount(() => {
  disposed = true
  player?.destroy()
  player = undefined
  motion?.removeEventListener('change', updatePlayback)
  document.removeEventListener('visibilitychange', updatePlayback)
})
</script>

<template>
  <div
    class="not-found-animation"
    aria-hidden="true"
    :data-ready="ready"
    :data-playing="playing"
    :data-failed="failed"
  >
    <span v-if="!ready" class="not-found-animation__fallback">404</span>
    <canvas ref="canvas" :class="{ 'is-ready': ready }" />
  </div>
</template>

<style scoped>
.not-found-animation {
  position: relative;
  width: 100%;
  height: clamp(200px, 36vw, 340px);
}
.not-found-animation canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
}
.not-found-animation canvas.is-ready {
  opacity: 1;
}
.not-found-animation__fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--app-accent);
  font-size: clamp(80px, 16vw, 128px);
  font-weight: 700;
  line-height: 1;
}
</style>
