<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import type { ErrorStatusCode } from '@/tsInterface/index'

const props = defineProps<{ code: ErrorStatusCode }>()
const router = useRouter()
const pages = {
  403: {
    title: '暂无访问权限',
    description: '你暂时无法访问此页面，请确认当前账号是否具备相应权限。',
  },
  404: {
    title: '页面不存在',
    description: '页面可能已经被移动或删除，也可以检查一下访问地址是否正确。',
  },
  500: { title: '服务暂时不可用', description: '服务遇到了一点问题，请稍后重试，或先返回桌面。' },
}
const page = computed(() => pages[props.code])
const canGoBack = computed(() => Boolean(router.options.history.state.back))
</script>

<template>
  <main class="error-page" aria-labelledby="error-title">
    <section class="error-page__card">
      <p class="error-page__code">{{ code }}</p>
      <h1 id="error-title">{{ page.title }}</h1>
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
    border: 1px solid var(--app-border);
    border-radius: 24px;
    background: var(--app-surface);
    box-shadow: 0 16px 48px rgba(71, 51, 111, 0.06);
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
    border-radius: 10px;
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
</style>
