<template>
  <section class="index-personalozation__view" aria-labelledby="personalization-title">
    <header class="personalization-heading">
      <h1 id="personalization-title">个性化</h1>
    </header>
    <section class="settings-card personalization-appearance" aria-labelledby="theme-mode-label">
      <div class="settings-section-heading">
        <h2 id="theme-mode-label">外观模式</h2>
      </div>
      <fieldset class="theme-options" aria-labelledby="theme-mode-label">
        <label
          v-for="option in themeOptions"
          :key="option.value"
          class="theme-option"
          :data-mode="option.value"
          :class="{ 'theme-option--active': themeStore.themeMode === option.value }"
        >
          <input
            type="radio"
            name="theme-mode"
            :value="option.value"
            :checked="themeStore.themeMode === option.value"
            @change="themeStore.switchTheme(option.value)"
          />
          <span class="theme-option__sample" aria-hidden="true"
            ><i class="theme-option__sidebar"></i
            ><span class="theme-option__window"><i></i><i></i><b></b></span
          ></span>
          <span class="theme-option__label">{{ option.label }}</span>
        </label>
      </fieldset>
    </section>
    <section class="settings-card personalization-wallpaper" aria-labelledby="wallpaper-title">
      <div class="settings-section-heading">
        <h2 id="wallpaper-title">桌面壁纸</h2>
        <div class="index-personalozation--upload">
          <button class="preview-btn" type="button" @click="triggerUpload">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              aria-hidden="true"
            >
              <path d="M4 4h16v16H4ZM4 16l5-5 4 4 3-3 4 4" />
              <circle cx="8" cy="8" r="1" /></svg
            >浏览照片
          </button>
          <input ref="fileInput" type="file" accept="image/*" @change="onFileChange" hidden />
        </div>
      </div>
      <div class="wallpaper-overview">
        <div class="index-personalozation--preview">
          <img v-if="store.current" :src="store.current" alt="当前桌面壁纸预览" decoding="async" />
          <div class="preview-dock" aria-hidden="true"><i v-for="n in 4" :key="n"></i></div>
          <div class="mask" aria-hidden="true">
            <div class="line-box"><div class="line" v-for="line in 3" :key="line"></div></div>
            <div class="box-btn"><div class="btn"></div></div>
          </div>
        </div>
      </div>
      <div class="index-personalozation--default wallpaper-library">
        <h3 class="title">系统壁纸</h3>
        <div class="list">
          <button
            v-for="(wallpaper, index) in wallpapers"
            :key="wallpaper.full"
            class="item"
            type="button"
            :class="{ active: store.current === wallpaper.full }"
            :aria-label="'使用系统壁纸 ' + (index + 1)"
            :aria-pressed="store.current === wallpaper.full"
            @click="store.selectWallpaper(wallpaper.full)"
          >
            <img
              :src="wallpaper.thumbnail"
              alt=""
              width="160"
              height="90"
              loading="lazy"
              decoding="async"
            />
          </button>
        </div>
      </div>
      <div v-if="store.history.length" class="index-personalozation--history wallpaper-library">
        <h3 class="title">最近使用的图像</h3>
        <div class="index-personalozation--history--list">
          <button
            v-for="(img, idx) in store.history"
            :key="idx"
            class="index-personalozation--history--item"
            type="button"
            :aria-label="'使用最近的壁纸 ' + (idx + 1)"
            :aria-pressed="store.current === img"
            :class="{ active: store.current === img }"
            @click="store.selectWallpaper(img)"
          >
            <img :src="img" alt="" width="160" height="90" loading="lazy" decoding="async" />
          </button>
        </div>
      </div>
    </section>
    <section class="settings-card index-personalozation--bing" aria-labelledby="bing-label">
      <div class="bing-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M4 5h16v14H4ZM4 16l5-5 4 4 3-3 4 4" />
          <circle cx="8" cy="9" r="1" />
        </svg>
      </div>
      <div class="bing-description">
        <label id="bing-label" for="bing-wallpaper">启用必应在线壁纸</label
        ><span v-if="store.bingLoading" role="status">正在加载今日壁纸…</span
        ><span v-else-if="store.bingError" class="bing-error" role="alert">{{
          store.bingError
        }}</span>
      </div>
      <div class="bing-controls">
        <button v-if="store.bingError" type="button" @click="store.loadBingWallpaper()">重试</button
        ><input
          id="bing-wallpaper"
          type="checkbox"
          role="switch"
          :checked="store.bingEnabled"
          :disabled="!store.initialized"
          @change="onBingChange"
        />
      </div>
    </section>
  </section>
</template>
<script lang="ts" setup>
import { ref, onUnmounted } from 'vue'
import { publicStore } from '@/stores/public'
import type { ThemeMode } from '@/tsInterface/index'
import { useWallpaperStore } from '@/stores/wallpaper'
import { wallpapers } from '@/config/wallpapers'

const store = useWallpaperStore()
const themeStore = publicStore()
const themeOptions: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '明亮' },
  { value: 'dark', label: '黑夜' },
]
const fileInput = ref<HTMLInputElement>()

const isMounted = ref(true)
let activeReader: FileReader | null = null

onUnmounted(() => {
  isMounted.value = false
  activeReader?.abort()
})

const triggerUpload = () => {
  fileInput.value?.click()
}

const onBingChange = (e: Event) => {
  activeReader?.abort()
  store.setBingEnabled((e.target as HTMLInputElement).checked)
}

const onFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  // Abort any previous in-progress read
  activeReader?.abort()

  const reader = new FileReader()
  activeReader = reader

  reader.onload = () => {
    if (!isMounted.value) return
    store.setWallpaper(reader.result as string)
  }
  reader.onerror = () => {
    activeReader = null
  }
  reader.readAsDataURL(file)
  input.value = ''
}
</script>
<style scoped lang="scss" src="../personalization.scss"></style>
