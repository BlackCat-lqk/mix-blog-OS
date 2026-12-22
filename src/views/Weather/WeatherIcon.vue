<script setup lang="ts">
import { computed } from 'vue'
import { weatherConditions } from '@/server/weather'

const props = withDefaults(defineProps<{ code: number | null; isDay?: boolean }>(), { isDay: true })
const conditions = computed(() => weatherConditions(props.code, props.isDay))
const cloudy = computed(() =>
  ['partly-cloudy', 'cloudy', 'fog', 'rain', 'snow', 'storm'].includes(conditions.value.kind),
)
</script>

<template>
  <svg viewBox="0 0 64 64" class="weather-icon" role="img" :aria-label="conditions.label">
    <template v-if="conditions.kind === 'clear' || conditions.kind === 'partly-cloudy'">
      <g v-if="isDay" fill="#ffcf63" stroke="#ffcf63" stroke-width="2.5" stroke-linecap="round">
        <circle cx="27" cy="26" r="11" stroke="none" />
        <path d="M27 7v4m0 30v4M8 26h4m30 0h4M13.5 12.5l3 3m21 21 3 3m0-27-3 3m-21 21-3 3" />
      </g>
      <path v-else d="M37 11a19 19 0 1 0 11 30A18 18 0 0 1 37 11Z" fill="#f2edc8" />
    </template>
    <path
      v-if="cloudy"
      d="M17 44a10 10 0 0 1-1-20 14 14 0 0 1 27-2 11 11 0 1 1 4 22Z"
      fill="#eff5ff"
    />
    <path
      v-if="conditions.kind === 'rain'"
      d="m21 49-3 6m14-6-3 6m14-6-3 6"
      stroke="#81d3ff"
      stroke-width="3"
      stroke-linecap="round"
    />
    <path v-if="conditions.kind === 'storm'" d="m34 40-10 13h8l-3 9 14-16h-9l4-6Z" fill="#ffcf63" />
    <g v-if="conditions.kind === 'snow'" fill="#e0f4ff">
      <circle cx="20" cy="53" r="2.5" />
      <circle cx="32" cy="57" r="2.5" />
      <circle cx="44" cy="52" r="2.5" />
    </g>
    <path
      v-if="conditions.kind === 'fog'"
      d="M14 49h37M19 55h28"
      stroke="#c7d9ef"
      stroke-width="3"
      stroke-linecap="round"
    />
    <text
      v-if="conditions.kind === 'unknown'"
      x="32"
      y="43"
      text-anchor="middle"
      fill="currentColor"
      font-size="32"
    >
      —
    </text>
  </svg>
</template>

<style scoped>
.weather-icon {
  display: block;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  filter: drop-shadow(0 2px 4px #071c4820);
}
</style>
