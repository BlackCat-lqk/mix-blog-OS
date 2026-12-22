<script setup lang="ts">
import type { ToolDefinition } from './catalog'
import ToolIcon from './ToolIcon.vue'
defineProps<{ tool: ToolDefinition; favorite: boolean; compact?: boolean }>()
defineEmits<{ open: []; favorite: [] }>()
</script>

<template>
  <article class="tool-card" :class="{ 'tool-card--compact': compact }">
    <button class="tool-card__open" type="button" @click="$emit('open')">
      <span class="tool-card__icon"><ToolIcon :name="tool.icon" /></span>
      <span class="tool-card__category">{{ tool.category }}</span>
      <strong>{{ tool.name }}</strong>
      <span class="tool-card__description">{{ tool.description }}</span>
      <span class="tool-card__action">打开工具 <ToolIcon name="arrow" /></span>
    </button>
    <button
      class="tool-card__favorite"
      type="button"
      :aria-label="`${favorite ? '取消收藏' : '收藏'}${tool.name}`"
      :aria-pressed="favorite"
      :title="favorite ? '取消收藏' : '收藏工具'"
      @click="$emit('favorite')"
    >
      <ToolIcon name="star" />
    </button>
  </article>
</template>

<style scoped lang="scss">
.tool-card {
  position: relative;
  min-width: 0;
  border: 1px solid var(--material-stroke);
  border-radius: 16px;
  background: var(--material-card);
  overflow: hidden;
}
.tool-card__open {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  height: 100%;
  padding: 24px;
  border: 0;
  background: transparent;
  color: var(--app-text);
  text-align: left;
  cursor: pointer;
}
.tool-card__open:hover {
  background: var(--app-hover);
}
.tool-card__open:focus-visible {
  outline-offset: -3px;
}
.tool-card__icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--app-selected);
  color: var(--app-accent);
}
.tool-card__icon svg {
  width: 26px;
  height: 26px;
}
.tool-card__category,
.tool-card__description {
  color: var(--app-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}
.tool-card__category {
  margin-top: 6px;
}
strong {
  font-size: 18px;
}
.tool-card__action {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  color: var(--app-accent);
  font-size: 13px;
  font-weight: 600;
}
.tool-card__action svg {
  width: 16px;
  height: 16px;
}
.tool-card__favorite {
  position: absolute;
  top: 12px;
  right: 12px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 12px;
  color: var(--app-text-secondary);
  background: transparent;
  cursor: pointer;
}
.tool-card__favorite:hover {
  background: var(--app-selected);
}
.tool-card__favorite[aria-pressed='true'] {
  color: var(--app-warm);
}
.tool-card__favorite[aria-pressed='true'] svg {
  fill: var(--app-warm-soft);
}
.tool-card__favorite svg {
  width: 21px;
  height: 21px;
}
.tool-card--compact .tool-card__open {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: 6px 12px;
  min-height: 88px;
  padding: 16px 60px 16px 16px;
}
.tool-card--compact .tool-card__icon {
  grid-row: 1 / 3;
  width: 40px;
  height: 40px;
  align-self: center;
  border-radius: 12px;
}
.tool-card--compact strong {
  align-self: end;
  font-size: 14px;
}
.tool-card--compact .tool-card__action {
  margin: 0;
  font-size: 12px;
}
.tool-card--compact .tool-card__category,
.tool-card--compact .tool-card__description {
  display: none;
}
.tool-card--compact .tool-card__favorite {
  top: 22px;
  right: 8px;
}
</style>
