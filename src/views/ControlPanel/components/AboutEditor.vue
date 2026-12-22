<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { AboutContent } from '@/tsInterface/index'
import { useUserInfoStore } from '@/stores/userInfo'
import { saveAboutPage } from '@/server/about'
import { aboutPayload, copyAboutContent } from '@/views/About/content'
import { useAboutPage, aboutUpdatedEvent } from '@/views/About/useAboutPage'
import FileUpload from '@/components/FileUpload.vue'

const { document: page, loading, error, load } = useAboutPage(true)
const store = useUserInfoStore()
const form = ref<AboutContent>()
const files = ref<Record<string, File | null>>({})
const saving = ref(false)
const mutationError = ref('')
const message = ref('')
const tab = ref('profile')
const tabs = [
  { id: 'profile', name: '个人与介绍' },
  { id: 'site', name: '站点与心愿' },
  { id: 'photos', name: '生活影像' },
  { id: 'timeline', name: '更新记录' },
]
const labelFields = [
  { key: 'story', name: '介绍栏目' },
  { key: 'wishes', name: '心愿栏目' },
  { key: 'photos', name: '照片栏目' },
  { key: 'timeline', name: '时间线栏目' },
  { key: 'commitment', name: '约定栏目' },
] as const
const dirty = computed(
  () =>
    !!form.value &&
    (JSON.stringify(form.value) !== JSON.stringify(page.value?.content) ||
      Object.values(files.value).some(Boolean)),
)
watch(page, (value) => {
  if (!value) return
  form.value = copyAboutContent(value.content)
  files.value = {}
})
let disposed = false
let controller: AbortController | undefined
onBeforeUnmount(() => {
  disposed = true
  controller?.abort()
})

async function reload() {
  if (dirty.value && !window.confirm('重新加载会放弃未保存的修改，是否继续？')) return
  mutationError.value = ''
  message.value = ''
  await load()
}
async function submit() {
  if (saving.value || !dirty.value || !page.value || !form.value) return
  message.value = ''
  mutationError.value = ''
  let body: FormData
  try {
    body = aboutPayload({ ...page.value, content: form.value }, files.value)
  } catch (cause) {
    mutationError.value = cause instanceof Error ? cause.message : '请检查输入'
    return
  }
  controller = new AbortController()
  const token = store.data.token
  saving.value = true
  try {
    const result = await saveAboutPage(body, controller.signal)
    if (disposed || store.data.token !== token) return
    page.value = result
    message.value = '已保存，打开的关于页面也已同步更新。'
    window.dispatchEvent(new CustomEvent(aboutUpdatedEvent))
  } catch (cause) {
    if (!disposed && store.data.token === token)
      mutationError.value = cause instanceof Error ? cause.message : '保存失败，请重试'
  } finally {
    if (!disposed) saving.value = false
  }
}
function addPhoto() {
  if (!form.value || form.value.photos.length >= 6) return
  form.value.photos.push({ id: crypto.randomUUID(), src: '', alt: '', caption: '' })
}
function removePhoto(index: number) {
  const photo = form.value?.photos[index]
  if (!photo) return
  delete files.value[`photo:${photo.id}`]
  form.value?.photos.splice(index, 1)
}
function addEntry() {
  if (!form.value || form.value.timeline.length >= 12) return
  form.value.timeline.push({ id: crypto.randomUUID(), title: '', date: '', description: '' })
}
function move<T>(list: T[], index: number, step: number) {
  const item = list[index]
  if (item === undefined || index + step < 0 || index + step >= list.length) return
  list.splice(index, 1)
  list.splice(index + step, 0, item)
}
</script>

<template>
  <section class="about-editor" aria-label="关于页面配置">
    <header class="about-editor-header">
      <div>
        <p>站点内容</p>
        <h1>关于页面</h1>
        <span>让你的故事、生活与每一次更新，都有自己的位置。</span>
      </div>
      <div class="about-editor-actions">
        <button type="button" :disabled="loading || saving" @click="reload">重新加载</button
        ><button
          class="about-editor-primary"
          type="submit"
          form="about-editor-form"
          :disabled="loading || saving || !dirty"
        >
          {{ saving ? '正在保存…' : '保存并更新' }}
        </button>
      </div>
    </header>
    <div class="about-editor-feedback" aria-live="polite">
      <span v-if="saving">正在上传并保存，请稍候…</span
      ><span v-else-if="message" class="success">{{ message }}</span
      ><span v-else-if="dirty">有未保存的修改</span
      ><span v-else-if="page">所有更改已保存 · 版本 {{ page.revision }}</span>
    </div>
    <p v-if="error" class="about-editor-error" role="alert">{{ error }}</p>
    <p v-if="mutationError" class="about-editor-error" role="alert">{{ mutationError }}</p>
    <div v-if="loading && !form" class="about-editor-loading" role="status">
      <AppSkeleton /><span class="sr-only">正在加载页面配置</span>
    </div>
    <template v-if="form">
      <nav class="about-editor-tabs" aria-label="关于页面配置区域">
        <button
          v-for="item in tabs"
          :key="item.id"
          type="button"
          :aria-current="tab === item.id ? 'page' : undefined"
          :disabled="saving"
          @click="tab = item.id"
        >
          {{ item.name }}<small v-if="item.id === 'photos'">{{ form.photos.length }}</small
          ><small v-if="item.id === 'timeline'">{{ form.timeline.length }}</small>
        </button>
      </nav>
      <form
        id="about-editor-form"
        class="about-editor-form"
        novalidate
        :aria-busy="saving"
        @submit.prevent="submit"
      >
        <fieldset :disabled="saving">
          <section v-show="tab === 'profile'" class="about-editor-section" aria-label="个人与介绍">
            <div class="about-editor-heading">
              <h2>从一句介绍开始</h2>
              <p>展示在页面顶部的个人资料与主视觉文案。</p>
            </div>
            <div class="about-editor-fields">
              <label>显示姓名<input v-model="form.profile.name" maxlength="60" required /></label
              ><label
                >所在地（选填）<input
                  v-model="form.profile.location"
                  maxlength="80"
                  placeholder="例如：杭州 · 中国" /></label
              ><label class="wide"
                >个人状态<input
                  v-model="form.profile.status"
                  maxlength="80"
                  placeholder="例如：保持好奇，慢慢生长" /></label
              ><label class="wide"
                >个人简介<textarea
                  v-model="form.profile.bio"
                  rows="3"
                  maxlength="500"
                ></textarea></label
              ><label>页眉文字<input v-model="form.intro.eyebrow" maxlength="60" /></label
              ><label>主标题<input v-model="form.intro.title" maxlength="80" required /></label
              ><label class="wide"
                >强调文字<input v-model="form.intro.highlight" maxlength="80" /><small
                  >以强调色显示，可留空。</small
                ></label
              ><label class="wide"
                >关于介绍<textarea
                  v-model="form.intro.description"
                  rows="6"
                  maxlength="1500"
                ></textarea>
              </label>
            </div>
            <div class="about-editor-divider"></div>
            <div class="about-editor-heading">
              <h2>封面影像</h2>
              <p>上传新文件会优先于填写的图片地址。留空地址且不上传可移除封面。</p>
            </div>
            <div class="about-editor-fields">
              <label class="wide"
                >封面图片地址<input
                  v-model="form.profile.coverUrl"
                  type="text"
                  inputmode="url"
                  placeholder="https://… 或保留已有文件地址"
                  maxlength="2048" /></label
              ><label class="wide"
                >封面文字说明<input v-model="form.profile.coverAlt" maxlength="120" /></label
              ><FileUpload
                v-model="files.cover"
                class="wide"
                label="上传封面 · 单张不超过 5 MB"
                accept="image/png,image/jpeg,image/webp,image/gif"
                :max-size="5"
                :disabled="saving"
              />
            </div>
          </section>

          <section v-show="tab === 'site'" class="about-editor-section" aria-label="站点与心愿">
            <div class="about-editor-heading">
              <h2>一个慢慢生长的站点</h2>
              <p>运行天数与约定进度根据这里的真实日期自动计算。</p>
            </div>
            <div class="about-editor-fields">
              <label class="wide"
                >站点名称<input v-model="form.site.name" maxlength="60" required /></label
              ><label
                >建站日期<input
                  v-model="form.site.startDate"
                  type="date"
                  required
                  min="1900-01-01"
                  max="2200-12-31" /></label
              ><label
                >约定日期<input
                  v-model="form.site.anniversaryDate"
                  type="date"
                  required
                  :min="form.site.startDate"
                  max="2200-12-31" /></label
              ><label class="wide"
                >约定内容<textarea v-model="form.site.promise" rows="5" maxlength="1500"></textarea>
              </label>
            </div>
            <div class="about-editor-divider"></div>
            <div class="about-editor-heading">
              <h2>栏目标题</h2>
              <p>让每一个区域都有符合你风格的名字。</p>
            </div>
            <div class="about-editor-fields">
              <label v-for="item in labelFields" :key="item.key"
                >{{ item.name }}<input v-model="form.labels[item.key]" maxlength="60" required
              /></label>
            </div>
            <div class="about-editor-divider"></div>
            <div class="about-editor-heading split">
              <div>
                <h2>生活心愿</h2>
                <p>最多 12 项，每项不超过 40 个字符。</p>
              </div>
              <button
                type="button"
                :disabled="form.wishes.length >= 12"
                @click="form.wishes.push('')"
              >
                ＋ 添加心愿
              </button>
            </div>
            <div class="about-wish-fields">
              <div v-for="(_, index) in form.wishes" :key="index">
                <label
                  ><span class="sr-only">心愿 {{ index + 1 }}</span
                  ><input
                    v-model="form.wishes[index]"
                    maxlength="40"
                    placeholder="写下一件小小的期待" /></label
                ><button
                  type="button"
                  :aria-label="`移除心愿 ${index + 1}`"
                  @click="form.wishes.splice(index, 1)"
                >
                  移除
                </button>
              </div>
            </div>
            <p v-if="!form.wishes.length" class="about-editor-empty">
              还没有心愿，这个区域会暂时隐藏。
            </p>
          </section>

          <section v-show="tab === 'photos'" class="about-editor-section" aria-label="生活影像">
            <div class="about-editor-heading split">
              <div>
                <h2>把生活装进镜头</h2>
                <p>最多 6 张照片，支持 PNG、JPEG、WebP 和 GIF，单张不超过 5 MB。</p>
              </div>
              <button type="button" :disabled="form.photos.length >= 6" @click="addPhoto">
                ＋ 添加照片
              </button>
            </div>
            <div class="about-item-editor" v-for="(photo, index) in form.photos" :key="photo.id">
              <div class="about-item-heading">
                <strong>照片 {{ String(index + 1).padStart(2, '0') }}</strong>
                <div>
                  <button
                    type="button"
                    :disabled="index === 0"
                    :aria-label="`上移照片 ${index + 1}`"
                    @click="move(form.photos, index, -1)"
                  >
                    上移</button
                  ><button
                    type="button"
                    :disabled="index === form.photos.length - 1"
                    :aria-label="`下移照片 ${index + 1}`"
                    @click="move(form.photos, index, 1)"
                  >
                    下移</button
                  ><button
                    type="button"
                    class="danger"
                    :aria-label="`移除照片 ${index + 1}`"
                    @click="removePhoto(index)"
                  >
                    移除
                  </button>
                </div>
              </div>
              <div class="about-editor-fields">
                <label class="wide"
                  >图片地址<input
                    v-model="photo.src"
                    type="text"
                    inputmode="url"
                    maxlength="2048"
                    placeholder="填写 HTTP/HTTPS 地址，或在下方上传" /></label
                ><label
                  >照片说明<input v-model="photo.alt" maxlength="120" required /><small
                    >向无法看到图片的访客描述照片内容。</small
                  ></label
                ><label>展示标题（选填）<input v-model="photo.caption" maxlength="120" /></label
                ><FileUpload
                  v-model="files[`photo:${photo.id}`]"
                  class="wide"
                  label="上传照片 · 已选文件优先于地址"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  :max-size="5"
                  :disabled="saving"
                />
              </div>
            </div>
            <p v-if="!form.photos.length" class="about-editor-empty">
              还没有照片，添加一张，开始记录生活。
            </p>
          </section>

          <section v-show="tab === 'timeline'" class="about-editor-section" aria-label="更新记录">
            <div class="about-editor-heading split">
              <div>
                <h2>记下每一次向前</h2>
                <p>最多 12 条记录，按这里的排列顺序展示。</p>
              </div>
              <button type="button" :disabled="form.timeline.length >= 12" @click="addEntry">
                ＋ 添加记录
              </button>
            </div>
            <div v-for="(entry, index) in form.timeline" :key="entry.id" class="about-item-editor">
              <div class="about-item-heading">
                <strong>记录 {{ String(index + 1).padStart(2, '0') }}</strong>
                <div>
                  <button
                    type="button"
                    :disabled="index === 0"
                    :aria-label="`上移记录 ${index + 1}`"
                    @click="move(form.timeline, index, -1)"
                  >
                    上移</button
                  ><button
                    type="button"
                    :disabled="index === form.timeline.length - 1"
                    :aria-label="`下移记录 ${index + 1}`"
                    @click="move(form.timeline, index, 1)"
                  >
                    下移</button
                  ><button
                    type="button"
                    class="danger"
                    :aria-label="`移除记录 ${index + 1}`"
                    @click="form.timeline.splice(index, 1)"
                  >
                    移除
                  </button>
                </div>
              </div>
              <div class="about-editor-fields">
                <label>标题<input v-model="entry.title" maxlength="100" required /></label
                ><label
                  >日期（选填）<input
                    v-model="entry.date"
                    type="date"
                    min="1900-01-01"
                    max="2200-12-31" /></label
                ><label class="wide"
                  >记录内容<textarea
                    v-model="entry.description"
                    rows="5"
                    maxlength="1000"
                    required
                  ></textarea>
                </label>
              </div>
            </div>
            <p v-if="!form.timeline.length" class="about-editor-empty">
              还没有更新记录，添加一条里程碑吧。
            </p>
          </section>
        </fieldset>
      </form>
    </template>
  </section>
</template>

<style scoped lang="scss" src="../about-editor.scss"></style>
