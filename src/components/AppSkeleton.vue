<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'grid' | 'list' | 'cards' | 'weather' | 'text'
    count?: number
    label?: string
  }>(),
  { variant: 'list', count: 6, label: '正在加载内容…' },
)
</script>

<template>
  <div
    class="app-skeleton"
    :class="`app-skeleton--${variant}`"
    role="status"
    :aria-label="label"
    aria-busy="true"
  >
    <span class="skeleton-announcement">{{ label }}</span>
    <div v-for="index in count" :key="index" class="skeleton-item" aria-hidden="true">
      <span class="skeleton-block skeleton-image"></span>
      <span class="skeleton-lines"
        ><span class="skeleton-block skeleton-title"></span
        ><span class="skeleton-block skeleton-subtitle"></span
      ></span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.app-skeleton {
  --skeleton-base: #8e959d18;
  --skeleton-shine: #ffffff50;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 0;
  padding: 8px 0;
  pointer-events: none;
}
.skeleton-item {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 12px;
}
.skeleton-block {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: 6px;
  background: var(--skeleton-base);
}
.skeleton-block::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent 15%, var(--skeleton-shine) 50%, transparent 85%);
  transform: translateX(-100%);
  animation: skeleton-sweep 1.6s ease-in-out infinite;
}
.skeleton-image {
  flex: 0 0 38px;
  height: 38px;
  border-radius: 7px;
}
.skeleton-lines {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 9px;
}
.skeleton-title {
  width: 68%;
  height: 10px;
}
.skeleton-subtitle {
  width: 42%;
  height: 8px;
  opacity: 0.7;
}
.skeleton-item:nth-child(3n) .skeleton-title {
  width: 52%;
}
.skeleton-item:nth-child(2n) .skeleton-subtitle {
  width: 58%;
}
.app-skeleton--grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(160px, 100%), 1fr));
  gap: 5px;
  padding: 0;
}
.app-skeleton--grid .skeleton-item {
  display: block;
  aspect-ratio: 1;
}
.app-skeleton--grid .skeleton-image {
  width: 100%;
  height: 100%;
  border-radius: 4px;
}
.app-skeleton--grid .skeleton-lines {
  display: none;
}
.app-skeleton--cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 16px;
}
.app-skeleton--cards .skeleton-item {
  flex-direction: column;
  align-items: stretch;
  gap: 15px;
  padding: 18px;
  border: 1px solid var(--skeleton-base);
  border-radius: 12px;
}
.app-skeleton--cards .skeleton-lines {
  flex: none;
  padding-bottom: 6px;
}
.app-skeleton--text .skeleton-image {
  display: none;
}
.app-skeleton--text {
  gap: 16px;
  padding-block: 16px;
}
.app-skeleton--weather {
  --skeleton-base: #ffffff1c;
  --skeleton-shine: #ffffff26;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.app-skeleton--weather .skeleton-item {
  min-height: 125px;
  flex-direction: column;
  align-items: stretch;
  padding: 16px;
  border: 1px solid #ffffff18;
  border-radius: 16px;
}
.app-skeleton--weather .skeleton-item:first-of-type {
  grid-column: 1 / -1;
}
.app-skeleton--weather .skeleton-image {
  flex: 0 0 44px;
  width: 60px;
}
.app-skeleton--weather .skeleton-lines {
  flex: none;
  width: 100%;
}
.skeleton-announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
:global([data-theme='dark'] .app-skeleton) {
  --skeleton-base: #b9bfcb14;
  --skeleton-shine: #ffffff0b;
}
@keyframes skeleton-sweep {
  to {
    transform: translateX(100%);
  }
}
@container (max-width: 440px) {
  .app-skeleton--grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (prefers-reduced-motion: reduce) {
  .skeleton-block::after {
    animation: none;
    display: none;
  }
}
</style>
