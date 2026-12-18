import { createApp } from "vue";
import pinia from "@/stores/index.ts";
import { initializeTheme } from '@/composables/useTheme'
import { animateTheme, revealDirective, dialogMotionDirective, stopThemeMotion } from '@/utils/motion'
import AppSkeleton from '@/components/AppSkeleton.vue'
import AppTransition from '@/components/AppTransition.vue'
import App from "./App.vue";
import router from "./router";
import "@/assets/style/index.scss";
import { switchDebugger } from "@/utils/debugger.ts"

const app = createApp(App);
app.use(pinia);
app.use(router);
app.component('AppSkeleton', AppSkeleton)
app.component('AppTransition', AppTransition)
app.directive('reveal', revealDirective)
app.directive('dialog-motion', dialogMotionDirective)
app.onUnmount(stopThemeMotion)
app.onUnmount(initializeTheme(animateTheme));
app.mount("#app");

// 是否允许debugger
switchDebugger(true)
