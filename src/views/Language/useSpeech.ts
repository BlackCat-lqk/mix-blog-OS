import { onBeforeUnmount, ref, watch } from 'vue'

export function useSpeech(suspended: () => boolean) {
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  const speaking = ref(false)
  const speechError = ref('')
  let active: SpeechSynthesisUtterance | undefined
  function stop() {
    if (active && supported) window.speechSynthesis.cancel()
    active = undefined
    speaking.value = false
  }
  function speak(text: string, slow = false) {
    stop()
    speechError.value = ''
    if (!supported) {
      speechError.value = '当前浏览器不支持朗读，可继续文字练习。'
      return
    }
    if (suspended()) return
    const voices = window.speechSynthesis.getVoices()
    const voice =
      voices.find((item) => item.lang === 'en-US') ??
      voices.find((item) => item.lang.startsWith('en'))
    if (voices.length && !voice) {
      speechError.value = '系统未安装英语语音，请安装英语语音包，或切换为文字练习。'
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    active = utterance
    utterance.lang = 'en-US'
    if (voice) utterance.voice = voice
    utterance.rate = slow ? 0.65 : 0.88
    utterance.onend = () => {
      if (active === utterance) {
        speaking.value = false
        active = undefined
      }
    }
    utterance.onerror = (event) => {
      if (active !== utterance) return
      speaking.value = false
      active = undefined
      if (event.error !== 'interrupted' && event.error !== 'canceled')
        speechError.value = '暂时无法朗读，请检查系统语音，或切换为文字练习。'
    }
    speaking.value = true
    window.speechSynthesis.speak(utterance)
  }
  watch(suspended, (value) => {
    if (value) stop()
  })
  onBeforeUnmount(stop)
  return { supported, speaking, speechError, speak, stop }
}
