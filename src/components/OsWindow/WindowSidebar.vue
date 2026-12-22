<script setup lang="ts">
import type { WindowSidebarItem } from '@/tsInterface/index'

withDefaults(defineProps<{ items: readonly WindowSidebarItem[]; label?: string }>(), {
  label: '应用导航',
})
const selected = defineModel<string>({ required: true })
</script>

<template>
  <aside class="window-sidebar">
    <div v-if="$slots.header" class="window-sidebar__header">
      <slot name="header" />
    </div>
    <nav class="window-sidebar__menu" :aria-label="label">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="window-sidebar__item"
        :class="{ 'window-sidebar__item--active': selected === item.id }"
        :aria-current="selected === item.id ? 'page' : undefined"
        @click="selected = item.id"
      >
        <img :src="item.icon" alt="" />
        <span>{{ item.name }}</span>
      </button>
    </nav>
  </aside>
</template>

<style scoped lang="scss">
.window-sidebar {
  display: flex;
  flex: 0 0 176px;
  background: var(--material-sidebar);
  border: 1px solid var(--material-stroke);
  border-radius: 12px;
  flex-direction: column;
  min-height: 0;

  &__header {
    flex-shrink: 0;
  }

  &__menu {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 4px;
    min-height: 0;
    overflow-y: auto;
  }

  &__item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 10px 12px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--app-text-secondary);
    text-align: left;
    cursor: pointer;

    &:hover,
    &--active {
      background: var(--app-selected);
      color: var(--app-accent);
    }

    &:focus-visible {
      outline: 2px solid var(--app-accent);
      outline-offset: -2px;
      color: var(--app-accent);
    }

    &--active::before {
      content: '';
      position: absolute;
      top: 25%;
      left: 0;
      width: 3px;
      height: 50%;
      border-radius: 8px;
      background: var(--app-accent);
    }

    img {
      width: 18px;
    }
    img[src$='.svg'] {
      filter: var(--app-icon-filter);
    }

    span {
      font-size: 14px;
      font-weight: 500;
    }
  }
}
@container os-window (max-width: 560px) {
  .window-sidebar {
    flex: 0 0 auto;
    min-width: 0;
  }
  .window-sidebar__menu {
    flex-direction: row;
    overflow-x: auto;
  }
  .window-sidebar__item {
    flex-shrink: 0;
  }
  .window-sidebar__header {
    padding-inline: 4px;
  }
}
</style>
