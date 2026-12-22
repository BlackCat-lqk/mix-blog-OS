<script setup lang="ts">
import { computed } from 'vue'
import { publicStore } from '@/stores/public'
import lightLogo from '@/assets/logo/logo-light.png'
import darkLogo from '@/assets/logo/logo-dark.png'

const preferences = publicStore()
const logo = computed(() => (preferences.theme === 'dark' ? darkLogo : lightLogo))
</script>

<template>
  <img class="brand-logo" :src="logo" alt="MIX OS" width="144" height="100" />
</template>

<style scoped>
.brand-logo {
  display: block;
  flex-shrink: 0;
  width: 120px;
  height: auto;
  aspect-ratio: 1.44;
  object-fit: contain;
}
</style>
