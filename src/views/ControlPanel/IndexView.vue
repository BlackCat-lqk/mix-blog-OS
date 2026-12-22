<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AppWindowProps, ContentResource } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import { useUserInfoStore } from '@/stores/userInfo'
import UsersView from './components/UsersView.vue'
import ContentManager from './components/ContentManager.vue'
import AboutEditor from './components/AboutEditor.vue'

withDefaults(defineProps<AppWindowProps>(), { title: '控制面板', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const userStore = useUserInfoStore()
const selectedMenu = ref<'users' | 'about' | ContentResource>('users')
const isAdmin = computed(() => userStore.isAuthenticated && userStore.data.user.role === 'admin')
const groups = [
  {
    label: '账号与权限',
    items: [
      {
        id: 'users',
        name: '用户管理',
        path: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
      },
    ],
  },
  {
    label: '内容资料库',
    items: [
      {
        id: 'music',
        name: '音乐管理',
        path: 'M9 18V5l11-2v13M9 8l11-2M9 18a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3ZM20 16a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3Z',
      },
      { id: 'gallery/albums', name: '图集管理', path: 'M3 7h7l2-3h9v16H3ZM3 7V4h5' },
      { id: 'gallery/media', name: '媒体管理', path: 'M4 3h16v18H4ZM4 16l5-5 4 4 3-3 4 4M8 7h.01' },
    ],
  },
  {
    label: '站点内容',
    items: [
      {
        id: 'about',
        name: '关于页面',
        path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v6M12 7h.01',
      },
      {
        id: 'navigation/categories',
        name: '导航分类',
        path: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
      },
      {
        id: 'navigation/sites',
        name: '网站管理',
        path: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c4 5 4 13 0 18-4-5-4-13 0-18Z',
      },
    ],
  },
] as const
const selectedName = computed(
  () =>
    groups.flatMap((group) => [...group.items]).find((item) => item.id === selectedMenu.value)
      ?.name,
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
          <span class="panel-brand__icon" aria-hidden="true"
            ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="7" height="7" rx="2" />
              <rect x="14" y="3" width="7" height="7" rx="2" />
              <rect x="3" y="14" width="7" height="7" rx="2" />
              <rect x="14" y="14" width="7" height="7" rx="2" /></svg
          ></span>
          <div><strong>MIX OS</strong><span>管理工作区</span></div>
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
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path :d="item.path" /></svg
              ><span>{{ item.name }}</span
              ><i v-if="selectedMenu === item.id" aria-hidden="true"></i>
            </button>
          </div>
        </nav>
        <div class="panel-account">
          <span class="panel-account__avatar" aria-hidden="true">{{
            accountName?.slice(0, 1).toUpperCase()
          }}</span>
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
          <span>工作区 <i aria-hidden="true">/</i> <strong>{{ selectedName }}</strong></span
          ><span class="panel-topbar__badge"><span></span>管理员工作区</span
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
