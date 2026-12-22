<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import type { AppWindowProps, Book, BooksSection } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import BookCover from './BookCover.vue'
import BookReader from './BookReader.vue'
import { paginateBook, bookProgress, importLocalBook, loadBooks, saveBooks } from './library'
import { removeBookImages } from './bookImages'

withDefaults(defineProps<AppWindowProps>(), { title: 'Books', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const loaded = loadBooks()
const books = ref<Book[]>(loaded.books)
const error = ref(loaded.error)
const section = ref<BooksSection>('read-now')
const query = ref('')
const sort = ref('recent')
const layout = ref('grid')
const readerId = ref<string | null>(null)
const input = ref<HTMLInputElement>()
const libraryHeading = ref<HTMLElement>()
const importing = ref(false)
const notice = ref('')
let importController: AbortController | undefined
onBeforeUnmount(() => importController?.abort())
let previousFocus: HTMLElement | null = null
const navItems: { id: BooksSection; name: string; path: string }[] = [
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
    ({ 'read-now': '立即阅读', library: '所有图书', want: '想读', finished: '已读完' })[
      section.value
    ],
)
const readerBook = computed(() => books.value.find((book) => book.id === readerId.value))
const featured = computed(
  () => books.value.find((book) => book.id === 'moonlight') ?? books.value[0]!,
)
const companion = computed(() => books.value.find((book) => book.id === 'walden') ?? featured.value)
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
      (section.value !== 'want' || book.want) &&
      (section.value !== 'finished' || book.finished) &&
      (!keyword ||
        `${book.title} ${book.author} ${book.category}`.toLocaleLowerCase().includes(keyword)),
  )
  return items.sort((a, b) =>
    sort.value === 'title'
      ? a.title.localeCompare(b.title, 'zh-CN')
      : sort.value === 'author'
        ? a.author.localeCompare(b.author, 'zh-CN')
        : (b.lastRead || b.addedAt) - (a.lastRead || a.addedAt),
  )
})

function commit(next: Book[]) {
  try {
    saveBooks(next)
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
function openBook(book: Book) {
  previousFocus = document.activeElement as HTMLElement | null
  // Reading remains available when browser persistence is disabled; failures stay visible.
  updateBook(book.id, { started: true, lastRead: Date.now() })
  readerId.value = book.id
}
async function closeReader() {
  readerId.value = null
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
                ><small v-if="index > 0">{{
                  item.id === 'library'
                    ? books.length
                    : item.id === 'want'
                      ? books.filter((book) => book.want).length
                      : finishedCount
                }}</small>
              </button>
            </template>
          </nav>
          <div class="sidebar-bottom">
            <div class="sidebar-monogram">B</div>
            <div>
              <strong>你的私人书房</strong>
              <p>好书，随时相伴</p>
            </div>
          </div>
        </aside>

        <main class="books-main">
          <div v-reveal="section" class="books-scroll">
            <header class="library-header">
              <div>
                <p class="header-eyebrow">
                  {{
                    section === 'read-now' ? '留一点时间，给阅读。' : '每一本书，都是一个新的世界。'
                  }}
                </p>
                <h1 ref="libraryHeading" tabindex="-1">
                  {{ query.trim() ? '搜索结果' : pageTitle }}
                </h1>
              </div>
              <button
                class="import-button"
                type="button"
                :disabled="importing"
                @click="input?.click()"
              >
                <span aria-hidden="true">＋</span>{{ importing ? '正在导入…' : '导入图书' }}
              </button>
            </header>
            <p v-if="notice" class="books-notice" role="status">{{ notice }}</p>

            <template v-if="section === 'read-now' && !query.trim()">
              <section class="editorial-feature" aria-label="今日精选">
                <div class="feature-copy">
                  <span class="feature-eyebrow">BOOKS · 每日灵感</span>
                  <h2>好故事，<br />值得慢慢读。</h2>
                  <p>从一页文字开始，把片刻留给自己。</p>
                  <button type="button" @click="openBook(featured)">
                    开始试读 <span aria-hidden="true">→</span>
                  </button>
                </div>
                <div class="feature-art" aria-hidden="true">
                  <span class="feature-orbit"></span>
                  <div class="feature-cover feature-cover--back">
                    <BookCover :book="companion" />
                  </div>
                  <div class="feature-cover feature-cover--front">
                    <BookCover :book="featured" />
                  </div>
                </div>
              </section>

              <section v-if="continuing.length" class="continue-section" aria-label="继续阅读">
                <div class="section-heading">
                  <h2>继续阅读</h2>
                  <span>回到上次停下的地方</span>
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
                        >第 {{ book.page + 1 }} / {{ paginateBook(book).pages.length }} 页</small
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
                  <h2>
                    {{
                      query.trim()
                        ? `“${query.trim()}”`
                        : section === 'read-now'
                          ? '为你精选'
                          : '你的藏书'
                    }}
                  </h2>
                  <span
                    >{{ filtered.length }} 本{{
                      section === 'read-now' && !query.trim() ? ' · 在经典中，发现新的共鸣' : ''
                    }}</span
                  >
                </div>
                <div class="shelf-controls">
                  <label
                    ><span class="sr-only">图书排序</span
                    ><select v-model="sort" aria-label="图书排序">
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
                    <span class="book-description">{{ book.subtitle }}</span>
                    <div class="book-meta">
                      <span v-if="book.finished" class="finished-badge">已读完 ✓</span
                      ><span v-else-if="book.started">{{ bookProgress(book) }}% · 阅读中</span
                      ><span v-else
                        >{{ book.category }} ·
                        {{
                          book.source === 'sample'
                            ? '试读'
                            : book.format === 'mobi'
                              ? 'MOBI'
                              : 'TXT'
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
                    query.trim()
                      ? '没有找到相关图书'
                      : section === 'want'
                        ? '下一本好书，等你发现'
                        : '让阅读慢慢积累'
                  }}
                </h3>
                <p>
                  {{
                    query.trim()
                      ? '试试其他书名、作者或分类。'
                      : section === 'want'
                        ? '点击图书旁的书签，将它加入想读。'
                        : '读完后，在阅读器中标记，它就会出现在这里。'
                  }}
                </p>
                <button v-if="!query.trim()" type="button" @click="navigate('library')">
                  浏览书库 →
                </button>
              </div>
            </section>
            <footer class="books-footer">
              <span>BOOKS</span>
              <p>支持 UTF-8 TXT（≤ 512 KB）与未加密 MOBI（≤ 20 MB）</p>
              <small>MOBI 支持插图 · 藏书、图片与进度保存在当前浏览器</small>
            </footer>
          </div>
        </main>
      </div>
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
.sidebar-bottom {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 18px 6px 0;
  margin-top: auto;
}
.sidebar-monogram {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  color: #a27e52;
  background: #ded5c5;
  font:
    18px Georgia,
    serif;
}
.sidebar-bottom strong {
  font-size: 12px;
  font-weight: 500;
}
.sidebar-bottom p {
  margin-top: 2px;
  font-size: 12px;
  color: var(--books-muted);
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
.header-eyebrow {
  margin-bottom: 6px;
  color: var(--books-muted);
  font-size: 12px;
  letter-spacing: 0.7px;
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
.editorial-feature {
  position: relative;
  display: flex;
  min-height: 210px;
  overflow: hidden;
  border-radius: 10px;
  background: #eee5d7;
  isolation: isolate;
}
.feature-copy {
  position: relative;
  z-index: 2;
  width: 54%;
  padding: 20px 28px;
}
.feature-eyebrow {
  font-size: 12px;
  letter-spacing: 2px;
  color: #a76b41;
}
.feature-copy h2 {
  margin-top: 10px;
  font-family: 'Songti SC', 'Noto Serif SC', SimSun, Georgia, serif;
  font-size: clamp(25px, 4cqw, 36px);
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 2px;
  color: #453f34;
}
.feature-copy > p {
  margin-top: 10px;
  font-size: 12px;
  line-height: 1.8;
  color: #8b7c68;
}
.feature-copy > button {
  display: inline-flex;
  align-items: center;
  gap: 20px;
  margin-top: 15px;
  padding: 7px 13px;
  border: 0;
  border-radius: 16px;
  background: #fffaf1;
  color: #97603c;
  font-size: 12px;
}
.feature-copy > button:hover {
  background: #fff;
}
.feature-copy > button > span {
  font-size: 14px;
}
.feature-art {
  position: relative;
  flex: 1;
  min-width: 0;
}
.feature-orbit {
  position: absolute;
  top: 28%;
  left: -15%;
  width: 150%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #dfd2ba5c;
}
.feature-orbit::before {
  content: '';
  position: absolute;
  inset: 15%;
  border: 1px solid #c7b7974d;
  border-radius: inherit;
}
.feature-cover {
  position: absolute;
  width: 40%;
  top: 16%;
}
.feature-cover--back {
  width: 42%;
  left: 40%;
  top: 15%;
  transform: rotate(13deg);
}
.feature-cover--front {
  width: 43%;
  left: 10%;
  top: 23%;
  transform: rotate(-10deg);
}
.feature-cover :deep(.book-cover) {
  box-shadow: 6px 12px 18px #55432c30;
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
.books-empty p {
  margin-top: 10px;
  color: var(--books-muted);
  font-size: 12px;
}
.books-empty button {
  margin-top: 20px;
  padding: 8px 16px;
  border: 0;
  border-radius: 20px;
  background: var(--books-sidebar);
  color: var(--books-accent);
  font-size: 12px;
}
.books-footer {
  padding-top: 36px;
  margin-top: 18px;
  border-top: 1px solid var(--books-line);
  text-align: center;
  color: var(--books-muted);
}
.books-footer > span {
  font-family: Georgia, serif;
  font-size: 12px;
  letter-spacing: 4px;
  color: #ad9574;
}
.books-footer p {
  margin-top: 8px;
  font-size: 12px;
}
.books-footer small {
  display: block;
  margin-top: 4px;
  font-size: 12px;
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
  .editorial-feature {
    min-height: 280px;
  }
  .feature-copy {
    padding: 28px 36px;
  }
  .feature-cover--front {
    width: 32%;
    left: 15%;
    top: 16%;
  }
  .feature-cover--back {
    width: 31%;
    left: 40%;
    top: 8%;
  }
}
@container books-main (max-width: 470px) {
  .books-scroll {
    padding: 20px 18px;
  }
  .header-eyebrow {
    font-size: 12px;
  }
  .library-header h1 {
    font-size: 26px;
  }
  .editorial-feature {
    min-height: 230px;
  }
  .feature-copy {
    padding: 20px;
    width: 57%;
  }
  .feature-copy h2 {
    font-size: 26px;
  }
  .feature-copy > p {
    font-size: 12px;
  }
  .feature-cover--front {
    width: 66%;
    left: 0;
    top: 34%;
  }
  .feature-cover--back {
    width: 64%;
    left: 22%;
    top: 20%;
  }
  .feature-eyebrow {
    font-size: 12px;
    letter-spacing: 1px;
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
@container books (max-width: 600px) {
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
    flex-direction: row;
    margin-top: 0;
    gap: 4px;
    padding-bottom: 9px;
  }
  .books-nav button {
    width: auto;
    flex: 1;
    padding: 8px 4px;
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
  .sidebar-label,
  .sidebar-bottom {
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
.books-nav button,
.feature-copy > button {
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
  .feature-copy {
    width: 100%;
    padding: 24px;
  }
  .feature-copy h2 {
    font-size: 28px;
    letter-spacing: 1px;
  }
  .feature-art {
    display: none;
  }
  .feature-copy > p {
    color: #6e604f;
    font-size: 13px;
  }
  .shelf-controls {
    width: 100%;
    justify-content: space-between;
  }
  .books-nav button {
    padding-inline: 8px;
  }
}
</style>
