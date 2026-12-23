<!-- 设置应用负责业务状态，通过公共窗口组合导航、内容与登录弹窗。 -->
<script setup lang="ts">
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import OsWindow from '@/components/OsWindow/index.vue'
import WindowSidebar from '@/components/OsWindow/WindowSidebar.vue'
import type { AppWindowProps, SettingsNavigation, WindowSidebarItem } from '@/tsInterface/index'
import personalizationIcon from '@/assets/setting/icons/personalization.png'
import accountIcon from '@/assets/setting/icons/user-solid.png'
import PersonalizationView from './components/PersonalizationView.vue'
import AccountView from './components/AccountView.vue'
import { useUserInfoStore } from '@/stores/userInfo.ts'
import userIcon from '@/assets/icons/user.svg'

const props = withDefaults(defineProps<AppWindowProps & { navigation?: SettingsNavigation }>(), {
  visible: true,
  title: '设置',
})
const emit = defineEmits<{ close: []; activate: [] }>()
const minimized = defineModel<boolean>('minimized', { default: false })
const userStore = useUserInfoStore()
const avatarFailed = ref(false)
const avatar = computed(() => (!avatarFailed.value && userStore.data.user.avatar) || userIcon)
watch(
  () => userStore.data.user.avatar,
  () => {
    avatarFailed.value = false
  },
)
const username = computed(() => userStore.data?.user?.userName || '未登录')
const showLoginModal = ref(false)
const Login = defineAsyncComponent(() => import('@/views/Login/IndexView.vue'))
const selectedMenu = ref('personalization')

const menuList = computed<WindowSidebarItem[]>(() => {
  const items = [{ id: 'personalization', name: '个性化', icon: personalizationIcon }]
  if (userStore.data?.user.isLogin) {
    items.push({ id: 'account', name: '账户', icon: accountIcon })
  }
  return items
})

watch(
  () => userStore.data?.user.isLogin,
  (loggedIn) => {
    selectedMenu.value = loggedIn ? 'account' : 'personalization'
  },
  { immediate: true },
)

watch(
  () => props.navigation,
  (navigation) => {
    if (navigation && menuList.value.some((item) => item.id === navigation.section)) {
      selectedMenu.value = navigation.section
    }
  },
  { immediate: true },
)
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="settings-window"
    :title="title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <template #sidebar>
      <WindowSidebar v-model="selectedMenu" :items="menuList" label="设置导航">
        <template #header>
          <button
            class="setting-account"
            type="button"
            :aria-label="userStore.isAuthenticated ? '查看账户资料' : '打开登录窗口'"
            @click="
              userStore.isAuthenticated ? (selectedMenu = 'account') : (showLoginModal = true)
            "
          >
            <span class="setting-account__avatar">
              <img
                :src="avatar"
                alt="账户头像"
                width="44"
                height="44"
                @error="avatarFailed = true"
              />
            </span>
            <span class="setting-account__details"
              ><span class="setting-account__username">{{ username }}</span></span
            ><svg
              class="setting-account__arrow"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              aria-hidden="true"
            >
              <path d="m9 5 7 7-7 7" />
            </svg>
          </button>
        </template>
      </WindowSidebar>
    </template>

    <div class="setting-content">
      <PersonalizationView v-if="selectedMenu === 'personalization'" />
      <AccountView v-else-if="selectedMenu === 'account' && userStore.isAuthenticated" />
    </div>
    <Login
      v-if="showLoginModal && !minimized && visible"
      :visible="showLoginModal"
      @login-status="showLoginModal = !$event"
      @close="showLoginModal = false"
    />
  </OsWindow>
</template>

<style scoped lang="scss" src="./settings-shell.scss"></style>
