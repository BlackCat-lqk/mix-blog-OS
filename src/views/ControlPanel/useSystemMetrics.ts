import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useUserInfoStore } from '@/stores/userInfo'
import { getSystemMetricsApi } from '@/server/systemMetrics'
import type { SystemMetrics } from '@/tsInterface/systemMetrics'

export function useSystemMetrics(active: () => boolean) {
  const user = useUserInfoStore()
  const data = ref<SystemMetrics>()
  const history = ref<SystemMetrics[]>([])
  const loading = ref(false)
  const error = ref('')
  const autoRefresh = ref(true)
  const pageVisible = ref(!document.hidden)
  const authorized = computed(() => user.isAuthenticated && user.data.user.role === 'admin')
  const enabled = computed(() => active() && pageVisible.value && authorized.value)
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | undefined
  let revision = 0
  let disposed = false
  function cancel() {
    revision++
    clearTimeout(timer)
    timer = undefined
    controller?.abort()
    controller = undefined
    loading.value = false
  }
  async function refresh() {
    if (disposed || !enabled.value || loading.value) return
    clearTimeout(timer)
    const id = ++revision
    controller = new AbortController()
    loading.value = true
    error.value = ''
    try {
      const result = await getSystemMetricsApi(controller.signal)
      if (disposed || id !== revision || !enabled.value) return
      data.value = result
      if (history.value.at(-1)?.sampledAt !== result.sampledAt)
        history.value = [...history.value, result].slice(-60)
    } catch (cause) {
      if (!disposed && id === revision && enabled.value)
        error.value = cause instanceof Error ? cause.message : '系统指标加载失败，请重试'
    } finally {
      if (id === revision && !disposed) {
        loading.value = false
        controller = undefined
        if (enabled.value && autoRefresh.value)
          timer = setTimeout(
            () => {
              void refresh()
            },
            Math.max(5000, Math.min(data.value?.refreshIntervalMs ?? 5000, 60000)),
          )
      }
    }
  }
  watch(
    [enabled, () => user.data.token],
    () => {
      cancel()
      if (!authorized.value) {
        data.value = undefined
        history.value = []
        error.value = ''
      }
      if (enabled.value) void refresh()
    },
    { immediate: true, flush: 'sync' },
  )
  watch(
    () => user.data.token,
    () => {
      data.value = undefined
      history.value = []
    },
    { flush: 'sync' },
  )
  watch(autoRefresh, (value) => {
    clearTimeout(timer)
    if (value && enabled.value) void refresh()
  })
  const visibility = () => {
    pageVisible.value = !document.hidden
  }
  onMounted(() => document.addEventListener('visibilitychange', visibility))
  onBeforeUnmount(() => {
    disposed = true
    cancel()
    document.removeEventListener('visibilitychange', visibility)
  })
  return { data, history, loading, error, autoRefresh, enabled, refresh }
}
export function formatBytes(value: number | undefined): string {
  if (value === undefined) return '—'
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  const index =
    value > 0
      ? Math.max(0, Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1))
      : 0
  return `${(value / 1024 ** index).toFixed(index > 0 ? 1 : 0)} ${units[index]}`
}
export function formatUptime(value: number | undefined): string {
  if (value === undefined) return '—'
  const days = Math.floor(value / 86400),
    hours = Math.floor((value % 86400) / 3600),
    minutes = Math.floor((value % 3600) / 60)
  return `${days ? days + ' 天 ' : ''}${hours} 小时 ${minutes} 分钟`
}
