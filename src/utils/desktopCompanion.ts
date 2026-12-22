const resources = new Map<string, Promise<void>>()
let companion: Promise<void> | undefined

function loadResource(url: string, stylesheet = false): Promise<void> {
  const cached = resources.get(url)
  if (cached) return cached
  const pending = new Promise<void>((resolve, reject) => {
    const element = stylesheet ? document.createElement('link') : document.createElement('script')
    if (element instanceof HTMLLinkElement) {
      element.rel = 'stylesheet'
      element.href = url
    } else {
      element.src = url
      element.async = true
      element.fetchPriority = 'low'
    }
    element.onload = () => resolve()
    element.onerror = () => {
      element.remove()
      reject(new Error(`Unable to load desktop companion resource: ${url}`))
    }
    document.head.append(element)
  }).catch((cause) => {
    resources.delete(url)
    throw cause
  })
  resources.set(url, pending)
  return pending
}

async function loadCompanion() {
  await loadResource('/live2d/pio.css', true)
  // These legacy SDKs share browser globals and must execute in this order.
  for (const name of [
    'TweenLite.js',
    'live2dcubismcore.min.js',
    'pixi.min.js',
    'cubism4.min.js',
    'pio.js',
    'pio_sdk4.js',
    'load.js',
  ]) {
    await loadResource(`/live2d/${name}`)
  }
}

/** Load decorative WebGL only after the desktop is painted and the browser is idle. */
export function initializeDesktopCompanion(): () => void {
  const media = window.matchMedia('(min-width: 641px)')
  let stopped = false
  let idle: number | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  function start() {
    idle = undefined
    timer = undefined
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (stopped || !media.matches || document.hidden || connection?.saveData) return
    companion ??= loadCompanion().catch((cause) => {
      companion = undefined
      throw cause
    })
    // A decorative feature must not prevent the desktop from being usable offline.
    void companion.catch(() => {})
  }
  function schedule() {
    if (stopped || companion || idle !== undefined || timer !== undefined) return
    if (document.readyState !== 'complete' || !media.matches || document.hidden) return
    if ('requestIdleCallback' in window) idle = window.requestIdleCallback(start, { timeout: 2000 })
    else timer = setTimeout(start, 0)
  }
  window.addEventListener('load', schedule, { once: true })
  document.addEventListener('visibilitychange', schedule)
  media.addEventListener('change', schedule)
  schedule()
  return () => {
    stopped = true
    if (idle !== undefined) window.cancelIdleCallback(idle)
    if (timer !== undefined) clearTimeout(timer)
    window.removeEventListener('load', schedule)
    document.removeEventListener('visibilitychange', schedule)
    media.removeEventListener('change', schedule)
  }
}
