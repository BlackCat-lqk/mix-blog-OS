import { createApp } from 'vue'
import pinia from '@/stores/index.ts'
import { initializeTheme } from '@/composables/useTheme'
import {
  animateTheme,
  revealDirective,
  dialogMotionDirective,
  stopThemeMotion,
} from '@/utils/motion'
import AppSkeleton from '@/components/AppSkeleton.vue'
import AppTransition from '@/components/AppTransition.vue'
import App from './App.vue'
import router from './router'
import '@/assets/style/index.scss'

const app = createApp(App)
app.use(pinia)
app.use(router)
app.component('AppSkeleton', AppSkeleton)
app.component('AppTransition', AppTransition)
app.directive('reveal', revealDirective)
app.directive('dialog-motion', dialogMotionDirective)
app.onUnmount(stopThemeMotion)
app.onUnmount(initializeTheme(animateTheme))
app.mount('#app')

// The development server skips this branch. The SDK is loaded separately from
// the desktop entry, and maintenance builds can omit it entirely.
if (import.meta.env.PROD && import.meta.env.VITE_DISABLE_DEVTOOL !== 'false') {
  let disposed = false
  let stopProtection: (() => void) | undefined
  app.onUnmount(() => {
    disposed = true
    stopProtection?.()
  })
  void import('@/utils/debugger')
    .then(({ initializeDevtoolsProtection }) => {
      if (!disposed) stopProtection = initializeDevtoolsProtection()
    })
    .catch(() => {
      // An optional guard must not take down the application if its chunk fails to load.
      console.warn('反调试模块加载失败，请刷新页面重试。')
    })
}
