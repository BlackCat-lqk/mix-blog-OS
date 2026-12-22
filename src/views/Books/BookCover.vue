<script setup lang="ts">
import type { Book } from '@/tsInterface/index'
import { ref } from 'vue'
import { useBookImages } from './useBookImages'
const props = defineProps<{ book: Book }>()
const { urls } = useBookImages(() => props.book, true)
const failed = ref('')
</script>

<template>
  <div
    class="book-cover"
    :class="[`book-cover--${book.palette}`, `book-cover--${book.motif}`]"
    aria-hidden="true"
  >
    <img
      v-if="book.coverImage && urls[book.coverImage] && failed !== urls[book.coverImage]"
      class="cover-image"
      :src="urls[book.coverImage]"
      alt=""
      loading="lazy"
      decoding="async"
      @error="failed = urls[book.coverImage]!"
    />
    <div class="cover-border"></div>
    <span class="cover-series">{{
      book.source === 'sample' ? 'THE CLASSIC COLLECTION' : 'MY PRIVATE LIBRARY'
    }}</span>
    <span class="cover-title" :class="{ 'cover-title--long': book.title.length > 6 }">{{
      book.title
    }}</span>
    <span class="cover-author">{{ book.author }}</span>
    <div class="cover-art"><i></i><i></i><i></i><i></i></div>
    <span class="cover-edition">{{
      book.source === 'sample' ? '经典 · 试读' : 'BOOKS · 藏书'
    }}</span>
  </div>
</template>

<style scoped lang="scss">
.book-cover {
  --cover-bg: #dbe2d0;
  --cover-ink: #334b3c;
  --cover-art: #758b65;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border-radius: 2px 5px 5px 2px;
  color: var(--cover-ink);
  background: var(--cover-bg);
  box-shadow:
    1px 3px 4px #3e302421,
    5px 9px 14px #3e30241a;
  isolation: isolate;
  container: cover / inline-size;
}
.book-cover::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    #00000014,
    #ffffff30 2%,
    #00000012 4%,
    transparent 7%,
    transparent 96%,
    #00000010
  );
  border: 1px solid #00000009;
  border-radius: inherit;
}
.book-cover--blue {
  --cover-bg: #253d4a;
  --cover-ink: #e6dfc8;
  --cover-art: #648997;
}
.book-cover--ochre {
  --cover-bg: #ead4a8;
  --cover-ink: #684c34;
  --cover-art: #bd925b;
}
.book-cover--rose {
  --cover-bg: #e8d6ca;
  --cover-ink: #674f4d;
  --cover-art: #b78f86;
}
.book-cover--terracotta {
  --cover-bg: #a6533e;
  --cover-ink: #f4e3c5;
  --cover-art: #d8946c;
}
.book-cover--plum {
  --cover-bg: #605366;
  --cover-ink: #f3e6c9;
  --cover-art: #a897aa;
}
.cover-border {
  position: absolute;
  inset: 6%;
  border: 1px solid currentColor;
  opacity: 0.22;
}
.cover-image {
  position: absolute;
  inset: 0;
  z-index: 3;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: var(--cover-bg);
}
.cover-series {
  position: relative;
  margin-top: 15%;
  max-width: 75%;
  font:
    500 4.7cqw/1.4 Georgia,
    serif;
  letter-spacing: 0.18em;
  text-align: center;
  opacity: 0.75;
}
.cover-title {
  position: relative;
  z-index: 2;
  margin-top: 12%;
  padding-inline: 10%;
  font-family: 'Songti SC', 'Noto Serif SC', SimSun, serif;
  font-size: 17cqw;
  line-height: 1.4;
  letter-spacing: 0.06em;
  text-align: center;
  overflow-wrap: anywhere;
}
.cover-title--long {
  font-size: 13cqw;
  letter-spacing: 0.08em;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.cover-author {
  position: relative;
  z-index: 2;
  margin-top: 5%;
  padding-inline: 10%;
  font-size: 6cqw;
  letter-spacing: 0.1em;
  text-align: center;
}
.cover-edition {
  position: absolute;
  z-index: 2;
  bottom: 9%;
  font-size: 5cqw;
  letter-spacing: 0.3em;
}
.cover-art {
  position: absolute;
  inset: 55% 0 0;
  overflow: hidden;
  opacity: 0.8;
}
.cover-art i {
  position: absolute;
  display: block;
  background: var(--cover-art);
}
.book-cover--leaf .cover-art i {
  width: 34%;
  height: 65%;
  border-radius: 0 100% 0 100%;
  transform: rotate(-25deg);
  left: 23%;
  top: 16%;
}
.book-cover--leaf .cover-art i:nth-child(2) {
  left: 50%;
  top: 34%;
  transform: rotate(95deg);
  opacity: 0.6;
}
.book-cover--leaf .cover-art i:nth-child(3) {
  left: 5%;
  top: 55%;
  transform: rotate(-60deg);
  opacity: 0.5;
}
.book-cover--leaf .cover-art i:nth-child(4) {
  width: 1px;
  height: 100%;
  left: 51%;
  top: 0;
  transform: rotate(20deg);
}
.book-cover--lake .cover-art i {
  width: 120%;
  height: 50%;
  border: 1px solid currentColor;
  background: transparent;
  border-radius: 50%;
  left: -10%;
  top: 45%;
  opacity: 0.5;
}
.book-cover--lake .cover-art i:nth-child(2) {
  top: 57%;
}
.book-cover--lake .cover-art i:nth-child(3) {
  top: 69%;
}
.book-cover--lake .cover-art i:nth-child(4) {
  width: 25%;
  height: 32%;
  top: 0;
  left: 38%;
  border: 0;
  background: #d6c09a;
  border-radius: 50%;
  opacity: 1;
}
.book-cover--hills .cover-art i {
  width: 90%;
  height: 110%;
  transform: rotate(35deg);
  top: 30%;
  left: -30%;
  border-radius: 30% 30% 0 0;
}
.book-cover--hills .cover-art i:nth-child(2) {
  left: 30%;
  top: 45%;
  opacity: 0.6;
}
.book-cover--hills .cover-art i:nth-child(n + 3) {
  display: none;
}
.book-cover--moon .cover-art i {
  border: 1px solid currentColor;
  background: transparent;
  border-radius: 50%;
  width: 70%;
  height: 100%;
  top: 8%;
  left: 15%;
  opacity: 0.4;
}
.book-cover--moon .cover-art i:nth-child(2) {
  width: 25%;
  height: 36%;
  left: 38%;
  top: 25%;
  background: var(--cover-ink);
  opacity: 0.65;
  border: 0;
}
.book-cover--moon .cover-art i:nth-child(n + 3) {
  display: none;
}
</style>
