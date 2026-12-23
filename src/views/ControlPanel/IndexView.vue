<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import type { AppWindowProps, ContentResource } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import defaultAvatar from '@/assets/icons/user.svg'
import systemIcon from '@/assets/controlPanel/systemMonitoring.png'
import userIcon from '@/assets/controlPanel/user.png'
import booksIcon from '@/assets/controlPanel/books.png'
import musicIcon from '@/assets/controlPanel/music.png'
import albumIcon from '@/assets/controlPanel/photoGallery.png'
import mediaIcon from '@/assets/controlPanel/media.png'
import aboutIcon from '@/assets/controlPanel/about.png'
import navigationIcon from '@/assets/controlPanel/navigation.png'
import webIcon from '@/assets/controlPanel/web.png'
import BrandLogo from '@/components/BrandLogo.vue'
import { useUserInfoStore } from '@/stores/userInfo'
import UsersView from './components/UsersView.vue'
import ContentManager from './components/ContentManager.vue'
import AboutEditor from './components/AboutEditor.vue'

withDefaults(defineProps<AppWindowProps>(), { title: '控制面板', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const userStore = useUserInfoStore()
const SystemMonitor = defineAsyncComponent(() => import('./components/SystemMonitor.vue'))
const selectedMenu = ref<'users' | 'about' | 'system' | ContentResource>('users')
const isAdmin = computed(() => userStore.isAuthenticated && userStore.data.user.role === 'admin')
const groups = [
  {
    label: '工作区',
    items: [
      { id: 'system', name: '系统监控', icon: systemIcon },
      { id: 'users', name: '用户管理', icon: userIcon },
    ],
  },
  {
    label: '内容资料库',
    items: [
      { id: 'books', name: '图书管理', icon: booksIcon },
      { id: 'music', name: '音乐管理', icon: musicIcon },
      { id: 'gallery/albums', name: '图集管理', icon: albumIcon },
      { id: 'gallery/media', name: '媒体管理', icon: mediaIcon },
    ],
  },
  {
    label: '站点管理',
    items: [
      { id: 'about', name: '关于页面', icon: aboutIcon },
      { id: 'navigation/categories', name: '导航分类', icon: navigationIcon },
      { id: 'navigation/sites', name: '网站管理', icon: webIcon },
    ],
  },
] as const
const selectedGroup = computed(
  () => groups.find((group) => group.items.some((item) => item.id === selectedMenu.value))?.label,
)
const avatarFailed = ref(false)
const accountAvatar = computed(
  () => (!avatarFailed.value && userStore.data.user.avatar) || defaultAvatar,
)
watch(
  () => userStore.data.user.avatar,
  () => {
    avatarFailed.value = false
  },
)
const accountName = computed(() => userStore.data.user.userName || userStore.data.user.email)
</script>

<template>
  <OsWindow
    v-if="isAdmin"
    v-model:minimized="minimized"
    class="control-panel-window"
    :title="title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="panel-shell">
      <aside class="panel-sidebar" aria-label="管理工作区">
        <div class="panel-brand">
          <BrandLogo />
          <div><strong>控制中心</strong><span>管理工作区</span></div>
        </div>
        <nav class="panel-navigation" aria-label="控制面板导航">
          <div v-for="group in groups" :key="group.label" class="panel-nav-group">
            <p>{{ group.label }}</p>
            <button
              v-for="item in group.items"
              :key="item.id"
              type="button"
              :aria-current="selectedMenu === item.id ? 'page' : undefined"
              @click="selectedMenu = item.id"
            >
              <img :src="item.icon" alt="" width="28" height="28" draggable="false" /><span>{{
                item.name
              }}</span><i v-if="selectedMenu === item.id" aria-hidden="true"></i>
            </button>
          </div>
        </nav>
        <div class="panel-account">
          <img
            class="panel-account__avatar"
            :src="accountAvatar"
            alt="当前登录用户头像"
            width="38"
            height="38"
            @error="avatarFailed = true"
          />
          <div>
            <strong :title="accountName">{{ accountName }}</strong><span><i></i>管理员</span>
          </div>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
          >
            <path d="m12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6Z" />
            <path d="m8 12 3 3 5-6" />
          </svg>
        </div>
      </aside>
      <div class="panel-main">
        <header class="panel-topbar">
          <span>控制面板 <i aria-hidden="true">/</i> <strong>{{ selectedGroup }}</strong></span
          ><span class="panel-topbar__badge"><span></span>管理员模式</span
          ><label class="panel-mobile-nav"
            ><span class="sr-only">管理模块</span
            ><select v-model="selectedMenu" aria-label="管理模块">
              <optgroup v-for="group in groups" :key="group.label" :label="group.label">
                <option v-for="item in group.items" :key="item.id" :value="item.id">
                  {{ item.name }}
                </option>
              </optgroup>
            </select></label
          >
        </header>
        <UsersView v-if="selectedMenu === 'users'" :active="visible && !minimized" />
        <SystemMonitor v-else-if="selectedMenu === 'system'" :active="visible && !minimized" />
        <AboutEditor v-else-if="selectedMenu === 'about'" />
        <ContentManager
          v-else
          :key="selectedMenu"
          :resource="selectedMenu"
          :active="visible && !minimized"
        />
      </div>
    </div>
  </OsWindow>
</template>

<style scoped lang="scss" src="./panel-shell.scss"></style>
