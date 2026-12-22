<!-- 桌面视图负责应用总览及应用的打开、恢复、层级与关闭。 -->
<template>
  <main
    class="home"
    :style="{
      '--desktop-inset-left': `${sidebarInset}px`,
      '--desktop-sidebar-offset': `${sidebarOffset}px`,
      '--desktop-sidebar-width': `${sidebarWidth}px`,
      '--desktop-wallpaper':
        store.initialized && store.wallpaperUrl ? `url(${store.wallpaperUrl})` : 'none',
    }"
  >
    <div
      class="desktop"
      :class="{ 'desktop--weather': desktopWeather.desktopEnabled.value }"
      :inert="applicationsOpen"
    >
      <header class="desktop-intro">
        <span class="desktop-intro__brand">MIX <b>OS</b></span>
        <h1>日常，也有无限可能。</h1>
        <p>音乐、阅读与灵感，在这里相遇。</p>
      </header>
      <div class="desktop-app">
        <button
          v-for="app in availableApps"
          :key="app.enName"
          class="app-item"
          type="button"
          @click="openApp(app)"
        >
          <img :src="app.icon" alt="" width="36" height="36" />
          <span class="app-item__title">{{ app.zhName }}</span>
        </button>
      </div>
      <DesktopWeatherCard v-if="desktopWeather.desktopEnabled.value" @open="launchApp('Weather')" />
    </div>

    <div class="desktop-windows" :inert="applicationsOpen">
      <component
        :is="app.component"
        v-for="app in activeApps"
        :key="app.enName"
        :minimized="app.window.minimized"
        :title="app.zhName"
        :icon="app.icon"
        :navigation="app.enName === 'Setting' ? settingsNavigation : undefined"
        :minimize-target="() => desktopSidebar?.getAppBounds(app.enName)"
        :visible="!applicationsOpen"
        :style="{ zIndex: app.window.zIndex }"
        @update:minimized="setMinimized(app.enName, $event)"
        @activate="activateWindow(app.enName)"
        @close="closeWindow(app.enName)"
      />
    </div>

    <AppTransition mode="default">
      <ApplicationsOverview
        v-if="applicationsOpen"
        :apps="availableApps"
        @close="applicationsOpen = false"
        @launch="launchApp"
      />
    </AppTransition>

    <DesktopSidebar
      ref="desktopSidebar"
      :apps="sidebarApps"
      :active-window-id="applicationsOpen ? undefined : activeWindowId"
      :applications-open="applicationsOpen"
      @desktop="returnToDesktop"
      @applications="applicationsOpen = !applicationsOpen"
      @activate="activateApp"
      @personalize="openPersonalization"
    />
  </main>
</template>
<script setup lang="ts">
import { ref, watch, computed, defineAsyncComponent, onMounted, onUnmounted, provide } from 'vue'
import appConfig from '@/config/index'
import type { AppItem, SettingsNavigation } from '@/tsInterface/index'
import { useWallpaperStore } from '@/stores/wallpaper'
import { initializeDesktopCompanion } from '@/utils/desktopCompanion'
import { useUserInfoStore } from '@/stores/userInfo'
import { defaultWallpaper } from '@/config/wallpapers'
import DesktopSidebar from '@/components/Desktop/DesktopSidebar.vue'
import { useDesktopWindows } from '@/components/Desktop/useDesktopWindows'
import { windowBoundsKey } from '@/components/OsWindow/windowBounds'
import { useWeather, weatherKey } from '@/views/Weather/useWeather'
import DesktopWeatherCard from '@/components/Desktop/DesktopWeatherCard.vue'

const store = useWallpaperStore()
const userStore = useUserInfoStore()
const availableApps = computed(() =>
  appConfig.filter(
    (app) =>
      (!app.requiresAuth || userStore.isAuthenticated) &&
      (!app.requiresAdmin || (userStore.isAuthenticated && userStore.data.user.role === 'admin')),
  ),
)
const applicationsOpen = ref(false)
const desktopSidebar = ref<InstanceType<typeof DesktopSidebar>>()
const sidebarOffset = 8
const sidebarWidth = 52
const sidebarInset = sidebarOffset + sidebarWidth
const ApplicationsOverview = defineAsyncComponent(
  () => import('@/components/Desktop/ApplicationsOverview.vue'),
)
const {
  windows,
  activeWindowId,
  activateWindow,
  openWindow,
  setMinimized,
  toggleWindow,
  closeWindow,
  showDesktop,
} = useDesktopWindows()
const desktopWeather = useWeather(() => windows.value.some((item) => item.id === 'Weather'))
provide(weatherKey, desktopWeather)
const settingsNavigation = ref<SettingsNavigation>()

const activeApps = computed(() =>
  windows.value.flatMap((window) => {
    const app = availableApps.value.find((item) => item.enName === window.id)
    return app ? [{ ...app, window }] : []
  }),
)
const sidebarApps = computed(() =>
  activeApps.value.map((app) => ({
    id: app.enName,
    name: app.zhName || app.enName,
    icon: app.icon,
    minimized: app.window.minimized,
  })),
)

// 公共窗口只接收可用工作区边界，不依赖桌面状态栏的具体布局。
const viewport = ref({ width: window.innerWidth, height: window.innerHeight })
const updateViewport = () => {
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
}
provide(
  windowBoundsKey,
  computed(() => ({
    left: sidebarInset,
    top: 0,
    width: Math.max(0, viewport.value.width - sidebarInset),
    height: viewport.value.height,
  })),
)
onMounted(() => window.addEventListener('resize', updateViewport))
onUnmounted(() => window.removeEventListener('resize', updateViewport))
let stopCompanion: (() => void) | undefined
onMounted(() => {
  stopCompanion = initializeDesktopCompanion()
})
onUnmounted(() => stopCompanion?.())

const openApp = (app: AppItem) => {
  if (!availableApps.value.some((item) => item.enName === app.enName)) return
  applicationsOpen.value = false
  openWindow(app.enName)
}

const activateApp = (id: string) => {
  if (!availableApps.value.some((item) => item.enName === id)) return
  if (applicationsOpen.value) {
    applicationsOpen.value = false
    openWindow(id)
  } else {
    toggleWindow(id)
  }
}

const returnToDesktop = () => {
  applicationsOpen.value = false
  showDesktop()
}

const launchApp = (id: string) => {
  const app = availableApps.value.find((item) => item.enName === id)
  if (!app) return
  openApp(app)
}

const openPersonalization = () => {
  const app = appConfig.find((item) => item.enName === 'Setting')
  if (!app) return
  settingsNavigation.value = { section: 'personalization' }
  openApp(app)
}

watch(
  availableApps,
  (apps) => {
    windows.value
      .filter((window) => !apps.some((app) => app.enName === window.id))
      .forEach((window) => closeWindow(window.id))
  },
  { flush: 'sync' },
)

watch(
  () => store.initialized,
  (ready) => {
    if (ready && !store.current) {
      store.setDefaultWallpaper(defaultWallpaper)
    }
  },
)
</script>

<style scoped lang="scss">
.home {
  position: relative;
  height: 100dvh;
  overflow: hidden;
  background: #1e1e1e var(--desktop-wallpaper) center / cover no-repeat;
}

.desktop {
  position: relative;
  height: 100%;
  padding-left: var(--desktop-inset-left);
  overflow: hidden;
}

.desktop-windows {
  position: absolute;
  inset: 0;
  z-index: 1;
  isolation: isolate;
  pointer-events: none;

  > :deep(.os-window) {
    pointer-events: auto;
  }
}

.desktop-app {
  display: flex;
  flex-wrap: wrap;
  flex-direction: column;
  align-content: start;
  height: 100%;
  padding: 24px 20px;
  gap: 8px;
}

.app-item {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 8px;
  width: 88px;
  height: 88px;
  padding: 10px 4px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  user-select: none;

  img {
    width: 40px;
    min-width: 36px;
    height: auto;
    pointer-events: none;
  }

  &__title {
    color: #fff;
    font-size: 13px;
    height: 18px;
    line-height: 18px;
    text-align: center;
    padding: 0 4px;
    border-radius: 2px;
    pointer-events: none;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
  }

  &:hover {
    background-color: rgba(255, 255, 255, 0.1);
  }

  &:focus-visible {
    outline: 2px solid #fff;
  }
}
.desktop-intro {
  position: absolute;
  top: clamp(32px, 7vh, 80px);
  right: clamp(24px, 5vw, 80px);
  max-width: 45%;
  color: #fff;
  text-align: right;
  pointer-events: none;
  text-shadow: 0 2px 12px #0009;
}
.desktop-intro__brand {
  font-size: 12px;
  letter-spacing: 0.24em;
}
.desktop-intro__brand b {
  font-weight: 400;
  opacity: 0.7;
}
.desktop-intro h1 {
  margin-top: 12px;
  font-size: clamp(22px, 2.4vw, 36px);
  font-weight: 500;
  letter-spacing: -0.04em;
}
.desktop-intro p {
  margin-top: 10px;
  font-size: 13px;
  color: #e2e8f0;
}
@media (max-width: 640px) {
  .desktop-intro {
    display: none;
  }
  .desktop-app {
    padding: 20px 12px;
    gap: 8px;
  }
}
@media (max-width: 640px), (max-height: 560px) {
  .desktop--weather .desktop-app {
    height: calc(100% - 200px);
    overflow: auto;
  }
}
</style>
