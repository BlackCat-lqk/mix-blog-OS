<script setup lang="ts">
import type { ToolDefinition } from './catalog'
import ToolIcon from './ToolIcon.vue'
defineProps<{ tool: ToolDefinition; favorite: boolean }>()
defineEmits<{ open: []; favorite: [] }>()
</script>
<template>
  <article class="tool-card">
    <button class="tool-card__open" type="button" :title="tool.description" @click="$emit('open')">
      <span class="tool-card__icon">
        <svg v-if="tool.id === 'file-converter'" viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <rect x="5" y="8" width="29" height="35" rx="7" fill="#237dff" />
          <path
            d="M13 34l7-8 5 5 4-4"
            stroke="white"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <circle cx="25" cy="18" r="3" fill="#f8c746" />
          <rect x="45" y="38" width="29" height="35" rx="7" fill="#8661ee" />
          <path
            d="M53 48h13m-13 7h13m-13 7h8"
            stroke="white"
            stroke-width="3"
            stroke-linecap="round"
          />
          <path
            d="M46 13c12 0 20 7 22 16m-7-5 7 6 5-8M33 67c-12 0-20-7-22-16m7 5-7-6-5 8"
            stroke="#168bff"
            stroke-width="4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <ToolIcon v-else :name="tool.icon" />
      </span>
      <strong>{{ tool.name }}</strong>
    </button>
    <button
      class="tool-card__favorite"
      type="button"
      :aria-label="`${favorite ? '取消收藏' : '收藏'}${tool.name}`"
      :aria-pressed="favorite"
      :title="favorite ? '取消收藏' : '收藏工具'"
      @click="$emit('favorite')"
    >
      <ToolIcon name="heart" />
    </button>
  </article>
</template>
<style scoped lang="scss">
.tool-card {
  position: relative;
  min-width: 0;
  border: 1px solid var(--material-stroke);
  border-top-color: var(--xtools-rim);
  border-radius: 19px;
  background: linear-gradient(
    155deg,
    var(--app-surface) 30%,
    color-mix(in srgb, var(--app-surface) 84%, var(--app-selected))
  );
  box-shadow:
    inset 0 1px 0 var(--xtools-rim),
    inset 0 -3px 0 rgb(26 34 65 / 4%),
    0 3px 5px rgb(22 29 58 / 5%),
    0 12px 24px var(--xtools-elevation);
  overflow: hidden;
  transition: box-shadow var(--app-motion-fast);
}
.tool-card:hover {
  box-shadow:
    inset 0 1px 0 var(--xtools-rim),
    inset 0 -3px 0 rgb(26 34 65 / 4%),
    0 5px 8px rgb(22 29 58 / 7%),
    0 18px 34px var(--xtools-elevation);
}
.tool-card__open {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  width: 100%;
  min-height: 170px;
  padding: 24px 14px 20px;
  border: 0;
  color: var(--app-text);
  background: transparent;
  cursor: pointer;
}
.tool-card__open:focus-visible {
  outline-offset: -4px;
}
.tool-card__open:active {
  background: var(--app-hover);
}
.tool-card__icon {
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  color: var(--app-accent);
  filter: drop-shadow(0 6px 5px rgb(39 63 135 / 22%));
}
.tool-card__icon svg {
  width: 76px;
  height: 76px;
}
.tool-card strong {
  font-size: 17px;
  line-height: 1.5;
  font-weight: 400;
  text-align: center;
}
.tool-card__favorite {
  position: absolute;
  top: 3px;
  right: 3px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #9299a4;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition:
    opacity var(--app-motion-fast),
    color var(--app-motion-fast);
}
.tool-card:hover .tool-card__favorite,
.tool-card:focus-within .tool-card__favorite,
.tool-card__favorite[aria-pressed='true'] {
  opacity: 1;
  pointer-events: auto;
}
.tool-card__favorite svg {
  width: 20px;
  height: 20px;
  fill: currentColor;
}
.tool-card__favorite[aria-pressed='true'] {
  color: var(--xtools-heart, #e63b4a);
}
.tool-card__favorite:hover {
  background: var(--app-hover);
}
@media (hover: none), (pointer: coarse) {
  .tool-card__favorite {
    opacity: 1;
    pointer-events: auto;
  }
}
</style>
