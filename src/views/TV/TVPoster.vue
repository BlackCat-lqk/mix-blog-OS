<script setup lang="ts">
import { ref, watch } from 'vue'
import type { TVMovie } from '@/tsInterface/index'
const props = defineProps<{ movie: TVMovie; eager?: boolean }>()
const failed = ref(false)
watch(() => props.movie.poster, () => { failed.value = false })
</script>

<template>
  <div class="tv-poster" :class="{ 'tv-poster--local': movie.source === 'local' }">
    <img v-if="movie.poster && !failed" :src="movie.poster" alt="" :loading="eager ? 'eager' : 'lazy'" decoding="async" @error="failed = true" />
    <div v-else class="poster-placeholder"><span class="poster-orbit"></span><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><rect x="4" y="8" width="32" height="23" rx="4" /><path d="m17 15 9 5-9 5ZM14 36h12" /></svg><span>{{ movie.title }}</span></div>
    <span class="poster-label">{{ movie.source === 'sample' ? 'BLENDER OPEN MOVIE' : 'MY LIBRARY' }}</span>
  </div>
</template>

<style scoped lang="scss">
.tv-poster { position: relative; width: 100%; height: 100%; aspect-ratio: 16 / 9; overflow: hidden; background: radial-gradient(ellipse at 70% 20%, #34494b, #172023 55%, #101214); isolation: isolate; }.tv-poster img { width: 100%; height: 100%; object-fit: cover; }.tv-poster--local { background: radial-gradient(ellipse at 80% 10%, #4d466c, #282438 55%, #17171d); }.poster-label { position: absolute; top: 10px; left: 12px; color: #fff; text-shadow: 0 1px 4px #000b; font-size: 7px; font-weight: 700; letter-spacing: 1.5px; }.poster-placeholder { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: #a3abb2; }.poster-placeholder svg { width: 35px; height: 35px; }.poster-placeholder > span:last-child { z-index: 1; max-width: 80%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 14px; font-weight: 300; letter-spacing: 2px; }.poster-orbit { position: absolute; width: 70%; aspect-ratio: 1; border-radius: 50%; border: 1px solid #ffffff0c; box-shadow: 0 0 0 30px #ffffff03, 0 0 0 60px #ffffff02; }
</style>
