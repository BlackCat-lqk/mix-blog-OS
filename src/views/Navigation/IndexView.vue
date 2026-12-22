<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { AppWindowProps, NavigationCategory } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import { getNavigationTree } from '@/server/content'

withDefaults(defineProps<AppWindowProps>(), {
  title: '导航',
  visible: true,
})
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const categories = ref<NavigationCategory[]>([])
const loading = ref(false)
const error = ref('')
const selectedId = ref('')
const query = ref('')
const selectedCategory = computed(() =>
  categories.value.find((category) =>
    category.children.some((child) => child.id === selectedId.value),
  ),
)
const selectedSubcategory = computed(() =>
  selectedCategory.value?.children.find((child) => child.id === selectedId.value),
)
const filteredSites = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase()
  return (selectedSubcategory.value?.sites ?? []).filter(
    (site) =>
      !keyword ||
      `${site.title} ${site.description} ${site.url}`.toLocaleLowerCase().includes(keyword),
  )
})
const failedIcons = ref(new Set<string>())
let controller: AbortController | undefined
async function load() {
  controller?.abort()
  const current = new AbortController()
  controller = current
  loading.value = true
  error.value = ''
  categories.value = []
  try {
    const result = await getNavigationTree(current.signal)
    if (current.signal.aborted) return
    categories.value = result
    if (
      !result.some((category) => category.children.some((child) => child.id === selectedId.value))
    ) {
      selectedId.value = result.find((category) => category.children.length)?.children[0]?.id ?? ''
    }
    failedIcons.value.clear()
  } catch (cause) {
    if (!current.signal.aborted)
      error.value = cause instanceof Error ? cause.message : '导航加载失败'
  } finally {
    if (!current.signal.aborted) loading.value = false
  }
}
onMounted(load)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    :title="title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <template #sidebar>
      <nav class="navigation-sidebar" aria-label="网站分类">
        <div class="navigation-sidebar__title">网站分类</div>
        <AppSkeleton v-if="loading" :count="5" label="正在加载分类…" />
        <details v-for="category in categories" :key="category.id" class="category" open>
          <summary class="category__title">{{ category.title }}</summary>
          <div class="category__children">
            <button
              v-for="child in category.children"
              :key="child.id"
              type="button"
              class="category__item"
              :class="{ 'category__item--active': selectedId === child.id }"
              :aria-current="selectedId === child.id ? 'page' : undefined"
              @click="
                selectedId = child.id;
                query = ''
              "
            >
              <span>{{ child.title }}</span>
              <span class="category__count">{{ child.sites.length }}</span>
            </button>
          </div>
        </details>
      </nav>
    </template>

    <section class="navigation-content" aria-label="分类网站" :aria-busy="loading">
      <header class="navigation-content__header">
        <span class="navigation-content__parent">{{ selectedCategory?.title }}</span>
        <div class="navigation-content__heading">
          <h1>{{ selectedSubcategory?.title || '网站导航' }}</h1>
          <span role="status">{{ filteredSites.length }} 个网站</span>
          <button type="button" :disabled="loading" @click="load">刷新</button>
        </div>
        <p class="navigation-content__intro">收藏值得一访的好网站，让灵感触手可及。</p>
        <label class="navigation-search"
          ><svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m16 16 4.5 4.5" /></svg
          ><input
            v-model="query"
            type="search"
            aria-label="搜索当前分类网站"
            placeholder="搜索当前分类的网站"
        /></label>
      </header>
      <AppSkeleton v-if="loading" variant="cards" :count="6" label="正在加载导航…" />
      <div v-else-if="error" class="navigation-state" role="alert">
        <h2>暂时无法加载网站</h2>
        <p>{{ error }}</p>
        <button type="button" @click="load">重新加载</button>
      </div>
      <div v-else :key="selectedId" v-reveal class="website-grid">
        <a
          v-for="site in filteredSites"
          :key="site.id"
          class="website-card"
          :href="site.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <div class="website-card__header">
            <div class="website-card__icon">
              <img
                v-if="site.icon && !failedIcons.has(site.id)"
                :src="site.icon"
                alt=""
                width="32"
                height="32"
                loading="lazy"
                decoding="async"
                @error="failedIcons.add(site.id)"
              />
              <span v-else aria-hidden="true">{{ site.title.slice(0, 1) }}</span>
            </div>
            <h2 :title="site.title">{{ site.title }}</h2>
          </div>
          <p class="website-card__description" :title="site.description">{{ site.description }}</p>
        </a>
        <div v-if="!filteredSites.length" class="navigation-state" role="status">
          <h2>{{ query.trim() ? '没有找到相关网站' : '这里还有更多可能' }}</h2>
          <p>
            {{
              query.trim()
                ? '试试其他名称、描述或网址。'
                : categories.length
                  ? '该分类下暂无网站，试试其他分类。'
                  : '暂无导航分类和网站，请稍后再来看看。'
            }}
          </p>
          <button v-if="query.trim()" type="button" @click="query = ''">清除搜索</button>
        </div>
      </div>
    </section>
  </OsWindow>
</template>

<style scoped lang="scss">
.navigation-content button {
  padding: 6px 10px;
  border: 1px solid #8884;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 12px;
}
.navigation-sidebar {
  background: var(--material-sidebar);
  border-radius: 12px;
  flex: 0 0 clamp(112px, 22%, 180px);
  min-width: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  color: var(--app-window-color);
  padding: 16px 4px 8px;

  &__title {
    margin: 0 10px 20px;
    font-size: 15px;
    font-weight: 600;
  }
}

.category {
  margin-bottom: 14px;

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    list-style: none;
    &::-webkit-details-marker {
      display: none;
    }
    &::before {
      content: '';
      width: 5px;
      height: 5px;
      flex-shrink: 0;
      border-right: 1.5px solid currentColor;
      border-bottom: 1.5px solid currentColor;
      transform: rotate(-45deg);
    }
  }

  &[open] &__title::before {
    transform: rotate(45deg);
  }

  &__children {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 4px;
  }

  &__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 10px 12px 10px 24px;
    border: 0;
    border-radius: 8px;
    color: inherit;
    background: transparent;
    font: inherit;
    font-size: 13px;
    text-align: left;
    cursor: pointer;

    &:hover {
      background: var(--app-window-header-option-bg);
    }

    &--active,
    &--active:hover {
      background: var(--app-selected);
      color: var(--app-accent);
    }
  }

  &__count {
    font-size: 12px;
    opacity: 0.65;
  }
}

.navigation-content {
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: 24px;
  overflow-y: auto;
  scrollbar-width: thin;
  color: var(--app-text);

  &__header {
    margin-bottom: 24px;
  }

  &__parent {
    color: var(--app-text-secondary);
    font-size: 12px;
  }

  &__heading {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 8px;

    h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 600;
    }

    > span {
      color: var(--app-text-secondary);
      font-size: 12px;
    }
  }

  &__empty {
    color: var(--app-text-secondary);
    font-size: 13px;
  }
}

.website-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 16px;
}

.website-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  color: inherit;
  background: var(--material-card);
  box-shadow: var(--material-highlight);
  text-decoration: none;

  &:hover {
    border-color: var(--app-accent);
    background: var(--app-hover);
  }

  &__header {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;

    h2 {
      flex: 1;
      min-width: 0;
      margin: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 14px;
      font-weight: 600;
    }
  }

  &__icon {
    display: grid;
    place-items: center;
    flex: 0 0 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--app-surface-soft);
    color: var(--app-accent);
    font-weight: 600;

    img {
      width: 28px;
      height: 28px;
      object-fit: contain;
    }
  }

  &__description {
    display: -webkit-box;
    min-width: 0;
    min-height: 40px;
    margin: 0;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow-wrap: anywhere;
    color: var(--app-text-secondary);
    font-size: 13px;
    line-height: 20px;
  }
}

.category__title:focus-visible,
.category__item:focus-visible,
.website-card:focus-visible {
  outline: 2px solid var(--app-accent);
  outline-offset: -2px;
}
.navigation-content__heading h1 {
  font-size: 28px;
}
.navigation-content__heading > button {
  margin-left: auto;
  min-height: 36px;
  padding-inline: 14px;
  background: var(--app-surface-soft);
}
.navigation-content__intro {
  margin-top: 8px;
  font-size: 13px;
  color: var(--app-text-secondary);
}
.navigation-search {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 20px;
  max-width: 480px;
  min-height: 42px;
  padding: 8px 12px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: var(--app-input-bg);
}
.navigation-search svg {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  color: var(--app-text-secondary);
}
.navigation-search input {
  min-width: 0;
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--app-text);
  font-size: 14px;
}
.navigation-search:focus-within {
  outline: 2px solid var(--app-accent);
  outline-offset: 2px;
}
.navigation-state {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 220px;
  padding: 24px;
  border: 1px dashed var(--app-border);
  border-radius: 12px;
  text-align: center;
  background: var(--app-surface-soft);
}
.navigation-state h2 {
  font-size: 17px;
}
.navigation-state p {
  font-size: 13px;
  color: var(--app-text-secondary);
  overflow-wrap: anywhere;
}
@container os-window (max-width: 560px) {
  .navigation-sidebar {
    flex: 0 0 auto;
    max-height: 160px;
    padding: 8px;
    border-bottom: 1px solid var(--app-border);
  }
  .navigation-sidebar__title {
    margin: 0 4px 8px;
    font-size: 13px;
  }
  .category {
    display: inline-block;
    vertical-align: top;
    margin: 0 8px 0 0;
  }
  .category__children {
    flex-direction: row;
    flex-wrap: wrap;
  }
  .category__item {
    padding: 8px 10px;
  }
  .navigation-content {
    padding: 20px 16px;
  }
}
</style>
