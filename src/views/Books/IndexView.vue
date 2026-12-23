<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { AppWindowProps, Book, BooksSection } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import BookCover from './BookCover.vue'
import BookReader from './BookReader.vue'
import { paginateBook, bookProgress, importLocalBook, loadBooks, saveBooks } from './library'
import { removeBookImages } from './bookImages'
import { loadOnlineBooks, onlineBook, readOnlineBook, booksUpdatedEvent } from './online'

const props = withDefaults(defineProps<AppWindowProps>(), { title: 'Books', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const loaded = loadBooks()
const books = ref<Book[]>(loaded.books.filter((book) => book.source === 'local'))
let savedOnline = loaded.books.filter((book) => book.source === 'online')
const onlineLoading = ref(false)
const onlineError = ref('')
const openingId = ref('')
let catalogController: AbortController | undefined
let readingController: AbortController | undefined
let disposed = false
let catalogDirty = false
const onlineImages = new Set<string>()
const error = ref(loaded.error)
const section = ref<BooksSection>('online')
const query = ref('')
const sort = ref('default')
const layout = ref('grid')
const readerId = ref<string | null>(null)
const input = ref<HTMLInputElement>()
const libraryHeading = ref<HTMLElement>()
const importing = ref(false)
const notice = ref('')
const deleteDialog = ref<HTMLDialogElement>()
const deleteTarget = ref<Book>()
const deleting = ref(false)
const deleteError = ref('')
const deleteCommitted = ref(false)
const deleteTitleId = useId()
let importController: AbortController | undefined
onBeforeUnmount(() => {
  disposed = true
  deleteDialog.value?.close()
  importController?.abort()
  catalogController?.abort()
  readingController?.abort()
  window.removeEventListener(booksUpdatedEvent, onBooksUpdated)
  for (const id of onlineImages) void removeBookImages(id).catch(() => {})
})
function cancelOpening() {
  readingController?.abort()
  readingController = undefined
  openingId.value = ''
}
async function refreshOnline() {
  if (disposed || readerId.value) {
    catalogDirty = true
    return
  }
  catalogDirty = false
  cancelOpening()
  catalogController?.abort()
  const controller = new AbortController()
  catalogController = controller
  onlineLoading.value = true
  onlineError.value = ''
  try {
    const list = await loadOnlineBooks(controller.signal)
    if (disposed || controller.signal.aborted) return
    const previous = [...books.value, ...savedOnline]
    const next = list.map((item) =>
      onlineBook(
        item,
        previous.find((book) => book.id === 'online-' + item.id),
      ),
    )
    books.value = [...books.value.filter((book) => book.source === 'local'), ...next]
    savedOnline = next
  } catch (cause) {
    if (!disposed && !controller.signal.aborted)
      onlineError.value = cause instanceof Error ? cause.message : '在线图书加载失败'
  } finally {
    if (catalogController === controller) onlineLoading.value = false
  }
}
function onBooksUpdated() {
  if (props.visible && !minimized.value) void refreshOnline()
  else catalogDirty = true
}
onMounted(() => {
  void refreshOnline()
  window.addEventListener(booksUpdatedEvent, onBooksUpdated)
})
watch(
  () => props.visible && !minimized.value,
  (active) => {
    if (active) void refreshOnline()
    else {
      cancelOpening()
      deleteDialog.value?.close()
    }
  },
)
let previousFocus: HTMLElement | null = null
const navItems: { id: BooksSection; name: string; path: string }[] = [
  { id: 'online', name: '在线图书', path: 'M3 5h20v14H3ZM8 22h10m-5-3v3M3 15h20' },
  {
    id: 'read-now',
    name: '立即阅读',
    path: 'M3 4c3-1 6-1 9 1 3-2 6-2 9-1v15c-3-1-6-1-9 1-3-2-6-2-9-1Zm9 1v15',
  },
  { id: 'library', name: '所有图书', path: 'M4 4h4v16H4Zm7 0h4v16h-4Zm7 1 3-1 4 15-3 1Z' },
  { id: 'want', name: '想读', path: 'M6 3h12v18l-6-4-6 4Z' },
  { id: 'finished', name: '已读完', path: 'm7 12 3 3 7-7M21 12a9 9 0 1 1-4-7.5' },
]
const pageTitle = computed(
  () =>
    ({
      online: '在线图书',
      'read-now': '立即阅读',
      library: '所有图书',
      want: '想读',
      finished: '已读完',
    })[section.value],
)
const readerBook = computed(() => books.value.find((book) => book.id === readerId.value))
const continuing = computed(() =>
  books.value
    .filter((book) => book.started && !book.finished)
    .sort((a, b) => b.lastRead - a.lastRead)
    .slice(0, 3),
)
const finishedCount = computed(() => books.value.filter((book) => book.finished).length)
const filtered = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase()
  const items = books.value.filter(
    (book) =>
      (section.value !== 'online' || book.source === 'online') &&
      (section.value !== 'want' || book.want) &&
      (section.value !== 'finished' || book.finished) &&
      (!keyword ||
        `${book.title} ${book.author} ${book.category}`.toLocaleLowerCase().includes(keyword)),
  )
  return items.sort((a, b) =>
    sort.value === 'default'
      ? 0
      : sort.value === 'title'
        ? a.title.localeCompare(b.title, 'zh-CN')
        : sort.value === 'author'
          ? a.author.localeCompare(b.author, 'zh-CN')
          : (b.lastRead || b.addedAt) - (a.lastRead || a.addedAt),
  )
})

function commit(next: Book[]) {
  try {
    saveBooks([...next, ...savedOnline.filter((book) => !next.some((item) => item.id === book.id))])
    savedOnline = [
      ...next.filter((book) => book.source === 'online'),
      ...savedOnline.filter((book) => !next.some((item) => item.id === book.id)),
    ]
    books.value = next
    error.value = ''
    return true
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '保存失败，请重试'
    return false
  }
}
function updateBook(id: string, patch: Partial<Book>) {
  return commit(books.value.map((book) => (book.id === id ? { ...book, ...patch } : book)))
}
function requestDelete(book: Book) {
  if (book.source !== 'local' || deleting.value) return
  deleteTarget.value = book
  deleteError.value = ''
  deleteCommitted.value = false
  deleteDialog.value?.showModal()
}
function closeDelete() {
  if (!deleting.value) deleteDialog.value?.close()
}
async function confirmDelete() {
  const book = deleteTarget.value
  if (!book || book.source !== 'local' || deleting.value) return
  deleteError.value = ''
  if (!deleteCommitted.value) {
    if (!commit(books.value.filter((item) => item.id !== book.id))) {
      deleteError.value = error.value
      return
    }
    deleteCommitted.value = true
  }
  deleting.value = true
  try {
    if (book.format === 'mobi' || book.images?.length || book.coverImage)
      await removeBookImages(book.id)
    if (disposed) return
    notice.value = '《' + book.title + '》已删除'
    deleteDialog.value?.close()
    await nextTick()
    libraryHeading.value?.focus({ preventScroll: true })
  } catch {
    if (!disposed) deleteError.value = '图书已移除，图片清理失败，请重试。'
  } finally {
    deleting.value = false
  }
}
async function openBook(book: Book) {
  previousFocus = document.activeElement as HTMLElement | null
  cancelOpening()
  if (book.source === 'online') {
    const controller = new AbortController()
    readingController = controller
    openingId.value = book.id
    error.value = ''
    const timer = setTimeout(() => controller.abort(new Error('图书加载超时，请重试')), 30000)
    try {
      const parsed = await readOnlineBook(book, controller.signal)
      if (parsed.imageKey) onlineImages.add(parsed.imageKey)
      if (disposed || controller.signal.aborted) return
      const current = books.value.find((item) => item.id === book.id)
      book = {
        ...parsed,
        want: current?.want ?? parsed.want,
        finished: current?.finished ?? parsed.finished,
      }
      books.value = books.value.map((item) => (item.id === book.id ? book : item))
    } catch (cause) {
      if (!disposed && readingController === controller)
        error.value =
          controller.signal.reason instanceof Error
            ? controller.signal.reason.message
            : cause instanceof Error
              ? cause.message
              : '图书加载失败'
      return
    } finally {
      clearTimeout(timer)
      if (readingController === controller) openingId.value = ''
    }
  } else openingId.value = ''
  if (disposed) return
  updateBook(book.id, { started: true, lastRead: Date.now() })
  readerId.value = book.id
}
async function closeReader() {
  readerId.value = null
  if (catalogDirty) void refreshOnline()
  await nextTick()
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
  else libraryHeading.value?.focus({ preventScroll: true })
}
function turnPage(page: number) {
  if (!readerBook.value || page < 0 || page >= paginateBook(readerBook.value).pages.length) return
  const book = readerBook.value
  if (!updateBook(book.id, { page, started: true, lastRead: Date.now() })) {
    // Keep the reading session usable while explicitly reporting that it wasn't saved.
    books.value = books.value.map((item) =>
      item.id === book.id ? { ...item, page, started: true } : item,
    )
  }
}
function navigate(id: BooksSection) {
  section.value = id
  query.value = ''
  notice.value = ''
}
async function importBook(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file || importing.value) return
  importing.value = true
  notice.value = ''
  const current = new AbortController()
  importController = current
  try {
    let book = await importLocalBook(file, current.signal)
    if (current.signal.aborted) {
      if (book.images?.length || book.coverImage) void removeBookImages(book.id).catch(() => {})
      return
    }
    const previous =
      book.format === 'mobi'
        ? books.value.find(
            (item) =>
              item.source === 'local' &&
              item.format === 'mobi' &&
              item.title === book.title &&
              item.author === book.author &&
              item.subtitle.includes('不包含图片'),
          )
        : undefined
    if (previous)
      book = {
        ...book,
        page: Math.min(previous.page, paginateBook(book).pages.length - 1),
        started: previous.started,
        want: previous.want,
        finished: previous.finished,
        addedAt: previous.addedAt,
        lastRead: previous.lastRead,
      }
    if (
      commit(
        previous
          ? books.value.map((item) => (item.id === previous.id ? book : item))
          : [book, ...books.value],
      )
    ) {
      if (previous && readerId.value === previous.id) readerId.value = book.id
      navigate('library')
      notice.value = previous
        ? `《${book.title}》已更新，原有阅读记录已保留`
        : `《${book.title}》已加入书库`
    } else if (book.images?.length || book.coverImage) {
      void removeBookImages(book.id).catch(() => {})
    }
  } catch (cause) {
    if (current.signal.aborted) return
    error.value = cause instanceof Error ? cause.message : '导入失败，请重试'
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="books-window"
    :title="title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="books-app">
      <div v-if="error" class="books-alert" role="alert">
        <span>{{ error }}</span
        ><button type="button" aria-label="关闭提示" @click="error = ''">×</button>
      </div>
      <BookReader
        v-if="readerBook"
        :book="readerBook"
        :visible="!minimized && visible"
        @close="closeReader"
        @turn="turnPage"
        @finish="updateBook(readerBook.id, { finished: true, want: false })"
        @reimport="input?.click()"
      />
      <div v-else class="books-layout">
        <aside class="books-sidebar" aria-label="Books 导航">
          <div class="books-brand">
            <svg
              viewBox="0 0 28 28"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              aria-hidden="true"
            >
              <path
                d="M3 5c4-1 7-1 11 2 4-3 7-3 11-2v18c-4-1-7-1-11 2-4-3-7-3-11-2Zm11 2v18"
              /></svg
            ><span>Books</span>
          </div>
          <label class="books-search"
            ><svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              aria-hidden="true"
            >
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="m13 13 4 4" /></svg
            ><input
              v-model="query"
              type="search"
              aria-label="搜索书名或作者"
              placeholder="搜索书名或作者"
          /></label>
          <nav class="books-nav" aria-label="书库分类">
            <template v-for="(item, index) in navItems" :key="item.id">
              <p v-if="index === 1" class="sidebar-label">我的书库</p>
              <button
                type="button"
                :class="{ selected: section === item.id }"
                :aria-current="section === item.id ? 'page' : undefined"
                @click="navigate(item.id)"
              >
                <svg
                  viewBox="0 0 26 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path :d="item.path" /></svg
                ><span>{{ item.name }}</span
                ><small v-if="index > 1">{{
                  item.id === 'library'
                    ? books.length
                    : item.id === 'want'
                      ? books.filter((book) => book.want).length
                      : finishedCount
                }}</small>
              </button>
            </template>
          </nav>
        </aside>

        <main class="books-main">
          <div v-reveal="section" class="books-scroll">
            <header class="library-header">
              <div>
                <h1 ref="libraryHeading" tabindex="-1">
                  {{ query.trim() ? '搜索结果' : pageTitle }}
                </h1>
              </div>
              <div class="library-actions">
                <button
                  type="button"
                  class="refresh-button"
                  :disabled="onlineLoading || !!openingId"
                  @click="refreshOnline"
                >
                  {{ onlineLoading ? '加载中…' : '刷新' }}</button
                ><button
                  class="import-button"
                  type="button"
                  :disabled="importing"
                  @click="input?.click()"
                >
                  <span aria-hidden="true">＋</span>{{ importing ? '正在导入…' : '导入图书' }}
                </button>
              </div>
            </header>
            <p v-if="openingId" class="books-opening" role="status">
              正在加载图书… <button type="button" @click="cancelOpening">取消</button>
            </p>
            <div v-if="onlineError" class="books-online-error" role="alert">
              <span>{{ onlineError }}</span
              ><button type="button" :disabled="onlineLoading" @click="refreshOnline">重试</button>
            </div>
            <p v-if="notice" class="books-notice" role="status">{{ notice }}</p>

            <template v-if="section === 'read-now' && !query.trim()">
              <section v-if="continuing.length" class="continue-section" aria-label="继续阅读">
                <div class="section-heading">
                  <h2>继续阅读</h2>
                </div>
                <div class="continue-list">
                  <button
                    v-for="book in continuing"
                    :key="book.id"
                    class="continue-book"
                    type="button"
                    @click="openBook(book)"
                  >
                    <div class="continue-cover"><BookCover :book="book" /></div>
                    <div class="continue-info">
                      <strong>{{ book.title }}</strong><small>{{ book.author }}</small
                      ><span class="reading-track"
                        ><i :style="{ width: `${bookProgress(book)}%` }"></i></span
                      ><small
                        >第 {{ book.page + 1 }} /
                        {{ book.text ? paginateBook(book).pages.length : book.pageCount || 1 }}
                        页</small
                      >
                    </div>
                    <span class="continue-arrow" aria-hidden="true">›</span>
                  </button>
                </div>
              </section>
            </template>

            <section class="library-section" aria-label="图书列表">
              <div class="section-heading shelf-heading">
                <div>
                  <h2>图书列表</h2>
                  <span>{{ filtered.length }} 本</span>
                </div>
                <div class="shelf-controls">
                  <label
                    ><span class="sr-only">图书排序</span
                    ><select v-model="sort" aria-label="图书排序">
                      <option value="default">默认排序</option>
                      <option value="recent">最近阅读</option>
                      <option value="title">按书名</option>
                      <option value="author">按作者</option>
                    </select></label
                  >
                  <div class="layout-toggle" role="group" aria-label="书库布局">
                    <button
                      type="button"
                      aria-label="网格视图"
                      :aria-pressed="layout === 'grid'"
                      @click="layout = 'grid'"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        aria-hidden="true"
                      >
                        <rect x="3" y="3" width="5" height="5" rx="1" />
                        <rect x="12" y="3" width="5" height="5" rx="1" />
                        <rect x="3" y="12" width="5" height="5" rx="1" />
                        <rect x="12" y="12" width="5" height="5" rx="1" />
                      </svg></button
                    ><button
                      type="button"
                      aria-label="列表视图"
                      :aria-pressed="layout === 'list'"
                      @click="layout = 'list'"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        aria-hidden="true"
                      >
                        <path d="M7 5h10M7 10h10M7 15h10M3 5h1M3 10h1M3 15h1" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
              <div
                v-if="filtered.length"
                v-reveal="`${section}:${query}:${sort}:${layout}`"
                class="book-grid"
                :class="{ 'book-grid--list': layout === 'list' }"
              >
                <article v-for="book in filtered" :key="book.id" class="library-book">
                  <button
                    class="book-open"
                    type="button"
                    :aria-label="`阅读《${book.title}》`"
                    @click="openBook(book)"
                  >
                    <BookCover :book="book" />
                  </button>
                  <div class="book-info">
                    <button class="book-title" type="button" @click="openBook(book)">
                      {{ book.title }}
                    </button>
                    <p>{{ book.author }}</p>
                    <span v-if="book.subtitle" class="book-description">{{ book.subtitle }}</span>
                    <div class="book-meta">
                      <span v-if="book.finished" class="finished-badge">已读完 ✓</span
                      ><span v-else-if="book.started">{{ bookProgress(book) }}% · 阅读中</span
                      ><span v-else
                        >{{ book.category ? book.category + ' ·' : '' }}
                        {{
                          (book.source === 'online' ? '在线 · ' : '') +
                          (book.format === 'mobi' ? 'MOBI' : 'TXT')
                        }}</span
                      >
                    </div>
                  </div>
                  <button
                    class="want-button"
                    :class="{ 'want-button--active': book.want }"
                    type="button"
                    :aria-label="`${book.want ? '移出想读' : '加入想读'}《${book.title}》`"
                    :aria-pressed="book.want"
                    :title="book.want ? '移出想读' : '加入想读'"
                    @click="updateBook(book.id, { want: !book.want })"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      :fill="book.want ? 'currentColor' : 'none'"
                      stroke="currentColor"
                      stroke-width="1.3"
                      aria-hidden="true"
                    >
                      <path d="M5 3h10v14l-5-3-5 3Z" />
                    </svg>
                  </button>
                  <button
                    v-if="book.source === 'local'"
                    class="delete-book-button"
                    type="button"
                    :aria-label="'删除本地图书《' + book.title + '》'"
                    @click="requestDelete(book)"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.4"
                      aria-hidden="true"
                    >
                      <path d="M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8 8v6m4-6v6" /></svg
                    >删除
                  </button>
                </article>
              </div>
              <div v-else class="books-empty" role="status">
                <svg
                  viewBox="0 0 48 48"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.2"
                  aria-hidden="true"
                >
                  <path
                    d="M6 10c6-2 12-2 18 2 6-4 12-4 18-2v28c-6-2-12-2-18 2-6-4-12-4-18-2Zm18 2v28"
                  />
                </svg>
                <h3>
                  {{
                    onlineLoading && section === 'online'
                      ? '正在加载…'
                      : query.trim()
                        ? '没有找到相关图书'
                        : '暂无图书'
                  }}
                </h3>
              </div>
            </section>
          </div>
        </main>
      </div>
      <dialog
        v-dialog-motion
        ref="deleteDialog"
        class="book-delete-dialog"
        :aria-labelledby="deleteTitleId"
        @cancel.prevent="closeDelete"
      >
        <form @submit.prevent="confirmDelete">
          <h2 :id="deleteTitleId">{{ deleteCommitted ? '清理图书图片' : '删除本地图书' }}</h2>
          <p v-if="!deleteCommitted">确定删除《{{ deleteTarget?.title }}》及其阅读记录吗？</p>
          <p v-if="deleteError" class="book-delete-error" role="alert">{{ deleteError }}</p>
          <footer>
            <button type="button" :disabled="deleting" @click="closeDelete">
              {{ deleteCommitted ? '关闭' : '取消' }}</button
            ><button class="book-delete-confirm" type="submit" :disabled="deleting">
              {{ deleting ? '正在删除…' : deleteCommitted ? '重试清理' : '删除' }}
            </button>
          </footer>
        </form>
      </dialog>
      <input
        ref="input"
        class="sr-only"
        type="file"
        accept=".txt,.mobi,text/plain,application/x-mobipocket-ebook"
        aria-label="选择 TXT 或 MOBI 图书"
        tabindex="-1"
        @change="importBook"
      />
    </div>
  </OsWindow>
</template>

<style scoped lang="scss">
.books-window {
  background: var(--material-sheen), var(--material-window);
  :deep(.os-window__titlebar) {
    color: var(--app-text);
    background: transparent;
  }
  :deep(.os-window__btn img) {
    filter: brightness(0);
  }
  :deep(.os-window__body) {
    padding: 0;
    gap: 0;
  }
  :deep(.os-window__content) {
    background: transparent;
    border-radius: 0;
  }
}
.books-app {
  --books-paper: #fffefa;
  --books-sidebar: var(--material-sidebar);
  --books-ink: #302c27;
  --books-muted: var(--app-text-secondary);
  --books-line: var(--material-stroke);
  --books-accent: #b55b31;
  --books-selected: #e8dfd2;
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  color: var(--books-ink);
  background: var(--material-content);
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  container: books / inline-size;
}
button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
button:focus-visible,
select:focus-visible,
a:focus-visible {
  outline: 2px solid var(--books-accent);
  outline-offset: 3px;
}
.books-layout {
  display: flex;
  flex: 1;
  min-height: 0;
}
.books-sidebar {
  display: flex;
  flex-direction: column;
  flex: 0 0 196px;
  min-width: 0;
  padding: 24px 14px 16px;
  border-right: 1px solid var(--books-line);
  background: var(--books-sidebar);
  overflow-y: auto;
  scrollbar-width: thin;
}
.books-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 8px;
  margin-bottom: 24px;
}
.books-brand > svg {
  width: 27px;
  height: 27px;
  color: #c66b38;
}
.books-brand > span {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 28px;
  letter-spacing: -0.8px;
}
.books-search {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px;
  border: 1px solid #8b7a5d1c;
  border-radius: 7px;
  background: #92836b0a;
}
.books-search > svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: var(--books-muted);
}
.books-search input {
  width: 100%;
  min-width: 0;
  padding: 0;
  font-size: 12px;
  border: 0;
  background: transparent;
  color: inherit;
  outline: 0;
}
.books-search input::placeholder {
  color: var(--books-muted);
}
.books-search:focus-within {
  outline: 2px solid var(--books-accent);
  outline-offset: 2px;
}
.books-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 20px;
}
.books-nav button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  font-size: 12px;
  text-align: left;
}
.books-nav button > svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: #a18765;
}
.books-nav button > small {
  margin-left: auto;
  color: var(--books-muted);
  font-size: 12px;
}
.books-nav button:hover {
  background: #92836b10;
}
.books-nav button.selected {
  color: #97522f;
  background: var(--books-selected);
  font-weight: 600;
}
.books-nav button.selected > svg {
  color: #ae5d31;
}
.sidebar-label {
  padding: 24px 10px 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--books-muted);
  letter-spacing: 1px;
}
.books-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  container: books-main / inline-size;
}
.books-scroll {
  height: 100%;
  overflow-y: auto;
  padding: 25px 32px 18px;
  scrollbar-width: thin;
  scrollbar-color: #b7a99260 transparent;
}
.library-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 22px;
}
.library-header h1 {
  font-family: 'Songti SC', 'Noto Serif SC', SimSun, Georgia, serif;
  font-size: 30px;
  font-weight: 600;
  letter-spacing: 1px;
}
.import-button {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  white-space: nowrap;
  border: 1px solid #be9e7438;
  border-radius: 18px;
  padding: 7px 12px;
  color: var(--books-accent);
  background: transparent;
  font-size: 12px;
}
.import-button > span {
  font-size: 17px;
  line-height: 1;
}
.import-button:hover {
  background: #bc7e3110;
}
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
.section-heading h2 {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.3px;
}
.section-heading span {
  font-size: 12px;
  color: var(--books-muted);
}
.library-section,
.continue-section {
  margin-top: 25px;
}
.continue-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr));
  gap: 12px;
}
.continue-book {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 12px;
  border: 1px solid var(--books-line);
  border-radius: 9px;
  background: transparent;
  text-align: left;
  min-width: 0;
}
.continue-book:hover {
  background: #ac94710a;
}
.continue-cover {
  flex: 0 0 45px;
}
.continue-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.continue-info strong {
  font-size: 12px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.continue-info small {
  color: var(--books-muted);
  font-size: 12px;
}
.continue-arrow {
  color: var(--books-muted);
  font-size: 22px;
}
.reading-track {
  height: 2px;
  margin: 3px 0;
  background: var(--books-line);
  border-radius: 3px;
  overflow: hidden;
}
.reading-track i {
  display: block;
  height: 100%;
  background: #b98b4c;
}
.shelf-heading {
  align-items: flex-end;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--books-line);
}
.shelf-heading > div:first-child > span {
  display: block;
  margin-top: 5px;
}
.shelf-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.shelf-controls select {
  max-width: 100px;
  padding: 4px;
  border: 0;
  border-radius: 5px;
  color: var(--books-muted);
  background: var(--books-paper);
  font-size: 12px;
  cursor: pointer;
}
.layout-toggle {
  display: flex;
  gap: 2px;
}
.layout-toggle button {
  padding: 4px;
  border: 0;
  border-radius: 4px;
  color: var(--books-muted);
  background: transparent;
}
.layout-toggle svg {
  width: 16px;
  height: 16px;
}
.layout-toggle button[aria-pressed='true'] {
  color: var(--books-ink);
  background: var(--books-sidebar);
}
.book-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 24px;
  align-items: start;
  padding-top: 3px;
}
.library-book {
  position: relative;
  min-width: 0;
}
.book-open {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  transition: transform 0.2s ease;
}
.book-open:hover {
  transform: translateY(-4px);
}
.book-info {
  margin-top: 12px;
  padding-right: 18px;
}
.book-title {
  display: block;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 12px;
  text-align: left;
  line-height: 1.6;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.book-info > p {
  margin-top: 3px;
  color: var(--books-muted);
  font-size: 12px;
}
.book-meta {
  margin-top: 6px;
  color: #a09587;
  font-size: 12px;
}
.book-meta .finished-badge {
  color: #7c8d65;
}
.book-description {
  display: none;
}
.want-button {
  position: absolute;
  right: -4px;
  bottom: 35px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 26px;
  padding: 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--books-muted);
}
.want-button svg {
  width: 16px;
  height: 16px;
}
.want-button:hover,
.want-button--active {
  color: var(--books-accent);
  background: #ba754e0c;
}
.book-grid--list {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.book-grid--list .library-book {
  display: flex;
  align-items: center;
  gap: 20px;
  width: 100%;
  padding: 14px 4px;
  border-bottom: 1px solid var(--books-line);
}
.book-grid--list .book-open {
  flex: 0 0 55px;
}
.book-grid--list .book-info {
  flex: 1;
  min-width: 0;
  margin: 0;
}
.book-grid--list .book-title {
  font-size: 14px;
}
.book-grid--list .book-description {
  display: block;
  margin-top: 7px;
  color: var(--books-muted);
  font-size: 12px;
}
.book-grid--list .want-button {
  position: static;
  flex-shrink: 0;
}
.books-empty {
  display: flex;
  align-items: center;
  flex-direction: column;
  padding: 45px 12px;
  text-align: center;
}
.books-empty > svg {
  width: 45px;
  height: 45px;
  color: #b5a286;
}
.books-empty h3 {
  margin-top: 18px;
  font-family: 'Songti SC', SimSun, serif;
  font-size: 20px;
  font-weight: 500;
}
.books-alert {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 12px;
  padding: 9px 16px;
  color: #914d2b;
  background: #fff0d7;
  font-size: 12px;
}
.books-alert > span {
  flex: 1;
}
.books-alert > button {
  background: transparent;
  border: 0;
  font-size: 19px;
}
.books-notice {
  margin-bottom: 14px;
  color: #60804e;
  font-size: 12px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@container books-main (min-width: 920px) {
  .books-scroll {
    padding-inline: max(40px, calc((100% - 1000px) / 2));
  }
  .book-grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 28px;
  }
}
@container books-main (max-width: 470px) {
  .books-scroll {
    padding: 20px 18px;
  }
  .library-header h1 {
    font-size: 26px;
  }
  .book-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px 20px;
  }
  .shelf-controls {
    gap: 5px;
  }
  .section-heading > span {
    display: none;
  }
}
@container books (max-width: 700px) {
  .books-layout {
    flex-direction: column;
  }
  .books-sidebar {
    display: flex;
    flex: 0 0 auto;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding: 12px 14px 0;
    border-right: 0;
    border-bottom: 1px solid var(--books-line);
    overflow: visible;
  }
  .books-brand {
    margin: 0;
    padding: 0;
  }
  .books-brand > span {
    font-size: 22px;
  }
  .books-brand > svg {
    width: 22px;
    height: 22px;
  }
  .books-search {
    flex: 1;
    min-width: 120px;
  }
  .books-nav {
    flex: 1 0 100%;
    flex-wrap: wrap;
    flex-direction: row;
    margin-top: 0;
    gap: 4px;
    padding-bottom: 9px;
  }
  .books-nav button {
    width: auto;
    flex: 1 0 auto;
    padding: 8px 8px;
    gap: 4px;
    justify-content: center;
    font-size: 12px;
    white-space: nowrap;
  }
  .books-nav button > svg {
    width: 14px;
    height: 14px;
  }
  .books-nav button > small,
  .sidebar-label {
    display: none;
  }
}
:global([data-theme='dark'] .books-app) {
  --books-paper: #25231f;
  --books-sidebar: var(--material-sidebar);
  --books-ink: #ebe3d6;
  --books-muted: var(--app-text-secondary);
  --books-line: #403b33;
  --books-accent: #df9c6b;
  --books-selected: #51402e;
}
:global([data-theme='dark'] .books-window) {
  background: var(--material-sheen), var(--material-window);
}
:global([data-theme='dark'] .books-window .os-window__titlebar) {
  color: #e2d8c7;
  background: transparent;
}
:global([data-theme='dark'] .books-window .os-window__btn img) {
  filter: brightness(0) invert(1);
}
:global([data-theme='dark'] .books-nav button.selected) {
  color: #efb487;
}
@media (prefers-reduced-motion: reduce) {
  .book-open {
    transition: none;
  }
}

.book-title {
  font-size: 14px;
  font-weight: 600;
}
.book-meta {
  color: var(--books-muted);
}
.shelf-heading {
  flex-wrap: wrap;
  gap: 16px;
}
.import-button,
.books-nav button {
  min-height: 40px;
}
.layout-toggle button {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
}
.want-button {
  top: 8px;
  right: 8px;
  bottom: auto;
  width: 32px;
  height: 32px;
  border: 1px solid var(--books-line);
  border-radius: 8px;
  background: var(--books-paper);
}
.book-grid--list .want-button {
  width: 36px;
  height: 36px;
}
.book-open:focus-visible {
  outline-offset: 4px;
}
@container books-main (max-width: 380px) {
  .library-header {
    flex-wrap: wrap;
    gap: 12px;
  }
  .shelf-controls {
    width: 100%;
    justify-content: space-between;
  }
  .books-nav button {
    padding-inline: 8px;
  }
}
.library-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.refresh-button {
  min-height: 40px;
  padding: 8px 14px;
  border: 1px solid var(--books-line);
  border-radius: 8px;
  background: var(--books-paper);
  color: var(--books-accent);
  font-size: 13px;
}
.books-opening {
  margin-bottom: 16px;
  color: var(--books-muted);
  font-size: 13px;
}
.books-online-error {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin-bottom: 20px;
  border: 1px solid var(--books-line);
  border-radius: 10px;
  font-size: 13px;
  span {
    flex: 1;
  }
  button {
    padding: 8px 12px;
    border: 1px solid var(--books-line);
    border-radius: 8px;
    color: var(--books-accent);
    background: var(--books-paper);
  }
}
.delete-book-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 32px;
  margin-top: 8px;
  padding: 5px 8px;
  border: 1px solid var(--books-line);
  border-radius: 7px;
  color: var(--app-danger);
  background: transparent;
  font-size: 12px;
  svg {
    width: 15px;
    height: 15px;
  }
  &:hover {
    background: color-mix(in srgb, var(--app-danger) 8%, transparent);
  }
}
.book-grid--list .delete-book-button {
  flex-shrink: 0;
  margin-top: 0;
}
.book-delete-dialog {
  position: fixed;
  inset: 0;
  width: min(420px, calc(100vw - 32px));
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 24px;
  overflow-y: auto;
  border: 1px solid var(--material-stroke);
  border-radius: 16px;
  color: var(--app-text);
  background: var(--material-popover);
  box-shadow: var(--material-highlight), var(--material-shadow);
  &[open] {
    backdrop-filter: var(--material-filter);
  }
  &::backdrop {
    background: var(--material-scrim);
  }
  h2 {
    font-size: 19px;
    font-weight: 600;
  }
  p {
    margin-top: 16px;
    font-size: 13px;
    line-height: 1.8;
    overflow-wrap: anywhere;
  }
  footer {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 24px;
  }
  button {
    min-height: 38px;
    padding: 8px 16px;
    border: 1px solid var(--app-border);
    border-radius: 8px;
    color: var(--app-text);
    background: var(--material-control);
    font-size: 13px;
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .book-delete-confirm {
    color: #fff;
    border-color: #b8394b;
    background: #b8394b;
  }
}
.book-delete-error {
  color: var(--app-danger);
}
@media (pointer: coarse) {
  .delete-book-button,
  .book-delete-dialog button {
    min-height: 44px;
  }
}
</style>
