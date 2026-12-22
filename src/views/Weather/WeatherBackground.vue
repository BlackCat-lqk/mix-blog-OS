<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { weatherAtmosphere } from './atmosphere'

const props = withDefaults(
  defineProps<{ code: number | null; isDay?: boolean; active?: boolean }>(),
  {
    isDay: true,
    active: true,
  },
)
const scene = computed(() => weatherAtmosphere(props.code, props.isDay))
const pageVisible = ref(true)
const updateVisibility = () => {
  pageVisible.value = document.visibilityState !== 'hidden'
}
onMounted(() => {
  updateVisibility()
  document.addEventListener('visibilitychange', updateVisibility)
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', updateVisibility))
// Deterministic positions avoid flicker when the forecast refreshes.
const particleStyle = (index: number) => ({
  left: `${(index * 37) % 103}%`,
  '--delay': `${-((index * 13) % 31) / 3}s`,
  '--speed': `${scene.value.precipitation === 'snow' ? 7 + (index % 6) : scene.value.precipitation === 'rain' ? 0.7 + (index % 5) * 0.13 : 1.6 + (index % 4) * 0.3}s`,
  '--drift': `${(index % 2 ? 1 : -1) * (24 + (index % 5) * 12)}px`,
  '--size': `${scene.value.precipitation === 'snow' ? 3 + (index % 4) : 2 + (index % 3)}px`,
})
</script>

<template>
  <div
    class="weather-background"
    :class="{
      'weather-background--paused': !active || !pageVisible,
      'weather-background--heavy': scene.heavy,
    }"
    :data-weather="scene.kind"
    :data-night="scene.night"
    aria-hidden="true"
  >
    <div v-if="scene.stars" class="sky-stars">
      <i
        v-for="star in 18"
        :key="star"
        :style="{
          left: `${(star * 29) % 97}%`,
          top: `${(star * 17) % 58}%`,
          opacity: 0.35 + (star % 4) * 0.18,
        }"
      ></i>
    </div>
    <div
      v-if="scene.luminary"
      :key="scene.luminary"
      class="sky-luminary"
      :class="`sky-luminary--${scene.luminary}`"
    >
      <span></span>
    </div>
    <div v-if="scene.clouds" class="sky-clouds">
      <svg
        v-for="cloud in scene.clouds"
        :key="cloud"
        class="sky-cloud"
        viewBox="0 0 600 240"
        :style="{ '--cloud-index': cloud }"
      >
        <path
          d="M78 211C-4 211-6 112 68 106 58 37 155 2 206 57 258-22 396 3 414 89 501 44 581 101 568 165 611 201 575 233 521 226L78 227Z"
          fill="currentColor"
        />
      </svg>
    </div>
    <div v-if="scene.fog" class="sky-fog"><i></i><i></i><i></i></div>
    <div
      v-if="scene.particles"
      :key="scene.precipitation"
      class="sky-precipitation"
      :class="`sky-precipitation--${scene.precipitation}`"
    >
      <i
        v-for="particle in scene.particles"
        :key="particle"
        class="sky-particle"
        :style="particleStyle(particle)"
      ></i>
    </div>
    <svg v-if="scene.lightning" class="sky-lightning" viewBox="0 0 140 320">
      <path
        d="m90 0-46 120 34-7-39 102 28-9-27 114 70-145-31 8 41-107-34 9L120 0Z"
        fill="currentColor"
      />
    </svg>
    <div v-if="scene.frost" class="sky-frost"></div>
    <div class="sky-shade"></div>
  </div>
</template>

<style scoped lang="scss">
.weather-background {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  container: weather-scene / size;
}
.sky-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, #0b203414, #081c322b 55%, #091b352e);
}
.sky-luminary {
  position: absolute;
  top: 4%;
  right: 6%;
  width: clamp(170px, 35cqw, 380px);
  aspect-ratio: 1;
  border-radius: 50%;
  animation: sky-breathe 14s ease-in-out infinite alternate;
}
.sky-luminary--sun {
  background: radial-gradient(circle, #ffe9a14d, #ffe4a11c 37%, transparent 70%);
}
.sky-luminary--sun span {
  position: absolute;
  inset: 36%;
  border-radius: 50%;
  background: #fff2bd;
  box-shadow:
    0 0 40px 15px #ffdf9245,
    0 0 100px 35px #ffd8861c;
}
.sky-luminary--sun::after {
  content: '';
  position: absolute;
  inset: -40%;
  background: conic-gradient(
    from 10deg,
    transparent,
    #ffe5a017 12deg,
    transparent 28deg,
    transparent 50deg,
    #ffe5a012 66deg,
    transparent 83deg,
    transparent 110deg,
    #ffe5a014 125deg,
    transparent 140deg
  );
  border-radius: 50%;
}
.sky-luminary--moon {
  top: 0;
  right: 3%;
  background: radial-gradient(circle, #cbd8ff24, transparent 65%);
}
.sky-luminary--moon span {
  position: absolute;
  inset: 38%;
  border-radius: 50%;
  background: radial-gradient(circle at 36% 30%, #fff9dd, #dce4ef);
  box-shadow: 0 0 38px #dce9ff30;
}
.sky-luminary--moon span::after {
  content: '';
  position: absolute;
  inset: 15% 27% 47% 16%;
  border-radius: 50%;
  background: #c1ccdf36;
  box-shadow: 18px 22px 0 -4px #a7bbd326;
}
.sky-stars {
  position: absolute;
  inset: 0;
  animation: sky-twinkle 7s ease-in-out infinite alternate;
}
.sky-stars i {
  position: absolute;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: #eff5ff;
  box-shadow: 0 0 5px #d9e7ff80;
}
.sky-stars i:nth-child(3n) {
  width: 3px;
  height: 3px;
}
.sky-clouds {
  position: absolute;
  inset: 0;
}
.sky-cloud {
  position: absolute;
  top: calc(-10% + var(--cloud-index) * 10%);
  left: calc(-42% + var(--cloud-index) * 24%);
  width: clamp(240px, 60cqw, 720px);
  height: auto;
  color: var(--weather-cloud, #d9e5f3);
  opacity: 0.12;
  filter: blur(12px);
  animation: sky-cloud-drift calc(35s + var(--cloud-index) * 9s) ease-in-out infinite alternate;
  animation-delay: calc(var(--cloud-index) * -11s);
}
.sky-cloud:nth-child(even) {
  top: calc(10% + var(--cloud-index) * 7%);
  opacity: 0.16;
  animation-direction: alternate-reverse;
}
[data-weather='partly-cloudy'] .sky-cloud {
  opacity: 0.18;
}
[data-weather='storm'] .sky-cloud {
  opacity: 0.22;
}
.sky-precipitation {
  position: absolute;
  inset: 0;
}
.sky-particle {
  position: absolute;
  top: -70px;
  width: 1px;
  height: 30px;
  border-radius: 4px;
  background: linear-gradient(transparent, #d4eaff94);
  animation: sky-rain var(--speed) linear var(--delay) infinite;
}
.weather-background--heavy .sky-precipitation--rain .sky-particle {
  height: 46px;
  opacity: 0.8;
}
.sky-precipitation--rain .sky-particle:nth-child(3n) {
  opacity: 0.4;
}
.sky-precipitation--snow .sky-particle {
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: #eef8ffb3;
  box-shadow: 0 0 3px #e8f6ff40;
  animation-name: sky-snow;
}
.sky-precipitation--snow .sky-particle:nth-child(3n) {
  opacity: 0.5;
}
.sky-precipitation--ice .sky-particle {
  width: 2px;
  height: 13px;
  background: #b8eaff9c;
  animation-name: sky-rain;
}
.sky-precipitation--hail .sky-particle {
  width: var(--size);
  height: calc(var(--size) + 2px);
  border: 1px solid #e4f4ffb0;
  border-radius: 2px;
  background: #b8d9ed80;
  animation-name: sky-hail;
}
.sky-fog {
  position: absolute;
  inset: 0;
}
.sky-fog i {
  position: absolute;
  inset: 8% -20% 42%;
  border-radius: 50%;
  background: radial-gradient(ellipse, #c9dfec26, #c9dfec0a 45%, transparent 70%);
  animation: sky-fog-drift 24s ease-in-out infinite alternate;
}
.sky-fog i:nth-child(2) {
  inset: 37% -25% 12%;
  animation-delay: -12s;
  animation-direction: alternate-reverse;
}
.sky-fog i:nth-child(3) {
  inset: 62% -15% -10%;
  animation-delay: -8s;
}
.sky-frost {
  position: absolute;
  inset: 0;
  border: 1px solid #e4f6ff24;
  background:
    radial-gradient(ellipse at 0 100%, #dcf3ff2b, transparent 40%),
    radial-gradient(ellipse at 100% 100%, #d1eeff29, transparent 40%);
}
.sky-lightning {
  position: absolute;
  top: -5%;
  right: 12%;
  width: 100px;
  height: 230px;
  color: #d8deff;
  opacity: 0.1;
  animation: sky-distant-lightning 12s ease-in-out infinite;
}
@keyframes sky-breathe {
  from {
    transform: scale(1) translateY(0);
    opacity: 0.8;
  }
  to {
    transform: scale(1.06) translateY(-8px);
    opacity: 1;
  }
}
@keyframes sky-twinkle {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 0.9;
  }
}
@keyframes sky-cloud-drift {
  from {
    transform: translate3d(-7%, 0, 0);
  }
  to {
    transform: translate3d(13%, 10px, 0);
  }
}
@keyframes sky-rain {
  from {
    transform: translate3d(0, -30px, 0) rotate(14deg);
  }
  to {
    transform: translate3d(-100px, calc(100cqh + 110px), 0) rotate(14deg);
  }
}
@keyframes sky-snow {
  0% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(var(--drift), 50cqh, 0);
  }
  100% {
    transform: translate3d(0, calc(100cqh + 90px), 0);
  }
}
@keyframes sky-hail {
  from {
    transform: translate3d(0, 0, 0) rotate(0);
  }
  to {
    transform: translate3d(-60px, calc(100cqh + 90px), 0) rotate(160deg);
  }
}
@keyframes sky-fog-drift {
  from {
    transform: translate3d(-6%, 0, 0);
  }
  to {
    transform: translate3d(8%, -4%, 0);
  }
}
// A slow, low-opacity distant glow avoids a full-screen or strobing flash.
@keyframes sky-distant-lightning {
  0%,
  55%,
  100% {
    opacity: 0;
  }
  70% {
    opacity: 0.23;
  }
  83% {
    opacity: 0.04;
  }
}
.weather-background--paused *,
.weather-background--paused *::after {
  animation-play-state: paused;
}
@container weather-scene (max-width: 500px) {
  .sky-particle:nth-child(n + 25) {
    display: none;
  }
  .sky-cloud:nth-child(n + 4) {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .weather-background *,
  .weather-background *::after {
    animation: none;
  }
  .sky-precipitation,
  .sky-lightning {
    display: none;
  }
  .sky-cloud {
    transform: none;
  }
}
</style>
