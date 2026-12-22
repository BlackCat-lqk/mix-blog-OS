<script setup lang="ts">
defineProps<{ page: number; pageCount: number; total: number; disabled?: boolean }>()
const emit = defineEmits<{ change: [page: number] }>()
</script>

<template>
  <footer class="content-pagination" aria-label="列表分页">
    <span>共 {{ total }} 项</span>
    <div>
      <button type="button" :disabled="disabled || page <= 1" @click="emit('change', page - 1)">
        上一页
      </button>
      <span role="status">第 {{ page }} / {{ Math.max(1, pageCount) }} 页</span>
      <button
        type="button"
        :disabled="disabled || page >= pageCount"
        @click="emit('change', page + 1)"
      >
        下一页
      </button>
    </div>
  </footer>
</template>

<style scoped>
.content-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0 4px;
  color: var(--app-text-secondary);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.content-pagination > div {
  display: flex;
  align-items: center;
  gap: 10px;
}
button {
  min-height: 36px;
  padding: 8px 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-sm);
  background: var(--app-surface);
  color: inherit;
  cursor: pointer;
}
button:hover:not(:disabled) {
  background: var(--app-hover);
  color: var(--app-accent);
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
button:focus-visible {
  outline: 2px solid #0067c0;
  outline-offset: 2px;
}
</style>
