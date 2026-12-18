/// <reference types="vite/client" />

declare module 'vue' {
  export interface GlobalComponents {
    AppSkeleton: (typeof import('./src/components/AppSkeleton.vue'))['default']
    AppTransition: (typeof import('./src/components/AppTransition.vue'))['default']
  }
}
export {}
