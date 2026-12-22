import { defineStore } from 'pinia'
import type { UserData } from '@/tsInterface/index'

export const useUserInfoStore = defineStore('userInfo', {
  state: () => ({
    data: {
      token: '',
      user: {
        isLogin: false,
        avatar: '',
        email: '',
        role: '',
        status: '',
        userName: '',
        createdAt: '',
        updatedAt: '',
        sex: '',
        birthday: null,
        desc: '',
        _id: '',
      },
    } as UserData,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.data.token && state.data.user.isLogin),
  },
  actions: {
    setUserInfo(val: UserData) {
      this.data = val
    },
    setAuthStatus(status: boolean) {
      this.data.user.isLogin = status
    },
    removeUserInfo() {
      this.$reset()
      // Storage may be unavailable in private mode; the in-memory session must still end.
      try {
        localStorage.removeItem('userInfo')
      } catch {
        // Pinia has already reset the active session.
      }
    },
  },
  persist: true,
})
