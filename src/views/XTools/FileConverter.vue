<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ToolIcon from './ToolIcon.vue'
import { convertFile, imageFormats, outputFilename, sourceFormat, textFormats } from './conversion'
import type { OutputFormat } from './conversion'

const mode = ref<'image' | 'text'>('image')
const file = ref<File>()
const input = ref<HTMLInputElement>()
const target = ref<OutputFormat>('webp')
const quality = ref(90)
const busy = ref(false)
const error = ref('')
const result = ref<{ url: string; name: string; size: number }>()
const preview = ref('')
const dragging = ref(false)
let generation = 0
const options = computed(() => (mode.value === 'image' ? imageFormats : textFormats))
const accept = computed(() =>
  mode.value === 'image' ? '.png,.jpg,.jpeg,.webp' : '.json,.csv,.txt',
)
const rules = computed(() => {
  if (mode.value === 'image')
    return '保留原始尺寸。JPEG 使用白色背景；透明图片建议选择 PNG 或 WebP。动态图片仅转换首帧。'
  if (target.value === 'csv')
    return 'JSON 需为不含嵌套数据的对象数组；TXT 按行转换为名为 text 的单列表格。'
  if (target.value === 'json')
    return 'CSV 首行作为列名，所有值保留为字符串；TXT 整体保存为 JSON 字符串。'
  return 'JSON 会格式化为易读文本；CSV 保留原始表格文本。文本文件需使用 UTF-8 编码。'
})
function clearResult() {
  generation++
  if (result.value) URL.revokeObjectURL(result.value.url)
  result.value = undefined
  error.value = ''
}
function reset() {
  clearResult()
  file.value = undefined
  dragging.value = false
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  if (input.value) input.value.value = ''
}
function changeMode(value: 'image' | 'text') {
  if (busy.value || mode.value === value) return
  reset()
  mode.value = value
  target.value = value === 'image' ? 'webp' : 'json'
}
function selectFile(files: File[]) {
  if (busy.value) return
  reset()
  if (files.length !== 1) {
    error.value = '请一次选择一个文件。'
    return
  }
  const selected = files[0]!
  try {
    const format = sourceFormat(selected.name)
    if (!(options.value as readonly string[]).includes(format))
      throw new Error(`请切换到${mode.value === 'image' ? '数据与文本' : '图片转换'}后选择此文件。`)
    if (!selected.size) throw new Error('文件为空，请重新选择。')
    if (selected.size > (mode.value === 'image' ? 20 : 5) * 1024 * 1024)
      throw new Error(mode.value === 'image' ? '图片不能超过 20 MB。' : '文本文件不能超过 5 MB。')
    file.value = selected
    if (format === target.value) target.value = options.value.find((item) => item !== format)!
    if (mode.value === 'image') preview.value = URL.createObjectURL(selected)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '文件读取失败。'
  }
}
function choose(event: Event) {
  selectFile(Array.from((event.target as HTMLInputElement).files ?? []))
}
function previewError() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
}
function drop(event: DragEvent) {
  dragging.value = false
  if (event.dataTransfer) selectFile(Array.from(event.dataTransfer.files))
}
function sizeLabel(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(2)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`
}
async function convert() {
  if (!file.value || busy.value) return
  clearResult()
  const request = generation
  const selected = file.value
  const format = target.value
  busy.value = true
  try {
    const blob = await convertFile(selected, format, quality.value / 100)
    if (request !== generation) return
    result.value = {
      url: URL.createObjectURL(blob),
      name: outputFilename(selected.name, format),
      size: blob.size,
    }
  } catch (cause) {
    if (request === generation)
      error.value = cause instanceof Error ? cause.message : '转换失败，请重试。'
  } finally {
    busy.value = false
  }
}
watch([target, quality], clearResult)
onBeforeUnmount(reset)
</script>

<template>
  <div class="converter">
    <p class="converter-description">
      选择文件、设置格式，一键转换并下载。整个过程在你的浏览器中完成。
    </p>
    <div class="converter-tabs" role="group" aria-label="转换类型">
      <button
        type="button"
        :aria-pressed="mode === 'image'"
        :disabled="busy"
        @click="changeMode('image')"
      >
        图片转换 <span>PNG / JPEG / WebP</span>
      </button>
      <button
        type="button"
        :aria-pressed="mode === 'text'"
        :disabled="busy"
        @click="changeMode('text')"
      >
        数据与文本 <span>JSON / CSV / TXT</span>
      </button>
    </div>
    <div class="converter-workspace">
      <section class="converter-source" aria-labelledby="converter-source-heading">
        <h2 id="converter-source-heading"><span>01</span>选择文件</h2>
        <input
          ref="input"
          class="converter-input"
          type="file"
          :accept="accept"
          :disabled="busy"
          aria-label="选择要转换的文件"
          @change="choose"
        />
        <button
          class="converter-drop"
          :class="{ 'is-dragging': dragging }"
          type="button"
          :disabled="busy"
          @click="input?.click()"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="drop"
        >
          <img v-if="preview" :src="preview" alt="待转换的图片预览" @error="previewError" />
          <span v-else class="converter-drop__icon"
            ><ToolIcon :name="file ? 'file' : 'upload'"
          /></span>
          <strong>{{ file ? file.name : '点击选择，或拖放文件到这里' }}</strong>
          <span>{{
            file
              ? `${sizeLabel(file.size)} · 点击可重新选择`
              : mode === 'image'
                ? '支持 PNG、JPEG、WebP，最大 20 MB'
                : '支持 JSON、CSV、TXT，最大 5 MB'
          }}</span>
        </button>
        <button v-if="file" type="button" class="converter-remove" :disabled="busy" @click="reset">
          移除文件
        </button>
      </section>
      <section class="converter-settings" aria-labelledby="converter-target-heading">
        <h2 id="converter-target-heading"><span>02</span>转换设置</h2>
        <label for="converter-format">输出格式</label>
        <select id="converter-format" v-model="target" :disabled="busy">
          <option v-for="format in options" :key="format" :value="format">
            {{ format.toUpperCase() }}
          </option>
        </select>
        <template v-if="mode === 'image' && target !== 'png'">
          <label for="converter-quality"
            >图片质量 <output for="converter-quality">{{ quality }}%</output></label
          >
          <input
            id="converter-quality"
            v-model.number="quality"
            type="range"
            min="10"
            max="100"
            step="5"
            :disabled="busy"
          />
        </template>
        <p class="converter-rules">{{ rules }}</p>
        <button class="converter-submit" type="button" :disabled="!file || busy" @click="convert">
          <ToolIcon name="convert" />{{ busy ? '正在转换…' : '开始转换' }}
        </button>
        <p class="converter-local"><ToolIcon name="check" />本地处理，不上传文件</p>
      </section>
    </div>
    <p v-if="error" class="converter-error" role="alert">{{ error }}</p>
    <p v-if="busy" class="converter-status" role="status">正在处理文件，请稍候…</p>
    <section v-if="result" class="converter-result" aria-label="转换结果">
      <div class="converter-result__info" role="status">
        <span class="converter-result__icon"><ToolIcon name="check" /></span>
        <div>
          <strong>转换完成</strong>
          <p>{{ result.name }} · {{ sizeLabel(result.size) }}</p>
        </div>
      </div>
      <a :href="result.url" :download="result.name">下载文件 <ToolIcon name="arrow" /></a>
    </section>
  </div>
</template>

<style scoped lang="scss">
.converter {
  min-width: 0;
}
.converter-description {
  margin: 0 0 24px;
  color: var(--app-text-secondary);
  font-size: 14px;
  line-height: 1.8;
}
.converter-tabs {
  display: flex;
  gap: 8px;
  padding: 6px;
  margin-bottom: 24px;
  border: 1px solid var(--material-stroke);
  border-radius: 14px;
  background: var(--material-sidebar);
}
.converter-tabs button {
  flex: 1;
  padding: 12px;
  min-height: 60px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--app-text-secondary);
  font-size: 14px;
  font-weight: 600;
  text-align: left;
}
.converter-tabs span {
  display: block;
  margin-top: 6px;
  font-size: 11px;
  font-weight: 400;
}
.converter-tabs button[aria-pressed='true'] {
  border-color: var(--app-border);
  background: var(--material-control);
  color: var(--app-accent);
}
.converter-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 20px;
}
.converter-source,
.converter-settings {
  min-width: 0;
  padding: 22px;
  border: 1px solid var(--material-stroke);
  border-radius: 16px;
  background: var(--material-card);
}
h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 22px;
  font-size: 15px;
}
h2 span {
  color: var(--app-accent);
  font-size: 12px;
}
.converter-input {
  display: none;
}
.converter-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  min-height: 240px;
  padding: 22px 12px;
  border: 1px dashed var(--app-border);
  border-radius: 12px;
  background: var(--material-sidebar);
  color: var(--app-text);
}
.converter-drop:hover,
.converter-drop.is-dragging {
  border-color: var(--app-accent);
  background: var(--app-selected);
}
.converter-drop__icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  margin-bottom: 8px;
  border-radius: 16px;
  background: var(--app-selected);
  color: var(--app-accent);
}
.converter-drop svg {
  width: 28px;
  height: 28px;
}
.converter-drop strong {
  max-width: 100%;
  overflow-wrap: anywhere;
  font-size: 14px;
  line-height: 1.6;
}
.converter-drop > span:last-child {
  color: var(--app-text-secondary);
  font-size: 12px;
  line-height: 1.7;
}
.converter-drop img {
  max-width: 100%;
  height: 110px;
  object-fit: contain;
  border-radius: 6px;
}
.converter-remove {
  display: block;
  margin: 8px auto 0;
  padding: 10px;
  min-height: 44px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--app-text-secondary);
  font-size: 12px;
}
.converter-settings label {
  display: block;
  margin: 18px 0 10px;
  color: var(--app-text-secondary);
  font-size: 13px;
}
.converter-settings label output {
  float: right;
  color: var(--app-text);
}
.converter-settings select {
  width: 100%;
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-surface);
  color: var(--app-text);
  font-size: 14px;
}
.converter-settings input[type='range'] {
  width: 100%;
  min-height: 24px;
  accent-color: var(--app-accent);
}
.converter-rules {
  min-height: 54px;
  margin: 20px 0;
  color: var(--app-text-secondary);
  font-size: 12px;
  line-height: 1.8;
}
.converter-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 46px;
  padding: 12px;
  border: 0;
  border-radius: 10px;
  background: var(--app-accent);
  color: var(--app-on-accent);
  font-size: 14px;
  font-weight: 600;
}
.converter-submit svg {
  width: 18px;
  height: 18px;
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.converter-local {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--app-text-secondary);
  font-size: 12px;
}
.converter-local svg {
  width: 14px;
  height: 14px;
  color: var(--app-success);
}
.converter-error {
  margin-top: 18px;
  padding: 14px 16px;
  border: 1px solid var(--app-danger);
  border-radius: 12px;
  color: var(--app-danger);
  font-size: 13px;
  line-height: 1.8;
}
.converter-status {
  font-size: 13px;
  color: var(--app-text-secondary);
}
.converter-result {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-top: 20px;
  padding: 20px;
  border: 1px solid var(--app-border);
  border-radius: 14px;
  background: var(--material-card);
}
.converter-result__info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.converter-result__icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--app-selected);
  color: var(--app-success);
}
.converter-result__icon svg {
  width: 22px;
  height: 22px;
}
.converter-result strong {
  font-size: 14px;
}
.converter-result p {
  margin: 6px 0 0;
  color: var(--app-text-secondary);
  font-size: 12px;
  overflow-wrap: anywhere;
  line-height: 1.7;
}
.converter-result a {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 10px;
  background: var(--app-accent);
  color: var(--app-on-accent);
  font-size: 13px;
  text-decoration: none;
}
.converter-result a svg {
  width: 16px;
  height: 16px;
}
@container os-window (max-width: 860px) {
  .converter-workspace {
    grid-template-columns: 1fr;
  }
  .converter-source,
  .converter-settings {
    padding: 18px;
  }
  .converter-drop {
    min-height: 180px;
  }
}
@container os-window (max-width: 560px) {
  .converter-tabs {
    gap: 4px;
  }
  .converter-tabs button {
    padding: 10px 8px;
  }
  .converter-tabs span {
    font-size: 12px;
  }
  .converter-result {
    align-items: stretch;
    flex-direction: column;
    padding: 16px;
  }
}
</style>
