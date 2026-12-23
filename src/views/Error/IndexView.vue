<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import NotFoundAnimation from './NotFoundAnimation.vue'
import type { ErrorStatusCode } from '@/tsInterface/index'

const props = defineProps<{ code: ErrorStatusCode }>()
const router = useRouter()
const route = useRoute()
const pages = {
  403: {
    title: '暂无访问权限',
    description: '你暂时无法访问此页面，请确认当前账号是否具备相应权限。',
  },
  404: {
    title: '页面不存在',
    description: '页面可能已移动或删除，回到桌面继续探索吧。',
  },
  500: { title: '服务暂时不可用', description: '服务遇到了一点问题，请稍后重试，或先返回桌面。' },
}
const page = computed(() => pages[props.code])
const canGoBack = computed(() => Boolean(route.fullPath && router.options.history.state.back))
</script>

<template>
  <main
    class="error-page"
    :class="{ 'error-page--not-found': code === 404 }"
    aria-labelledby="error-title"
  >
    <section class="error-page__card">
      <NotFoundAnimation v-if="code === 404" />
      <p v-else class="error-page__code">{{ code }}</p>
      <h1 id="error-title">
        <span v-if="code === 404" class="error-page__sr-only">404 · </span>{{ page.title }}
      </h1>
      <p class="error-page__description">{{ page.description }}</p>
      <nav class="error-page__actions" aria-label="页面导航">
        <RouterLink class="error-page__home" :to="{ name: 'home' }" replace>返回桌面</RouterLink>
        <button v-if="canGoBack" type="button" @click="router.back()">返回上一页</button>
      </nav>
    </section>
  </main>
</template>

<style scoped lang="scss">
.error-page {
  display: grid;
  min-height: 100dvh;
  place-items: center;
  padding: 32px 20px;
  background: var(--app-page-gradient);
  color: var(--app-text);

  &__card {
    width: min(540px, 100%);
    padding: 48px 28px;
    text-align: center;
  }

  &__code {
    margin-bottom: 20px;
    color: var(--app-accent);
    font-size: clamp(80px, 16vw, 128px);
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  h1 {
    font-size: 24px;
    font-weight: 600;
  }

  &__description {
    margin-top: 16px;
    color: var(--app-text-secondary);
    font-size: 14px;
    line-height: 1.8;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
    margin-top: 32px;
  }

  a,
  button {
    padding: 10px 20px;
    border: 1px solid var(--app-border);
    border-radius: 5px;
    background: var(--app-surface);
    color: var(--app-text-secondary);
    font: inherit;
    font-size: 13px;
    text-decoration: none;
    cursor: pointer;
    &:hover {
      background: var(--app-hover);
    }
    &:focus-visible {
      outline: 2px solid var(--app-accent);
      outline-offset: 3px;
    }
  }

  a.error-page__home {
    border-color: var(--app-accent);
    background: var(--app-accent);
    color: var(--app-on-accent);
    &:hover {
      filter: brightness(0.92);
    }
  }
}

.error-page--not-found .error-page__card {
  width: min(720px, 100%);
  padding: 24px 32px 36px;
}
.error-page--not-found h1 {
  margin-top: 12px;
}
.error-page--not-found .error-page__description {
  margin-top: 12px;
}
.error-page--not-found .error-page__actions {
  margin-top: 24px;
}
.error-page a,
.error-page button {
  line-height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.error-page__sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 480px) {
  .error-page {
    padding: 24px 16px;
  }
  .error-page--not-found .error-page__card {
    padding: 18px 18px 28px;
  }
}
</style>
