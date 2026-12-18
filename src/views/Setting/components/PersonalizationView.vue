<!-- * @description: 个性化设置 — 壁纸上传与预览 -->
<template>
  <div class="index-personalozation__view">
    <header class="personalization-heading"><p>让桌面，更像你。</p><h1>个性化</h1><span>选择喜欢的壁纸与外观，打造自己的日常空间。</span></header>
    <div class="index-personalozation--preview">
      <img v-if="store.current" :src="store.current" alt="当前桌面壁纸预览" decoding="async" />
      <div class="mask" aria-hidden="true">
        <div class="line-box">
          <div class="line" v-for="line in 4" :key="line"></div>
        </div>
        <div class="box-btn">
          <div class="btn"></div>
        </div>
      </div>
    </div>
    <!-- 默认壁纸 -->
    <div class="index-personalozation--default">
      <h2 class="title">系统壁纸</h2>
      <div class="list">
        <button
          v-for="(wallpaper, index) in wallpapers"
          :key="wallpaper.full"
          class="item"
          type="button"
          :class="{ active: store.current === wallpaper.full }"
          :aria-label="`使用系统壁纸 ${index + 1}`"
          :aria-pressed="store.current === wallpaper.full"
          @click="store.selectWallpaper(wallpaper.full)"
        >
          <img
            :src="wallpaper.thumbnail"
            alt=""
            width="160"
            height="90"
            loading="lazy"
            decoding="async"
          />
        </button>
      </div>
    </div>
    <div class="index-personalozation--history">
      <span>最近使用的图像</span>
      <div class="index-personalozation--history--list">
        <button
          v-for="(img, idx) in store.history"
          :key="idx"
          class="index-personalozation--history--item"
          type="button"
          :aria-label="`使用最近的壁纸 ${idx + 1}`"
          :aria-pressed="store.current === img"
          :class="{ active: store.current === img }"
          @click="store.selectWallpaper(img)"
        >
          <img :src="img" alt="" width="160" height="90" loading="lazy" decoding="async" />
        </button>
        <span v-if="!store.history.length" class="index-personalozation--history--empty"
          >暂无历史记录</span
        >
      </div>
    </div>
    <!-- 上传图片 -->
    <div class="index-personalozation--upload">
      <span>选择一张照片</span>
      <button class="preview-btn" type="button" @click="triggerUpload">浏览照片</button>
      <input ref="fileInput" type="file" accept="image/*" @change="onFileChange" hidden />
    </div>
    <!-- 必应在线壁纸 -->
    <div class="index-personalozation--bing">
      <div class="bing-description">
        <label for="bing-wallpaper">启用必应在线壁纸</label>
        <span v-if="store.bingLoading" role="status">正在加载今日壁纸…</span>
        <span v-else-if="store.bingError" role="alert">{{ store.bingError }}</span>
      </div>
      <div class="bing-controls">
        <button v-if="store.bingError" type="button" @click="store.loadBingWallpaper()">
          重试
        </button>
        <input
          id="bing-wallpaper"
          type="checkbox"
          role="switch"
          :checked="store.bingEnabled"
          :disabled="!store.initialized"
          @change="onBingChange"
        />
      </div>
    </div>
    <!-- 选择主题 -->
    <div class="index-personalozation--theme">
      <div class="theme-description"><span id="theme-mode-label">外观模式</span><small aria-live="polite">{{ themeStore.themeMode === 'system' ? `跟随系统，当前为${themeStore.theme === 'dark' ? '黑夜' : '明亮'}模式` : '已使用所选外观' }}</small></div>
      <fieldset class="theme-options" aria-labelledby="theme-mode-label">
        <label v-for="option in themeOptions" :key="option.value" class="theme-option" :class="{ 'theme-option--active': themeStore.themeMode === option.value }">
          <input type="radio" name="theme-mode" :value="option.value" :checked="themeStore.themeMode === option.value" @change="themeStore.switchTheme(option.value)" />
          <span aria-hidden="true">{{ option.symbol }}</span>{{ option.label }}
        </label>
      </fieldset>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { ref, onUnmounted } from "vue";
import { publicStore } from "@/stores/public"
import type { ThemeMode } from '@/tsInterface/index'
import { useWallpaperStore } from "@/stores/wallpaper";
import defaultWallpaper1 from "@/assets/setting/images/wallpaper/default-wallpaper1.jpg";
import defaultWallpaper2 from "@/assets/setting/images/wallpaper/default-wallpaper2.png";
import defaultWallpaper3 from "@/assets/setting/images/wallpaper/default-wallpaper3.png";
import defaultWallpaper5 from "@/assets/setting/images/wallpaper/default-wallpaper5.jpg";
import defaultWallpaper6 from "@/assets/setting/images/wallpaper/default-wallpaper6.jpg";
import defaultWallpaper7 from "@/assets/setting/images/wallpaper/default-wallpaper7.jpg";
import thumbnail1 from "@/assets/setting/images/wallpaper/thumbnails/default-wallpaper1.jpg";
import thumbnail2 from "@/assets/setting/images/wallpaper/thumbnails/default-wallpaper2.jpg";
import thumbnail3 from "@/assets/setting/images/wallpaper/thumbnails/default-wallpaper3.jpg";
import thumbnail5 from "@/assets/setting/images/wallpaper/thumbnails/default-wallpaper5.jpg";
import thumbnail6 from "@/assets/setting/images/wallpaper/thumbnails/default-wallpaper6.jpg";
import thumbnail7 from "@/assets/setting/images/wallpaper/thumbnails/default-wallpaper7.jpg";

// 列表只解码缩略图，选中后才加载原图作为桌面壁纸。
const wallpapers = [
  { full: defaultWallpaper1, thumbnail: thumbnail1 },
  { full: defaultWallpaper2, thumbnail: thumbnail2 },
  { full: defaultWallpaper3, thumbnail: thumbnail3 },
  { full: defaultWallpaper5, thumbnail: thumbnail5 },
  { full: defaultWallpaper6, thumbnail: thumbnail6 },
  { full: defaultWallpaper7, thumbnail: thumbnail7 },
];

const store = useWallpaperStore();
const themeStore = publicStore()
const themeOptions: { value: ThemeMode; label: string; symbol: string }[] = [
  { value: 'system', label: '跟随系统', symbol: '◐' },
  { value: 'light', label: '明亮', symbol: '☀' },
  { value: 'dark', label: '黑夜', symbol: '☾' },
]
const fileInput = ref<HTMLInputElement>();

const isMounted = ref(true);
let activeReader: FileReader | null = null;

onUnmounted(() => {
  isMounted.value = false;
  activeReader?.abort();
});

const triggerUpload = () => {
  fileInput.value?.click();
};

const onBingChange = (e: Event) => {
  activeReader?.abort();
  store.setBingEnabled((e.target as HTMLInputElement).checked);
};

const onFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  // Abort any previous in-progress read
  activeReader?.abort();

  const reader = new FileReader();
  activeReader = reader;

  reader.onload = () => {
    if (!isMounted.value) return;
    store.setWallpaper(reader.result as string);
  };
  reader.onerror = () => {
    activeReader = null;
  };
  reader.readAsDataURL(file);
  input.value = "";
};

</script>
<style scoped lang="scss">
.index-personalozation__view { display: flex; flex-direction: column; gap: 20px; max-width: 880px; margin: 0 auto; color: var(--app-text); }
.personalization-heading p { font-size: 12px; color: var(--app-accent); font-weight: 600; }
.personalization-heading h1 { margin: 4px 0 8px; font-size: 28px; font-weight: 650; }
.personalization-heading > span { font-size: 13px; color: var(--app-text-secondary); }
.index-personalozation--preview { position: relative; width: min(100%, 420px); aspect-ratio: 16 / 9; overflow: hidden; border: 5px solid var(--app-border); border-radius: 14px; background: var(--app-surface-soft); }
.index-personalozation--preview > img { width: 100%; height: 100%; object-fit: cover; }
.mask { position: absolute; top: 12%; right: 8%; display: flex; flex-direction: column; justify-content: space-between; width: 40%; height: 72%; padding: 16px; border: 1px solid var(--app-border); border-radius: 8px; background: var(--app-surface); box-shadow: var(--app-shadow); }
.line-box { display: grid; gap: 10px; }
.line { height: 3px; border-radius: 4px; background: var(--app-border); }
.line:last-child { width: 60%; }
.box-btn { display: flex; justify-content: flex-end; }
.mask .btn { width: 40%; height: 14px; border-radius: 4px; background: var(--app-accent); }
.index-personalozation--default, .index-personalozation--history, .index-personalozation--upload, .index-personalozation--bing, .index-personalozation--theme { padding: 20px; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); background: var(--app-surface); font-size: 14px; }
.title { font-size: 14px; font-weight: 600; }
.list, .index-personalozation--history--list { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; margin-top: 14px; }
.item, .index-personalozation--history--item { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; padding: 3px; border: 2px solid transparent; border-radius: 10px; background: var(--app-surface-soft); cursor: pointer; }
.item img, .index-personalozation--history--item img { width: 100%; height: 100%; border-radius: 5px; object-fit: cover; }
.item.active, .index-personalozation--history--item.active { border-color: var(--app-accent); }
.item.active::after, .index-personalozation--history--item.active::after { content: '\2713'; position: absolute; right: 7px; bottom: 7px; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; color: var(--app-on-accent); background: var(--app-accent); font-size: 12px; }
.index-personalozation--history--empty { grid-column: 1 / -1; color: var(--app-text-secondary); font-size: 13px; }
.index-personalozation--upload, .index-personalozation--bing, .index-personalozation--theme { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.preview-btn, .bing-controls button { min-height: 36px; padding: 8px 14px; border: 1px solid var(--app-border); border-radius: 8px; color: var(--app-text); background: var(--app-input-bg); font-size: 13px; }
.preview-btn:hover, .bing-controls button:hover { background: var(--app-hover); }
.bing-description, .theme-description { display: flex; flex-direction: column; align-items: flex-start; gap: 5px; }
.bing-description span, .theme-description small { font-size: 12px; color: var(--app-text-secondary); }
.bing-controls { display: flex; align-items: center; gap: 12px; }
.bing-controls input { appearance: none; width: 44px; height: 26px; border: 1px solid var(--app-text-secondary); border-radius: 16px; background: var(--app-input-bg); cursor: pointer; }
.bing-controls input::before { content: ''; display: block; width: 18px; height: 18px; margin: 3px; border-radius: 50%; background: var(--app-text-secondary); transition: transform var(--app-motion-fast); }
.bing-controls input:checked { background: var(--app-accent); border-color: var(--app-accent); }
.bing-controls input:checked::before { transform: translateX(18px); background: var(--app-on-accent); }
.bing-controls input:disabled { opacity: .5; cursor: wait; }
.theme-options { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; border: 0; }
.theme-option { display: flex; align-items: center; gap: 6px; min-height: 40px; padding: 8px 10px; border: 1px solid var(--app-border); border-radius: 8px; font-size: 13px; cursor: pointer; }
.theme-option input { accent-color: var(--app-accent); }
.theme-option--active { color: var(--app-accent); border-color: var(--app-accent); background: var(--app-selected); }
.theme-option:focus-within { outline: 2px solid var(--app-accent); outline-offset: 2px; }
@container os-window (max-width: 560px) {
  .index-personalozation__view { gap: 16px; }
  .index-personalozation--default, .index-personalozation--history, .index-personalozation--upload, .index-personalozation--bing, .index-personalozation--theme { padding: 16px; }
}
</style>
