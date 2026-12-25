<script setup lang="ts">
defineProps<{ name: string }>()
const paths: Record<string, string> = {
  flag: 'M5 22V3c5-5 9 5 15 0v11c-6 5-10-5-15 0',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  heart: 'M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8-1C-1 10 7 17 12 21c5-4 13-11 8-16Z',
  book: 'M12 5C9 2 4 3 2 4v15c3-2 7-2 10 0m0-14c3-3 8-2 10-1v15c-3-2-7-2-10 0V5Z',
  layers: 'm12 3 10 5-10 5L2 8l10-5Zm-9 9 9 5 9-5M3 17l9 5 9-5',
  repeat: 'm17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3',
  chart: 'M4 3v17h17M9 15v-4m5 4V7m5 8V4',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  check: 'm5 12 4 4L19 6',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5V10Zm7 4v3',
  sound: 'm11 4-6 5H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  home: 'm3 10 9-7 9 7v11h-6v-7H9v7H3V10Z',
  coffee: 'M4 8h13v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Zm13 1h2a3 3 0 0 1 0 6h-2M7 2v2m4-2v2m4-2v2',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-6-3-2 4-4 2 2-4 4-2Z',
  bag: 'M7 7V6a5 5 0 0 1 10 0v1M4 7h16l1 14H3L4 7Zm4 4h.01M16 11h.01',
  chat: 'M21 11a9 8 0 0 1-9 8H8l-5 3 1-7a8 8 0 0 1-1-4 9 8 0 0 1 18 0ZM8 11h.01M12 11h.01M16 11h.01',
  flame: 'M12 2c2 5-4 6-1 10 1-2 3-2 4-5 1 4 5 5 5 9a8 6 0 0 1-16 0c0-5 5-7 8-14Z',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-5 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-4 0h.01',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 4 7 7',
  close: 'm6 6 12 12M6 18 18 6',
  leaf: 'M20 3C8 1 2 8 5 15c7 5 17-1 15-12ZM4 21 16 8',
  translate: 'M3 5h12M9 2v3M5 8c1 5 5 8 10 10M13 5c-1 6-5 11-11 14m12 2 4-11 4 11m-6-4h4',
  article: 'M5 2h10l4 4v16H5V2Zm9 0v5h5M8 11h8M8 15h8M8 19h5',
  copy: 'M8 8h13v13H8V8ZM16 8V3H3v13h5',
  swap: 'M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4',
}
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name] || paths.book" />
  </svg>
</template>
