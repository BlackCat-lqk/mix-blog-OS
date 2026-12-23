<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import ToolIcon from './ToolIcon.vue'
import { sliceGrid, sliceImage } from './slicing'
import type { ImageSlice } from './slicing'

const input = ref<HTMLInputElement>()
const file = shallowRef<File>()
const bitmap = shallowRef<ImageBitmap>()
const preview = ref('')
const rows = ref(3)
const columns = ref(3)
const busy = ref(false)
const reading = ref(false)
const packing = ref(false)
const dragging = ref(false)
const error = ref('')
const tiles = shallowRef<(ImageSlice & { url: string })[]>([])
const zip = ref<{ url: string; name: string }>()
let generation = 0
let request: AbortController | undefined
const presets = [
  { label: '九宫格', rows: 3, columns: 3 },
  { label: '横向三等分', rows: 3, columns: 1 },
  { label: '纵向三等分', rows: 1, columns: 3 },
  { label: '四宫格', rows: 2, columns: 2 },
]
const grid = computed(() => {
  if (!bitmap.value) return []
  try {
    return sliceGrid(bitmap.value.width, bitmap.value.height, rows.value, columns.value)
  } catch {
    return []
  }
})
const working = computed(() => busy.value || reading.value || packing.value)
function clearResults() {
  generation++
  request?.abort()
  tiles.value.forEach((tile) => URL.revokeObjectURL(tile.url))
  tiles.value = []
  if (zip.value) URL.revokeObjectURL(zip.value.url)
  zip.value = undefined
  error.value = ''
}
function reset() {
  clearResults()
  bitmap.value?.close()
  bitmap.value = undefined
  file.value = undefined
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  if (input.value) input.value.value = ''
}
async function selectFiles(files: File[]) {
  if (working.value) return
  reset()
  const id = generation
  if (files.length !== 1) {
    error.value = '请一次选择一张图片。'
    return
  }
  const selected = files[0]!
  if (!/\.(png|jpe?g|webp)$/i.test(selected.name)) {
    error.value = '请选择 PNG、JPEG 或 WebP 图片。'
    return
  }
  if (!selected.size || selected.size > 20 * 1024 * 1024) {
    error.value = '请选择非空且不超过 20 MB 的图片。'
    return
  }
  reading.value = true
  let decoded: ImageBitmap | undefined
  try {
    decoded = await createImageBitmap(selected)
    if (id !== generation) {
      decoded.close()
      return
    }
    if (
      decoded.width * decoded.height > 32_000_000 ||
      decoded.width > 16384 ||
      decoded.height > 16384
    ) {
      throw new Error('图片最大支持 3200 万像素，单边不超过 16384 像素。')
    }
    bitmap.value = decoded
    file.value = selected
    preview.value = URL.createObjectURL(selected)
  } catch (cause) {
    decoded?.close()
    if (id === generation) error.value = cause instanceof Error ? cause.message : '图片读取失败。'
  } finally {
    if (id === generation) reading.value = false
  }
}
function choose(event: Event) {
  void selectFiles(Array.from((event.target as HTMLInputElement).files ?? []))
}
function drop(event: DragEvent) {
  dragging.value = false
  if (event.dataTransfer) void selectFiles(Array.from(event.dataTransfer.files))
}
function preset(value: (typeof presets)[number]) {
  rows.value = value.rows
  columns.value = value.columns
}
async function generate() {
  if (!bitmap.value || !file.value || working.value) return
  clearResults()
  const id = generation
  const controller = new AbortController()
  request = controller
  busy.value = true
  try {
    const result = await sliceImage(
      bitmap.value,
      file.value.name,
      rows.value,
      columns.value,
      controller.signal,
    )
    if (id === generation)
      tiles.value = result.map((tile) => ({ ...tile, url: URL.createObjectURL(tile.blob) }))
  } catch (cause) {
    if (id === generation)
      error.value = cause instanceof Error ? cause.message : '切图失败，请重试。'
  } finally {
    if (id === generation) busy.value = false
  }
}
async function downloadZip() {
  if (!tiles.value.length || working.value) return
  const id = generation
  packing.value = true
  try {
    if (!zip.value) {
      const { zipSync } = await import('fflate')
      const entries = await Promise.all(
        tiles.value.map(
          async (tile) => [tile.name, new Uint8Array(await tile.blob.arrayBuffer())] as const,
        ),
      )
      if (id !== generation) return
      const bytes = zipSync(Object.fromEntries(entries), { level: 0 })
      zip.value = {
        url: URL.createObjectURL(
          new Blob([Uint8Array.from(bytes).buffer], { type: 'application/zip' }),
        ),
        name: `${file.value?.name.replace(/\.[^.]+$/, '') || 'image'}_slices.zip`,
      }
    }
    if (id !== generation) return
    const link = document.createElement('a')
    link.href = zip.value.url
    link.download = zip.value.name
    document.body.append(link)
    link.click()
    link.remove()
  } catch {
    if (id === generation) error.value = '打包失败，可单独下载切片或减少行列数后重试。'
  } finally {
    if (id === generation) packing.value = false
  }
}
watch([rows, columns], clearResults, { flush: 'sync' })
onBeforeUnmount(reset)
</script>

<template>
  <div class="slicer">
    <p class="slicer-description">
      将图片按网格切成多张，保留原始像素和透明区域。图片仅在本地处理。
    </p>
    <div class="slicer-workspace">
      <section class="slicer-panel" aria-labelledby="slicer-preview-title">
        <header class="slicer-panel-heading">
          <h2 id="slicer-preview-title">图片预览</h2>
          <button v-if="file" type="button" :disabled="working" @click="input?.click()">
            更换图片
          </button>
        </header>
        <input
          ref="input"
          class="slicer-input"
          type="file"
          accept=".png,.jpg,.jpeg,.webp"
          aria-label="选择要切分的图片"
          :disabled="working"
          @change="choose"
        />
        <div
          class="slicer-drop"
          :class="{ 'is-dragging': dragging }"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="drop"
        >
          <div
            v-if="preview && bitmap"
            class="slicer-image"
            :style="{ aspectRatio: bitmap.width + '/' + bitmap.height }"
          >
            <img :src="preview" alt="待切分图片预览" />
            <div class="slicer-grid" aria-hidden="true">
              <span
                v-for="(tile, index) in grid"
                :key="index"
                :style="{
                  left: (tile.x / bitmap.width) * 100 + '%',
                  top: (tile.y / bitmap.height) * 100 + '%',
                  width: (tile.width / bitmap.width) * 100 + '%',
                  height: (tile.height / bitmap.height) * 100 + '%',
                }"
                ><b v-if="rows * columns <= 36">{{ index + 1 }}</b></span
              >
            </div>
          </div>
          <button
            v-else
            class="slicer-upload"
            type="button"
            :disabled="working"
            @click="input?.click()"
          >
            <ToolIcon name="upload" /><strong>{{
              reading ? '正在读取图片…' : '点击选择，或拖放图片到这里'
            }}</strong><span>PNG / JPEG / WebP · 最大 20 MB</span>
          </button>
        </div>
        <p v-if="file && bitmap" class="slicer-file">
          {{ file.name }} · {{ bitmap.width }} × {{ bitmap.height }} px
        </p>
      </section>
      <section class="slicer-panel slicer-settings" aria-labelledby="slicer-settings-title">
        <h2 id="slicer-settings-title">切分设置</h2>
        <div class="slicer-presets" role="group" aria-label="切图预设">
          <button
            v-for="item in presets"
            :key="item.label"
            type="button"
            :aria-pressed="rows === item.rows && columns === item.columns"
            :disabled="working"
            @click="preset(item)"
          >
            {{ item.label }}
          </button>
        </div>
        <div class="slicer-fields">
          <label for="slicer-rows"
            >行数<input
              id="slicer-rows"
              v-model.number="rows"
              type="number"
              min="1"
              max="10"
              step="1"
              :disabled="working" /></label
          ><label for="slicer-columns"
            >列数<input
              id="slicer-columns"
              v-model.number="columns"
              type="number"
              min="1"
              max="10"
              step="1"
              :disabled="working"
          /></label>
        </div>
        <p class="slicer-hint">
          每项 1～10，最多 100
          张。按从左到右、从上到下排序；尺寸无法整除时自动分配余数像素，不裁掉边缘。动态图片仅处理首帧。
        </p>
        <p class="slicer-summary" aria-live="polite">
          {{
            bitmap
              ? grid.length
                ? `将生成 ${grid.length} 张 PNG 切片`
                : '请检查行列数是否有效'
              : '选择图片后预览切分效果'
          }}
        </p>
        <button
          class="slicer-generate"
          type="button"
          :disabled="!grid.length || working"
          @click="generate"
        >
          <ToolIcon name="convert" />{{ busy ? '正在切图…' : '开始切图' }}
        </button>
      </section>
    </div>
    <p v-if="error" class="slicer-error" role="alert">{{ error }}</p>
    <section v-if="tiles.length" class="slicer-results" aria-labelledby="slicer-results-title">
      <header class="slicer-panel-heading">
        <h2 id="slicer-results-title">切图完成 · {{ tiles.length }} 张</h2>
        <button class="slicer-zip" type="button" :disabled="working" @click="downloadZip">
          {{ packing ? '正在打包…' : '打包下载 ZIP' }}
        </button>
      </header>
      <div class="slicer-tiles">
        <article v-for="tile in tiles" :key="tile.name" class="slicer-tile">
          <img :src="tile.url" :alt="`第 ${tile.row} 行第 ${tile.column} 列切片`" />
          <p>{{ tile.width }} × {{ tile.height }} px</p>
          <a :href="tile.url" :download="tile.name"
            >下载 {{ tile.row }}-{{ tile.column }}<ToolIcon name="arrow"
          /></a>
        </article>
      </div>
    </section>
    <p v-if="busy" role="status" class="slicer-hint">正在生成切片，请稍候…</p>
  </div>
</template>
<style scoped lang="scss" src="./slicer.scss"></style>
