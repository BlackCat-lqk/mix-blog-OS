export interface SystemCapacity {
  totalBytes: number
  usedBytes: number
  availableBytes: number
  usagePercent: number
}
export interface SystemMetrics {
  sampledAt: string
  refreshIntervalMs: number
  scope: 'host-visible'
  system: {
    platform: string
    distribution: string
    release: string
    arch: string
    uptimeSeconds: number
    nodeVersion: string
  }
  cpu: { usagePercent: number | null; cores: number; model: string; sampleDurationMs: number }
  memory: (SystemCapacity & { basis: 'available' | 'free' }) | null
  disks: (SystemCapacity & { paths: string[]; reservedBytes: number })[]
  process: { rssBytes: number; heapUsedBytes: number; uptimeSeconds: number }
  warnings: string[]
}
