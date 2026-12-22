import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Ref } from 'vue'

/** Keep the active lyric centered inside its own scrollport, never the app window. */
export function useLyricScroll(
  body: Ref<HTMLElement | undefined>,
  active: Readonly<Ref<number>>,
  visible: () => boolean,
  revision: () => unknown,
  trackId: () => string | undefined,
) {
  const following = ref(true)
  let observer: ResizeObserver | undefined
  let disposed = false

  function center(smooth = true) {
    const viewport = body.value
    if (disposed || !visible() || !following.value || !viewport?.clientHeight) return
    const line = viewport.querySelector<HTMLElement>('[aria-current="true"]')
    if (!line) {
      viewport.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    const frame = viewport.getBoundingClientRect()
    // Window restore animations may scale ancestors: convert viewport coordinates back to CSS pixels.
    const scale = viewport.offsetHeight ? frame.height / viewport.offsetHeight : 1
    if (!scale) return
    const target = Math.max(
      0,
      Math.min(
        viewport.scrollHeight - viewport.clientHeight,
        viewport.scrollTop +
          (line.getBoundingClientRect().top - frame.top) / scale -
          viewport.clientTop -
          (viewport.clientHeight - line.offsetHeight) / 2,
      ),
    )
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    viewport.scrollTo({ top: target, behavior: smooth && !reduced ? 'smooth' : 'instant' })
  }
  async function resume() {
    following.value = true
    await nextTick()
    center(false)
  }
  const browse = () => {
    following.value = false
  }
  function onKeydown(event: KeyboardEvent) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Tab'].includes(event.key))
      browse()
  }
  watch(trackId, () => {
    following.value = true
  })
  watch([active, visible, revision, body], () => center(), { flush: 'post' })
  onMounted(() => {
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => center(false))
      if (body.value) observer.observe(body.value)
      const content = body.value?.querySelector('[data-lyrics-content]')
      if (content) observer.observe(content)
    }
    center(false)
  })
  onBeforeUnmount(() => {
    disposed = true
    observer?.disconnect()
  })
  return { following, resume, browse, onKeydown }
}
