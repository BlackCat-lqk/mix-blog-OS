import { watch } from 'vue'
import { publicStore } from '@/stores/public'
import type { ResolvedTheme } from '@/tsInterface/index'

/** Bind the stored preference to the OS appearance and the resolved document theme. */
export function initializeTheme(
  apply: (theme: ResolvedTheme) => void = (theme) => {
    document.documentElement.setAttribute('data-theme', theme)
  },
) {
  const store = publicStore()
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  store.systemDark = media.matches
  const onChange = (event: MediaQueryListEvent) => {
    store.systemDark = event.matches
  }
  media.addEventListener('change', onChange)
  const stop = watch(
    () => store.theme,
    (theme) => {
      apply(theme)
    },
    { immediate: true, flush: 'sync' },
  )
  return () => {
    stop()
    media.removeEventListener('change', onChange)
  }
}
