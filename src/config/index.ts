/**
 * 桌面应用配置（名称、图标和窗口入口）
 */
import type { AppItem } from '@/tsInterface/index'
import { defineAsyncComponent, markRaw } from 'vue'
import settingIcon from '@/assets/icons/app/setting.webp'
import musicIcon from '@/assets/icons/app/music.webp'
import aboutIcon from '@/assets/icons/app/about.webp'
import navigationIcon from '@/assets/icons/app/website.webp'
import galleryIcon from '@/assets/icons/app/photo.webp'
import weatherIcon from '@/assets/icons/app/weather.webp'
import booksIcon from '@/assets/icons/app/books.webp'
import tvIcon from '@/assets/icons/app/TV.webp'
import controlPanelIcon from '@/assets/icons/app/adminUser.webp'
import languageIcon from '@/assets/icons/app/language.svg'
import toolsIcon from '@/assets/icons/app/tools.svg'

const appConfig: AppItem[] = [
  {
    zhName: 'xTools',
    enName: 'xTools',
    icon: toolsIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/XTools/IndexView.vue'))),
  },
  {
    zhName: '控制面板',
    enName: 'ControlPanel',
    icon: controlPanelIcon,
    requiresAuth: true,
    requiresAdmin: true,
    component: markRaw(defineAsyncComponent(() => import('@/views/ControlPanel/IndexView.vue'))),
  },
  {
    zhName: '设置',
    enName: 'Setting',
    icon: settingIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/Setting/IndexView.vue'))),
  },
  {
    zhName: '音乐',
    enName: 'Music',
    icon: musicIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/Music/IndexView.vue'))),
  },
  {
    zhName: '关于',
    enName: 'About',
    icon: aboutIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/About/IndexView.vue'))),
  },
  {
    zhName: '导航',
    enName: 'Navigation',
    icon: navigationIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/Navigation/IndexView.vue'))),
  },
  {
    zhName: '图库',
    enName: 'Gallery',
    icon: galleryIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/Gallery/IndexView.vue'))),
  },
  {
    zhName: '天气',
    enName: 'Weather',
    icon: weatherIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/Weather/IndexView.vue'))),
  },
  {
    zhName: 'Books',
    enName: 'Books',
    icon: booksIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/Books/IndexView.vue'))),
  },
  {
    zhName: 'TV',
    enName: 'TV',
    icon: tvIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/TV/IndexView.vue'))),
  },
  {
    zhName: 'Language',
    enName: 'Language',
    icon: languageIcon,
    component: markRaw(defineAsyncComponent(() => import('@/views/Language/IndexView.vue'))),
  },
]

export default appConfig
