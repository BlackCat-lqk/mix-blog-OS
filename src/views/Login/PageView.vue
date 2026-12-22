<template>
  <main class="login-page" aria-label="账号登录">
    <Login :visible="true" @close="returnToDesktop" />
  </main>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import Login from './IndexView.vue'

const router = useRouter()
const returnToDesktop = () => router.replace({ name: 'home' })
</script>

<style scoped>
.login-page {
  min-height: 100dvh;
  background:
    radial-gradient(
      ellipse at 12% 12%,
      color-mix(in srgb, var(--app-accent) 15%, transparent),
      transparent 50%
    ),
    var(--app-surface-soft);
}
</style>
