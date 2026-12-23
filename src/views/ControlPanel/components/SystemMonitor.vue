<script setup lang="ts">
import { computed } from 'vue'
import { useSystemMetrics, formatBytes, formatUptime } from '../useSystemMetrics'
const props = defineProps<{ active: boolean }>()
const { data, history, loading, error, autoRefresh, enabled, refresh } = useSystemMetrics(
  () => props.active,
)
const cards = computed(() => [
  {
    name: 'CPU 占用',
    value: data.value?.cpu.usagePercent ?? null,
    detail: data.value
      ? `${data.value.cpu.cores} 个逻辑核心 · ${data.value.cpu.sampleDurationMs} ms 采样`
      : '正在获取处理器信息',
    tone: 'cpu',
  },
  {
    name: '内存占用',
    value: data.value?.memory?.usagePercent ?? null,
    detail: data.value?.memory
      ? `${formatBytes(data.value.memory.usedBytes)} / ${formatBytes(data.value.memory.totalBytes)}`
      : '暂无可用内存数据',
    tone: 'memory',
  },
  {
    name: '系统盘占用',
    value: data.value?.disks[0]?.usagePercent ?? null,
    detail: data.value?.disks[0]
      ? `${formatBytes(data.value.disks[0].usedBytes)} / ${formatBytes(data.value.disks[0].totalBytes)}`
      : '暂无可用磁盘数据',
    tone: 'disk',
  },
])
const updatedAt = computed(() =>
  data.value
    ? new Intl.DateTimeFormat('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(data.value.sampledAt))
    : '尚未采样',
)
const series = computed(() => {
  const samples = history.value
  const start = new Date(samples[0]?.sampledAt ?? 0).getTime()
  const end = new Date(samples.at(-1)?.sampledAt ?? 0).getTime()
  return ['cpu', 'memory', 'disk'].map((kind) => {
    const segments: { x: number; y: number }[][] = []
    let points: { x: number; y: number }[] = []
    for (const sample of samples) {
      const value =
        kind === 'cpu'
          ? sample.cpu.usagePercent
          : kind === 'memory'
            ? sample.memory?.usagePercent
            : sample.disks[0]?.usagePercent
      if (value == null) {
        if (points.length) segments.push(points)
        points = []
        continue
      }
      points.push({
        x:
          end === start
            ? 0
            : ((new Date(sample.sampledAt).getTime() - start) / (end - start)) * 600,
        y: 150 - value * 1.5,
      })
    }
    if (points.length) segments.push(points)
    return { kind, segments }
  })
})
</script>

<template>
  <section class="system-monitor" aria-labelledby="system-monitor-title">
    <header class="system-monitor__header">
      <div>
        <p class="system-monitor__eyebrow">SERVER OVERVIEW</p>
        <h1 id="system-monitor-title">系统监控</h1>
        <p class="system-monitor__description">查看服务端 CPU、内存与磁盘的实时使用情况。</p>
      </div>
      <button
        class="system-monitor__refresh"
        type="button"
        :disabled="loading || !enabled"
        @click="refresh"
      >
        {{ loading ? '正在采样…' : '刷新指标' }}
      </button>
    </header>
    <div class="system-monitor__toolbar">
      <span class="system-monitor__status" :class="{ 'is-error': error }"
        ><i></i
        >{{
          error ? '更新失败' : loading ? '正在读取' : !enabled ? '已暂停' : '服务端已连接'
        }}</span
      ><span>更新于 {{ updatedAt }}</span
      ><label><input v-model="autoRefresh" type="checkbox" />每 5 秒刷新</label>
    </div>
    <p v-if="error" class="system-monitor__error" role="alert">
      {{ error }}{{ data ? '。以下保留上次成功采样，非当前数据。' : '' }}
    </p>
    <p v-if="loading && !data" class="system-monitor__loading" role="status">
      首次 CPU 采样约需 1 秒，请稍候…
    </p>
    <div class="system-monitor__cards">
      <article
        v-for="card in cards"
        :key="card.tone"
        class="metric-card"
        :class="`metric-card--${card.tone}`"
      >
        <h2>{{ card.name }}</h2>
        <strong
          >{{ card.value == null ? '—' : card.value.toFixed(1)
          }}<small v-if="card.value != null">%</small></strong
        >
        <div
          class="metric-card__track"
          role="progressbar"
          :aria-label="card.name"
          :aria-valuenow="card.value ?? undefined"
          :aria-valuetext="card.value == null ? '暂无数据' : card.value + '%'"
          :aria-valuemin="0"
          :aria-valuemax="100"
        >
          <span :style="{ width: (card.value ?? 0) + '%' }"></span>
        </div>
        <p>{{ card.detail }}</p>
      </article>
    </div>
    <section class="system-monitor__chart" aria-labelledby="system-trend-title">
      <div class="system-monitor__section-title">
        <h2 id="system-trend-title">近期占用趋势</h2>
        <div class="system-monitor__legend">
          <span><i class="cpu"></i>CPU</span><span><i class="memory"></i>内存</span
          ><span><i class="disk"></i>系统盘</span>
        </div>
      </div>
      <div class="system-monitor__plot">
        <div class="system-monitor__axis"><span>100%</span><span>50%</span><span>0%</span></div>
        <svg
          viewBox="0 0 600 150"
          preserveAspectRatio="none"
          role="img"
          aria-label="当前页面最近 60 次采样的 CPU、内存和系统盘占用趋势"
        >
          <path d="M0 .5H600M0 75H600M0 149.5H600" class="system-monitor__grid" />
          <g v-for="line in series" :key="line.kind" :class="line.kind">
            <template v-for="(segment, index) in line.segments" :key="index">
              <polyline
                v-if="segment.length > 1"
                :points="segment.map((point) => point.x + ',' + point.y).join(' ')"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                vector-effect="non-scaling-stroke"
              />
              <circle
                v-for="(point, i) in segment"
                v-else
                :key="i"
                :cx="point.x"
                :cy="point.y"
                r="3"
                fill="currentColor"
              />
            </template>
          </g>
        </svg>
      </div>
      <p class="system-monitor__caption">
        仅记录当前页面最近 60 次有效采样，缺失指标不补零。{{
          !autoRefresh ? '自动刷新已关闭。' : '最小化或切到后台时暂停。'
        }}
      </p>
    </section>
    <div v-if="data" class="system-monitor__details">
      <section class="system-monitor__info">
        <h2>运行环境</h2>
        <dl>
          <div>
            <dt>操作系统</dt>
            <dd>{{ data.system.distribution }} · {{ data.system.arch }}</dd>
          </div>
          <div>
            <dt>处理器</dt>
            <dd>{{ data.cpu.model }}</dd>
          </div>
          <div>
            <dt>系统运行时长</dt>
            <dd>{{ formatUptime(data.system.uptimeSeconds) }}</dd>
          </div>
          <div>
            <dt>Node.js</dt>
            <dd>
              {{ data.system.nodeVersion }} · 已运行 {{ formatUptime(data.process.uptimeSeconds) }}
            </dd>
          </div>
          <div>
            <dt>服务进程内存</dt>
            <dd>
              RSS {{ formatBytes(data.process.rssBytes) }} · 堆已用
              {{ formatBytes(data.process.heapUsedBytes) }}
            </dd>
          </div>
        </dl>
      </section>
      <section class="system-monitor__info">
        <h2>文件系统容量</h2>
        <div v-if="!data.disks.length" class="system-monitor__caption">暂无可读取的磁盘信息</div>
        <article v-for="disk in data.disks" :key="disk.paths[0]" class="system-monitor__disk">
          <strong>{{ disk.paths[0] }}</strong><span>{{ disk.usagePercent.toFixed(1) }}%</span>
          <div class="metric-card__track">
            <span :style="{ width: disk.usagePercent + '%' }"></span>
          </div>
          <p>
            已用 {{ formatBytes(disk.usedBytes) }} · 可用 {{ formatBytes(disk.availableBytes) }}
          </p>
          <small v-if="disk.reservedBytes">系统预留 {{ formatBytes(disk.reservedBytes) }}</small
          ><small>关联路径：{{ disk.paths.join('、') }}</small>
        </article>
      </section>
    </div>
    <ul v-if="data?.warnings.length" class="system-monitor__warnings">
      <li v-for="warning in data.warnings" :key="warning">{{ warning }}</li>
    </ul>
    <p class="system-monitor__scope">
      统计范围为服务端可见的系统环境；磁盘按系统根目录、上传和数据库所在文件系统去重。{{
        data?.memory?.basis === 'free'
          ? '当前系统使用空闲内存口径。'
          : 'Linux 内存按 MemAvailable 计算，可回收缓存不计为已用。'
      }}容器部署时以其可见范围为准。
    </p>
  </section>
</template>
<style scoped lang="scss" src="../system-monitor.scss"></style>
