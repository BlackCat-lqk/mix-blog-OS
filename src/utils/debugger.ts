import DisableDevtool from 'disable-devtool'
import '@/assets/style/debugger.scss'

const maintenanceKey = 'mix-os:allow-devtools'

/** Only called by the production entry. This is a browsing deterrent, not authorization. */
export function initializeDevtoolsProtection(): () => void {
  let stopped = false
  let notice: HTMLDialogElement | undefined
  let previousFocus: HTMLElement | null = null

  function closeNotice() {
    if (!notice?.open) return
    notice.close()
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
    previousFocus = null
  }

  function maintenanceMode() {
    try {
      return sessionStorage.getItem(maintenanceKey) === '1'
    } catch {
      // Disabled storage must not prevent the production guard from starting.
      return false
    }
  }

  function ignored() {
    const maintenance = maintenanceMode()
    if (stopped || maintenance) closeNotice()
    return stopped || maintenance || document.hidden
  }

  // Background tabs must still initialize so protection resumes when made visible.
  if (maintenanceMode()) return () => {}

  function showNotice() {
    if (ignored() || notice?.open) return
    if (!notice) {
      notice = document.createElement('dialog')
      notice.className = 'devtools-notice'
      notice.setAttribute('aria-label', '开发者工具提示')
      const heading = document.createElement('h2')
      heading.textContent = '请先关闭开发者工具'
      const description = document.createElement('p')
      description.textContent = '关闭后即可继续使用，当前页面内容会保留。'
      const reload = document.createElement('button')
      reload.type = 'button'
      reload.textContent = '已关闭，刷新页面'
      reload.addEventListener('click', () => window.location.reload())
      notice.addEventListener('cancel', (event) => event.preventDefault())
      notice.append(heading, description, reload)
      document.body.append(notice)
    }
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    notice.showModal()
  }

  const { DefineId, DateToString, FuncToString, DebugLib } = DisableDevtool.DetectorType
  const result = DisableDevtool({
    // Exclude Size, Debugger and Performance to avoid resize false positives,
    // execution pauses and timing-based detections on slower devices.
    detectors: [DefineId, DateToString, FuncToString, DebugLib],
    interval: 1000,
    disableMenu: true,
    clearLog: false,
    disableSelect: false,
    disableInputSelect: false,
    disableCopy: false,
    disableCut: false,
    disablePaste: false,
    disableIframeParents: false,
    ignore: ignored,
    ondevtoolopen: showNotice,
    ondevtoolclose: closeNotice,
  })

  return () => {
    stopped = true
    // The SDK has no destroy API. Suspend its page-lifetime detector and make
    // its installed shortcuts inert through ignore(), rather than initializing twice.
    if (result.success) DisableDevtool.isSuspend = true
    closeNotice()
    notice?.remove()
  }
}
