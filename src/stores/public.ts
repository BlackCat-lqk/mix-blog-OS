import { defineStore } from 'pinia'
import type { ResolvedTheme, ThemeMode } from '@/tsInterface/index'

function normalizeMode(value: unknown): ThemeMode {
  return value === 'light' || value === 'dark' ? value : 'system'
}

export const publicStore = defineStore('public', {
  state: () => ({
    themeMode: 'system' as ThemeMode,
    systemDark: false,
  }),
  getters: {
    theme: (state): ResolvedTheme =>
      state.themeMode === 'system' ? (state.systemDark ? 'dark' : 'light') : state.themeMode,
  },
  actions: {
    switchTheme(value: ThemeMode) {
      this.themeMode = normalizeMode(value)
    },
  },
  persist: {
    pick: ['themeMode'],
    afterHydrate: ({ store }) => {
      // Preserve an explicit light/dark choice saved before system mode was added.
      try {
        const saved = JSON.parse(localStorage.getItem('public') ?? 'null')
        store.themeMode = normalizeMode(saved?.themeMode ?? saved?.theme)
      } catch {
        store.themeMode = 'system'
      }
    },
  },
})
