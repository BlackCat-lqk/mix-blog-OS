<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LanguageIcon from './LanguageIcon.vue'
import { languageTranslationLimit, useLanguageTranslation } from './useLanguageTranslation'
import { useSpeech } from './useSpeech'

const props = defineProps<{ suspended: boolean }>()
const {
  input,
  direction,
  result,
  bytes,
  loading,
  error,
  completed,
  total,
  complete,
  translate,
  swap,
  cancel,
  clear,
} = useLanguageTranslation(() => props.suspended)
const { speak, stop, speechError } = useSpeech(() => props.suspended)
const copyStatus = ref('')
watch([input, direction], () => {
  stop()
  copyStatus.value = ''
})
const sourceName = computed(() => (direction.value === 'zh-en' ? '中文' : 'English'))
const targetName = computed(() => (direction.value === 'zh-en' ? 'English' : '中文'))
async function copyResult() {
  try {
    await navigator.clipboard.writeText(result.value)
    copyStatus.value = '译文已复制。'
  } catch {
    copyStatus.value = '无法自动复制，请选中译文后手动复制。'
  }
}
function changeDirection() {
  stop()
  copyStatus.value = ''
  swap()
}
function clearInput() {
  stop()
  copyStatus.value = ''
  clear()
}
function runTranslation() {
  stop()
  copyStatus.value = ''
  void translate()
}
</script>

<template>
  <section class="translation-workspace" aria-label="中英互译">
    <div class="translation-intro">
      <span class="reading-mini-icon"><LanguageIcon name="translate" /></span>
      <div>
        <h2>让每一种表达，都有回应。</h2>
        <p>中英互译 · 自动分段 · 可复制与朗读</p>
      </div>
    </div>
    <form @submit.prevent="runTranslation">
      <div class="translator-direction">
        <strong>{{ sourceName }}</strong
        ><button
          class="icon-button"
          type="button"
          aria-label="交换翻译方向"
          @click="changeDirection"
        >
          <LanguageIcon name="swap" /></button
        ><strong>{{ targetName }}</strong><span>最多 6000 字节</span>
      </div>
      <div class="translator-columns">
        <div class="translator-input">
          <label for="language-translation-input">{{ sourceName }}原文</label
          ><textarea
            id="language-translation-input"
            v-model="input"
            :lang="direction === 'zh-en' ? 'zh-CN' : 'en'"
            maxlength="6000"
            placeholder="输入一个词、一句话，或一段想读懂的文字……"
            @keydown.ctrl.enter.prevent="runTranslation"
            @keydown.meta.enter.prevent="runTranslation"
          />
          <div class="translator-input-footer">
            <span :class="{ 'over-limit': bytes > languageTranslationLimit }"
              >{{ bytes }} / {{ languageTranslationLimit }} 字节</span
            ><button class="text-button" type="button" :disabled="!input" @click="clearInput">
              清空
            </button>
          </div>
        </div>
        <div class="translator-output" :aria-busy="loading">
          <div class="translation-result-heading">
            <h3>{{ targetName }}译文</h3>
            <span v-if="result" class="pill">{{ complete ? '已完成' : '部分译文' }}</span>
          </div>
          <p v-if="result" class="translated-text" :lang="direction === 'zh-en' ? 'en' : 'zh-CN'">
            {{ result }}
          </p>
          <div v-else class="translation-placeholder">
            <LanguageIcon name="chat" />
            <p>{{ loading ? '正在寻找合适的表达……' : '译文将在这里出现' }}</p>
            <span>输入后点击翻译，或按 Ctrl / ⌘ + Enter</span>
          </div>
          <div v-if="result" class="translation-result-actions">
            <button class="text-button" type="button" @click="copyResult">
              <LanguageIcon name="copy" />复制译文</button
            ><button
              v-if="direction === 'zh-en'"
              class="text-button"
              type="button"
              @click="speak(result)"
            >
              <LanguageIcon name="sound" />朗读英语
            </button>
          </div>
        </div>
      </div>
      <p v-if="error" class="inline-message" role="alert">{{ error }}</p>
      <p v-if="speechError" class="inline-message" role="status">{{ speechError }}</p>
      <p v-if="copyStatus" class="muted-note" role="status">{{ copyStatus }}</p>
      <div class="translator-submit">
        <p role="status">
          {{
            loading
              ? `正在翻译 ${completed} / ${total} 段…`
              : complete
                ? `已完成全部 ${total} 段翻译`
                : '只在你点击翻译后发送文字'
          }}
        </p>
        <button v-if="loading" class="secondary-button" type="button" @click="cancel(true)">
          停止翻译</button
        ><button
          v-else
          class="primary-button"
          type="submit"
          :disabled="!input.trim() || bytes > languageTranslationLimit"
        >
          {{ error ? '重试翻译' : '开始翻译' }}<LanguageIcon name="arrow" />
        </button>
      </div>
    </form>
    <div class="translation-service-note">
      <LanguageIcon name="leaf" />
      <p>
        在线翻译由
        <a href="https://mymemory.translated.net/" target="_blank" rel="noopener noreferrer"
          >MyMemory</a
        >
        提供，需联网并受服务额度限制。点击翻译后会发送输入的文字；原文和译文不保存到本地学习记录。机器译文仅供学习参考。
      </p>
    </div>
  </section>
</template>
