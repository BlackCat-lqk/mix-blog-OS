<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { TranslationLanguage } from '@/tsInterface/index'
import { maxTranslationBytes, translationLanguages } from '@/server/translation'
import { useTranslation } from './useTranslation'

const props = withDefaults(
  defineProps<{
    article?: HTMLElement
    container?: HTMLElement
    contextKey: string
    active?: boolean
  }>(),
  { active: true },
)
const { text, target, result, loading, error, selectText, changeTarget, translate, clear } =
  useTranslation()
const panel = ref<HTMLElement>()
const position = ref({ left: 12, top: 12 })
const overLimit = computed(() => new TextEncoder().encode(text.value).length > maxTranslationBytes)
let selecting = false
let anchor: DOMRect | undefined
let observer: ResizeObserver | undefined

function close() {
  clear()
  anchor = undefined
}
function placePanel() {
  const container = props.container
  if (!container || !anchor || !panel.value) return
  const bounds = container.getBoundingClientRect()
  const width = panel.value.offsetWidth
  const height = panel.value.offsetHeight
  const left = Math.min(
    Math.max(12, anchor.left + anchor.width / 2 - bounds.left - width / 2),
    Math.max(12, bounds.width - width - 12),
  )
  const below = anchor.bottom - bounds.top + 9
  const top = below + height <= bounds.height - 12 ? below : anchor.top - bounds.top - height - 9
  position.value = { left, top: Math.max(12, Math.min(top, bounds.height - height - 12)) }
}
function captureSelection() {
  if (!props.active || selecting || panel.value?.contains(document.activeElement)) return
  const selection = window.getSelection()
  const article = props.article
  if (!article || !selection || selection.isCollapsed || selection.rangeCount !== 1) {
    close()
    return
  }
  const range = selection.getRangeAt(0)
  if (!article.contains(range.startContainer) || !article.contains(range.endContainer)) {
    close()
    return
  }
  for (const node of [range.startContainer, range.endContainer]) {
    const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement
    if (element?.closest('button, input, select, .reader-end')) {
      close()
      return
    }
  }
  const value = selection.toString().trim()
  const rect = range.getBoundingClientRect()
  const articleBounds = article.getBoundingClientRect()
  if (
    !value ||
    !rect.height ||
    rect.bottom <= articleBounds.top ||
    rect.top >= articleBounds.bottom
  ) {
    close()
    return
  }
  anchor = rect
  if (text.value !== value) selectText(value)
  void nextTick(placePanel)
}
function onPointerDown(event: PointerEvent) {
  if (panel.value?.contains(event.target as Node)) return
  selecting = props.article?.contains(event.target as Node) ?? false
  close()
}
function onPointerUp(event: PointerEvent) {
  selecting = false
  if (!panel.value?.contains(event.target as Node) && props.article?.contains(event.target as Node))
    captureSelection()
}
function onKeydown(event: KeyboardEvent) {
  if (text.value && event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close()
    props.article?.focus({ preventScroll: true })
  }
}
function onTargetChange(event: Event) {
  changeTarget((event.target as HTMLSelectElement).value as TranslationLanguage)
}
watch(
  () => props.article,
  (article, previous) => {
    previous?.removeEventListener('scroll', close)
    article?.addEventListener('scroll', close, { passive: true })
  },
  { immediate: true },
)
watch(
  () => props.container,
  (container) => {
    observer?.disconnect()
    if (!container) return
    let previous = container.getBoundingClientRect()
    observer = new ResizeObserver(() => {
      const current = container.getBoundingClientRect()
      if (current.width !== previous.width || current.height !== previous.height) close()
      previous = current
    })
    observer.observe(container)
  },
  { immediate: true },
)
watch([() => props.contextKey, () => props.active], close)
watch([loading, error, result], () => void nextTick(placePanel))
onMounted(() => {
  document.addEventListener('selectionchange', captureSelection)
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('pointerup', onPointerUp)
  document.addEventListener('keydown', onKeydown, true)
  window.addEventListener('resize', close)
})
onBeforeUnmount(() => {
  document.removeEventListener('selectionchange', captureSelection)
  document.removeEventListener('pointerdown', onPointerDown, true)
  document.removeEventListener('pointerup', onPointerUp)
  document.removeEventListener('keydown', onKeydown, true)
  window.removeEventListener('resize', close)
  props.article?.removeEventListener('scroll', close)
  observer?.disconnect()
})
</script>

<template>
  <div v-if="text" class="translation-layer">
    <section
      ref="panel"
      class="translation-panel"
      role="dialog"
      aria-label="划词翻译"
      :style="{ left: `${position.left}px`, top: `${position.top}px` }"
      :aria-busy="loading"
    >
      <header class="translation-header">
        <span
          ><svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.3"
            aria-hidden="true"
          >
            <path d="M2 4h10M7 2v2m3 0c0 5-3 8-7 10m1-7c1 3 3 5 6 6m1 4 4-10 4 10m-6.5-3h5" /></svg
          >划词翻译</span
        ><button type="button" aria-label="关闭划词翻译" @pointerdown.prevent @click="close">
          ×
        </button>
      </header>
      <blockquote class="translation-original">{{ text }}</blockquote>
      <div class="translation-actions">
        <label
          ><span>翻译为</span
          ><select :value="target" aria-label="翻译目标语言" @change="onTargetChange">
            <option value="zh-CN">中文</option>
            <option value="en">English</option>
          </select></label
        ><button
          class="translate-button"
          type="button"
          :disabled="loading || overLimit"
          @pointerdown.prevent
          @click="translate"
        >
          {{ loading ? '翻译中…' : error ? '重试' : '翻译'
          }}<span v-if="!loading" aria-hidden="true"> ↗</span>
        </button>
      </div>
      <p v-if="overLimit" class="translation-error" role="alert">
        选中文字过长，请缩短后重试（最多 500 字节，约 160 个汉字）。
      </p>
      <div v-else-if="loading" class="translation-loading" role="status">
        <span></span>正在翻译所选文字…
      </div>
      <div v-else-if="result" class="translation-result" aria-live="polite">
        <span class="translation-direction"
          >{{ translationLanguages[result.source] }} → {{ translationLanguages[result.target]
          }}<template v-if="result.source === result.target"> · 原文已是目标语言</template></span
        >
        <p>{{ result.text }}</p>
      </div>
      <p v-else-if="error" class="translation-error" role="alert">{{ error }}</p>
      <footer class="translation-note">
        <a href="https://mymemory.translated.net/" target="_blank" rel="noopener noreferrer"
          >MyMemory</a
        >
        · 点击翻译后仅发送选中文字
      </footer>
    </section>
  </div>
</template>

<style scoped lang="scss">
.translation-layer {
  position: absolute;
  inset: 0;
  z-index: 20;
  pointer-events: none;
}
.translation-panel {
  position: absolute;
  width: min(340px, calc(100% - 24px));
  max-height: calc(100% - 24px);
  padding: 14px;
  overflow-y: auto;
  scrollbar-width: thin;
  pointer-events: auto;
  color: var(--reader-ink);
  background: var(--reader-paper);
  border: 1px solid #95866e35;
  border-radius: 13px;
  box-shadow:
    0 10px 36px #30231626,
    0 2px 7px #3023160c;
  font:
    12px/1.6 -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    'PingFang SC',
    'Microsoft YaHei',
    sans-serif;
}
.translation-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 11px;
}
.translation-header > span {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--reader-muted);
  font-size: 11px;
  font-weight: 500;
}
.translation-header svg {
  width: 17px;
  height: 17px;
}
.translation-header button {
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #92836b0e;
  color: var(--reader-muted);
  font-size: 18px;
  cursor: pointer;
}
.translation-original {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  margin: 0 0 13px;
  padding: 8px 10px;
  overflow: hidden;
  border-left: 2px solid #b68a5b55;
  border-radius: 0 5px 5px 0;
  background: #92836b08;
  font-family: 'Iowan Old Style', 'Songti SC', SimSun, Georgia, serif;
  font-size: 13px;
  line-height: 1.8;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.translation-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.translation-actions label {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--reader-muted);
  font-size: 10px;
}
.translation-actions select {
  min-width: 83px;
  max-width: 115px;
  padding: 5px 7px;
  border: 1px solid #95866e2b;
  border-radius: 6px;
  background: var(--reader-paper);
  color: var(--reader-ink);
  font-size: 11px;
  cursor: pointer;
}
.translate-button {
  padding: 6px 13px;
  border: 0;
  border-radius: 7px;
  background: #ad62371a;
  color: #bc6b3d;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
}
.translate-button:disabled {
  opacity: 0.45;
  cursor: default;
}
.translation-result,
.translation-error,
.translation-loading {
  margin-top: 13px;
  padding-top: 11px;
  border-top: 1px solid #92836b22;
}
.translation-direction {
  color: var(--reader-muted);
  font-size: 9px;
}
.translation-result p {
  margin: 7px 0 0;
  font-size: 14px;
  line-height: 1.8;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.translation-error {
  color: #c27850;
  font-size: 11px;
  line-height: 1.7;
}
.translation-loading {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--reader-muted);
  font-size: 11px;
}
.translation-loading > span {
  width: 12px;
  height: 12px;
  border: 1px solid #92836b30;
  border-top-color: #b87948;
  border-radius: 50%;
  animation: translation-spin 1s linear infinite;
}
.translation-note {
  margin-top: 12px;
  color: var(--reader-muted);
  font-size: 9px;
  opacity: 0.8;
}
.translation-note a {
  color: inherit;
  text-underline-offset: 2px;
}
button:focus-visible,
select:focus-visible {
  outline: 2px solid #b87948;
  outline-offset: 3px;
}
@keyframes translation-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .translation-loading > span {
    animation: none;
  }
}
</style>
