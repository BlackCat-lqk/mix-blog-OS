import request from '@/utils/request'
import { useUserInfoStore } from '@/stores/userInfo'
import type { ApiResult } from '@/tsInterface/index'
import type { SystemCapacity, SystemMetrics } from '@/tsInterface/systemMetrics'

const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value))
const nonnegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const percent = (value: unknown): value is number => nonnegative(value) && value <= 100
const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')
function capacity(value: unknown): value is SystemCapacity {
  return (
    record(value) &&
    nonnegative(value.totalBytes) &&
    value.totalBytes > 0 &&
    nonnegative(value.usedBytes) &&
    value.usedBytes <= value.totalBytes &&
    nonnegative(value.availableBytes) &&
    value.availableBytes <= value.totalBytes &&
    percent(value.usagePercent)
  )
}
export function validSystemMetrics(value: unknown): value is SystemMetrics {
  if (
    !record(value) ||
    typeof value.sampledAt !== 'string' ||
    !Number.isFinite(Date.parse(value.sampledAt)) ||
    value.scope !== 'host-visible' ||
    !nonnegative(value.refreshIntervalMs) ||
    value.refreshIntervalMs < 1000
  )
    return false
  const { system, cpu, memory, disks, process: runtime } = value
  return (
    record(system) &&
    ['platform', 'distribution', 'release', 'arch', 'nodeVersion'].every(
      (key) => typeof system[key] === 'string',
    ) &&
    nonnegative(system.uptimeSeconds) &&
    record(cpu) &&
    (cpu.usagePercent === null || percent(cpu.usagePercent)) &&
    Number.isSafeInteger(cpu.cores) &&
    Number(cpu.cores) >= 0 &&
    typeof cpu.model === 'string' &&
    nonnegative(cpu.sampleDurationMs) &&
    (memory === null ||
      (capacity(memory) &&
        record(memory) &&
        ['available', 'free'].includes(String(memory.basis)))) &&
    Array.isArray(disks) &&
    disks.every(
      (disk) =>
        capacity(disk) &&
        record(disk) &&
        strings(disk.paths) &&
        disk.paths.length > 0 &&
        nonnegative(disk.reservedBytes),
    ) &&
    record(runtime) &&
    nonnegative(runtime.rssBytes) &&
    nonnegative(runtime.heapUsedBytes) &&
    nonnegative(runtime.uptimeSeconds) &&
    strings(value.warnings)
  )
}
export async function getSystemMetricsApi(signal?: AbortSignal): Promise<SystemMetrics> {
  const store = useUserInfoStore()
  if (!store.isAuthenticated || store.data.user.role !== 'admin')
    throw new Error('仅管理员可查看系统指标')
  const result = await request.get<never, ApiResult<SystemMetrics>>('/admin/system/metrics', {
    signal,
  })
  const data = result.data.data
  if (!validSystemMetrics(data)) throw new Error('系统指标响应格式不正确，请更新服务端后重试')
  return data
}
