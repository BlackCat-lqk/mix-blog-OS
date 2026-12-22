<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import type { AppWindowProps, WeatherDay } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import { temperature, weatherConditions, weekday, windDirection } from '@/server/weather'
import WeatherIcon from './WeatherIcon.vue'
import { useWeather, weatherKey } from './useWeather'
import WeatherBackground from './WeatherBackground.vue'

withDefaults(defineProps<AppWindowProps>(), { title: '天气', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const {
  cities,
  selected,
  desktopEnabled,
  forecast,
  loading,
  error,
  query,
  results,
  searching,
  searchError,
  locating,
  locationError,
  load,
  selectCity,
  locate,
} = inject(weatherKey) ?? useWeather()
const conditions = computed(() =>
  weatherConditions(forecast.value?.current.code ?? null, forecast.value?.current.isDay),
)
const today = computed(() => forecast.value?.daily[0])
const animationPaused = ref(false)
const range = computed(() => {
  const lows = forecast.value?.daily.flatMap((day) => (day.low === null ? [] : [day.low])) ?? []
  const highs = forecast.value?.daily.flatMap((day) => (day.high === null ? [] : [day.high])) ?? []
  return { low: lows.length ? Math.min(...lows) : 0, high: highs.length ? Math.max(...highs) : 1 }
})
function rangeStyle(day: WeatherDay) {
  if (day.low === null || day.high === null) return { visibility: 'hidden' as const }
  const span = Math.max(range.value.high - range.value.low, 1)
  return {
    left: `${((day.low - range.value.low) / span) * 100}%`,
    width: `${Math.max(3, ((day.high - day.low) / span) * 100)}%`,
  }
}
const uvLabel = computed(() => {
  const uv = today.value?.uv
  return uv == null
    ? '暂无数据'
    : uv < 3
      ? '低'
      : uv < 6
        ? '中等'
        : uv < 8
          ? '高'
          : uv < 11
            ? '很高'
            : '极高'
})
const uvAdvice = computed(() =>
  today.value?.uv == null
    ? '今日最大紫外线指数'
    : today.value.uv < 3
      ? '紫外线较弱，可放心享受户外时光。'
      : '外出建议涂抹防晒霜，并注意遮阳。',
)
const value = (number: number | null | undefined, digits = 0) =>
  number == null ? '—' : number.toFixed(digits)
const time = (date: string | null | undefined) => date?.slice(11, 16) || '—'
const hasQuery = computed(() => query.value.trim().length >= 2)
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="weather-window"
    :data-weather="conditions.kind"
    :data-night="forecast ? !forecast.current.isDay : false"
    :title="title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="weather-app">
      <WeatherBackground
        :code="forecast?.current.code ?? null"
        :is-day="forecast?.current.isDay ?? true"
        :active="visible && !minimized && !animationPaused"
      />
      <div class="weather-layout">
        <aside class="city-sidebar" aria-label="天气城市">
          <div class="sidebar-heading">
            <span>天气</span><span class="sidebar-heading__mark">WEATHER</span>
          </div>
          <div class="search-wrap">
            <label class="city-search">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                aria-hidden="true"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 4.5 4.5" />
              </svg>
              <input
                v-model="query"
                type="search"
                placeholder="搜索城市或地区"
                aria-label="搜索城市或地区"
                autocomplete="off"
                @keydown.esc="query = ''"
              />
            </label>
            <div
              v-if="hasQuery"
              class="search-results"
              aria-label="城市搜索结果"
              aria-live="polite"
            >
              <p v-if="searching">正在搜索…</p>
              <p v-else-if="searchError" role="alert">{{ searchError }}</p>
              <p v-else-if="!results.length">未找到城市，试试中文或英文名称</p>
              <button
                v-for="city in results"
                :key="city.id"
                type="button"
                @click="selectCity(city)"
              >
                <strong>{{ city.name }}</strong><small>{{ city.region }}</small>
              </button>
            </div>
          </div>
          <button
            class="location-button"
            :class="{ 'is-active': selected.id === 'current-location' }"
            type="button"
            :disabled="locating"
            @click="locate"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              aria-hidden="true"
            >
              <path d="m21 3-7 18-3-8-8-3Z" />
            </svg>
            {{ locating ? '正在获取位置…' : '我的位置' }}
          </button>
          <p v-if="locationError" class="location-error" role="alert">{{ locationError }}</p>
          <div class="cities-label">我的城市 <span>{{ cities.length }}</span></div>
          <nav class="city-list" aria-label="选择城市">
            <button
              v-for="city in cities"
              :key="city.id"
              class="city-card"
              :class="{ 'city-card--selected': selected.id === city.id }"
              :aria-current="selected.id === city.id ? 'true' : undefined"
              type="button"
              @click="selectCity(city)"
            >
              <span class="city-card__top"
                ><strong>{{ city.name }}</strong
                ><span v-if="selected.id === city.id && forecast" class="city-card__temperature">{{
                  temperature(forecast.current.temperature)
                }}</span></span
              >
              <small>{{ city.region }}</small>
              <span v-if="selected.id === city.id" class="city-card__condition"
                >{{ forecast ? conditions.label : loading ? '正在更新…' : '暂未获取天气'
                }}<WeatherIcon
                  v-if="forecast"
                  :code="forecast.current.code"
                  :is-day="forecast.current.isDay"
              /></span>
            </button>
          </nav>
          <p class="sidebar-note">每座城市，都有自己的天空。</p>
        </aside>

        <section class="weather-main" aria-label="天气预报" :aria-busy="loading">
          <div class="weather-scroll">
            <div class="weather-toolbar">
              <span
                ><span class="live-dot"></span
                >{{ forecast ? `当地时间 ${time(forecast.current.time)}` : '你的日常天气' }}</span
              >
              <label class="desktop-weather-toggle">
                <span>桌面天气卡片</span>
                <input
                  v-model="desktopEnabled"
                  type="checkbox"
                  role="switch"
                  aria-describedby="desktop-weather-hint"
                />
              </label>
              <button
                class="weather-animation-toggle"
                type="button"
                :aria-label="animationPaused ? '播放天气动画' : '暂停天气动画'"
                :title="animationPaused ? '播放天气动画' : '暂停天气动画'"
                :aria-pressed="animationPaused"
                @click="animationPaused = !animationPaused"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                  aria-hidden="true"
                >
                  <path v-if="animationPaused" d="m9 5 11 7-11 7Z" />
                  <path v-else d="M8 5v14M16 5v14" />
                </svg>
              </button>
              <button
                type="button"
                :disabled="loading"
                aria-label="刷新天气"
                title="刷新天气"
                @click="load"
              >
                <svg
                  :class="{ spinning: loading }"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  aria-hidden="true"
                >
                  <path d="M20 7v5h-5M4 17v-5h5" />
                  <path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1" />
                </svg>
              </button>
            </div>
            <p id="desktop-weather-hint" class="desktop-weather-hint">
              {{
                desktopEnabled
                  ? '已在桌面显示当前城市，关闭天气应用后仍会更新。'
                  : '开启后，在桌面快速查看当前城市的天气。'
              }}
            </p>

            <div v-if="error" class="weather-error" role="alert">
              <span>{{ error }}{{ forecast ? '，当前显示上次获取的数据。' : '' }}</span
              ><button type="button" :disabled="loading" @click="load">重试</button>
            </div>

            <header class="weather-hero">
              <p class="hero-eyebrow">
                {{ selected.id === 'current-location' ? '当前位置' : selected.region }}
              </p>
              <h1>{{ selected.name }}</h1>
              <template v-if="forecast">
                <div class="hero-temperature">{{ temperature(forecast.current.temperature) }}</div>
                <div class="hero-condition">
                  <WeatherIcon
                    :code="forecast.current.code"
                    :is-day="forecast.current.isDay"
                  /><span>{{ conditions.label }}</span>
                </div>
                <p class="hero-range">
                  最高 {{ temperature(today?.high) }}<span>最低 {{ temperature(today?.low) }}</span>
                </p>
              </template>
              <div v-else-if="loading" class="hero-placeholder">
                <AppSkeleton variant="text" :count="2" label="正在获取当前天气…" />
              </div>
              <p v-else class="hero-unavailable">暂时无法获取天气，点击重试再次连接。</p>
            </header>

            <AppSkeleton
              v-if="loading && !forecast"
              variant="weather"
              :count="5"
              label="正在加载天气预报…"
            />
            <template v-if="forecast">
              <section class="glass-card hourly-card" aria-label="逐小时预报">
                <h2>
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    aria-hidden="true"
                  >
                    <circle cx="10" cy="10" r="7" />
                    <path d="M10 5v5l3 2" /></svg
                  >24 小时预报
                </h2>
                <div class="hourly-list" tabindex="0" aria-label="可横向滚动的逐小时预报">
                  <div v-for="(hour, index) in forecast.hourly" :key="hour.time" class="hour-item">
                    <span>{{ index === 0 ? '现在' : `${hour.time.slice(11, 13)}时` }}</span>
                    <WeatherIcon
                      :code="index === 0 ? forecast.current.code : hour.code"
                      :is-day="index === 0 ? forecast.current.isDay : hour.isDay"
                    />
                    <small :class="{ 'has-rain': (hour.precipitation ?? 0) > 0 }">{{
                      hour.precipitation == null ? '—' : `${hour.precipitation}%`
                    }}</small>
                    <strong>{{
                      temperature(index === 0 ? forecast.current.temperature : hour.temperature)
                    }}</strong>
                  </div>
                  <p v-if="!forecast.hourly.length" class="hourly-empty">暂无逐小时预报</p>
                </div>
              </section>

              <div v-reveal="forecast" class="weather-details">
                <section class="glass-card daily-card" aria-label="十日天气预报">
                  <h2>
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      aria-hidden="true"
                    >
                      <rect x="3" y="4" width="14" height="13" rx="2" />
                      <path d="M6 2v4m8-4v4M3 8h14" /></svg
                    >10 日天气预报
                  </h2>
                  <div v-for="(day, index) in forecast.daily" :key="day.date" class="day-row">
                    <span class="day-name">{{ index === 0 ? '今天' : weekday(day.date) }}</span>
                    <span class="day-condition"
                      ><WeatherIcon :code="day.code" /><small
                        v-if="day.precipitation !== null && day.precipitation > 0"
                        >{{ day.precipitation }}%</small
                      ></span
                    >
                    <span class="day-low">{{ temperature(day.low) }}</span>
                    <span
                      class="temperature-track"
                      :aria-label="`${temperature(day.low)} 至 ${temperature(day.high)}`"
                      ><span :style="rangeStyle(day)"></span
                    ></span>
                    <span class="day-high">{{ temperature(day.high) }}</span>
                  </div>
                </section>

                <section class="glass-card metric-card uv-card">
                  <h2><span aria-hidden="true">☀</span>紫外线指数</h2>
                  <div class="metric-value">{{ value(today?.uv, 1) }}</div>
                  <p class="metric-subtitle">{{ uvLabel }}</p>
                  <div class="uv-track">
                    <span
                      v-if="today?.uv != null"
                      :style="{ left: `${Math.min(98, (today.uv / 12) * 100)}%` }"
                    ></span>
                  </div>
                  <p class="metric-note">{{ uvAdvice }}</p>
                </section>
                <section class="glass-card metric-card wind-card">
                  <h2>
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      aria-hidden="true"
                    >
                      <path d="M2 7h11a3 3 0 1 0-3-3M2 11h14a2.5 2.5 0 1 1-2.5 2.5M2 15h6" /></svg
                    >风
                  </h2>
                  <div class="wind-reading">
                    <div>
                      <div class="metric-value">{{ value(forecast.current.wind) }}</div>
                      <p class="metric-subtitle">km/h</p>
                    </div>
                    <div class="compass">
                      <span>北</span
                      ><i
                        :style="{ transform: `rotate(${forecast.current.windDirection ?? 0}deg)` }"
                      ></i>
                    </div>
                  </div>
                  <p class="metric-note">
                    {{ windDirection(forecast.current.windDirection) }}风 · 10 米高度
                  </p>
                </section>
                <section class="glass-card metric-card">
                  <h2><span aria-hidden="true">♨</span>体感温度</h2>
                  <div class="metric-value">{{ temperature(forecast.current.apparent) }}</div>
                  <p class="metric-note">综合温度、湿度和风速的体感。</p>
                </section>
                <section class="glass-card metric-card">
                  <h2>
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      aria-hidden="true"
                    >
                      <path d="M10 2S4 9 4 12a6 6 0 0 0 12 0c0-3-6-10-6-10Z" /></svg
                    >湿度
                  </h2>
                  <div class="metric-value">
                    {{ value(forecast.current.humidity) }}<small>%</small>
                  </div>
                  <div class="humidity-track">
                    <span :style="{ width: `${forecast.current.humidity ?? 0}%` }"></span>
                  </div>
                  <p class="metric-note">当前相对湿度</p>
                </section>
                <section class="glass-card metric-card sun-card">
                  <h2><span aria-hidden="true">☼</span>日出与日落</h2>
                  <div class="sun-arc"><span></span></div>
                  <div class="sun-times">
                    <span><small>日出</small>{{ time(today?.sunrise) }}</span
                    ><span><small>日落</small>{{ time(today?.sunset) }}</span>
                  </div>
                  <p class="metric-note">所选城市当地时间</p>
                </section>
                <section class="glass-card metric-card">
                  <h2>
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 10a4 4 0 0 1 0-8 5 5 0 0 1 8 1 4 4 0 0 1 2 7ZM5 13l-1 3m6-3-1 3m6-3-1 3"
                      /></svg
                    >降水
                  </h2>
                  <div class="metric-value">
                    {{ value(forecast.current.precipitation, 1) }}<small> mm</small>
                  </div>
                  <p class="metric-subtitle">过去 15 分钟</p>
                  <p class="metric-note">
                    今日最高降水概率
                    {{ today?.precipitation == null ? '—' : `${today.precipitation}%` }}
                  </p>
                </section>
                <section class="glass-card pressure-card">
                  <h2>地面气压</h2>
                  <span>{{ value(forecast.current.pressure) }} <small>hPa</small></span>
                </section>
              </div>
              <footer class="weather-footer">
                <p>
                  天气数据来自
                  <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer"
                    >Open-Meteo</a
                  >
                </p>
                <p>更新于 {{ time(forecast.current.time) }} · {{ forecast.timezone }} · °C</p>
              </footer>
            </template>
            <footer v-else class="weather-footer">
              <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer"
                >由 Open-Meteo 提供天气数据</a
              >
            </footer>
          </div>
        </section>
      </div>
    </div>
  </OsWindow>
</template>

<style scoped lang="scss">
.weather-window {
  background: var(--weather-sky);

  :deep(.os-window__titlebar) {
    color: #fff;
    background: #122b4726;
  }
  :deep(.os-window__btn img) {
    filter: brightness(0) invert(1);
  }
  :deep(.os-window__body) {
    padding: 0;
    gap: 0;
  }
  :deep(.os-window__content) {
    background: transparent;
    border-radius: 0;
  }
  :deep(.os-window__content)::before,
  :deep(.os-window__content)::after {
    display: none;
  }
}
.weather-app {
  flex: 1;
  min-height: 0;
  color: #fff;
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  container: weather-app / inline-size;
}
.weather-layout {
  display: flex;
  height: 100%;
}
button,
input,
a {
  -webkit-tap-highlight-color: transparent;
}
button {
  color: inherit;
  cursor: pointer;
}
button:disabled {
  cursor: default;
  opacity: 0.55;
}
button:focus-visible,
input:focus-visible,
a:focus-visible,
[tabindex]:focus-visible {
  outline: 2px solid #e4f3ff;
  outline-offset: 3px;
}
.city-sidebar {
  display: flex;
  flex-direction: column;
  flex: 0 0 216px;
  min-width: 0;
  padding: 22px 14px 16px;
  border-right: 1px solid #ffffff1c;
  background: #0a26483d;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #ffffff40 transparent;
}
.sidebar-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 22px;
  font-size: 22px;
  font-weight: 600;
}
.sidebar-heading__mark {
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 2px;
  color: #ffffff90;
}
.search-wrap {
  position: relative;
  z-index: 3;
}
.city-search {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid #ffffff29;
  border-radius: 9px;
  background: #071d392b;
  color: #fff;
}
.city-search svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  opacity: 0.75;
}
.city-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  padding: 0;
  color: #fff;
  background: transparent;
  font-size: 12px;
  outline: 0;
  color-scheme: dark;
}
.city-search input::placeholder {
  color: #ffffffb3;
}
.city-search:focus-within {
  outline: 2px solid #c7e9ff;
}
.search-results {
  margin-top: 8px;
  border-radius: 10px;
  background: #193955;
  box-shadow: 0 8px 24px #08172c40;
  max-height: 260px;
  overflow-y: auto;
}
.search-results p {
  padding: 12px;
  font-size: 12px;
  color: #d9e7f4;
}
.search-results button {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-bottom: 1px solid #ffffff15;
  background: transparent;
  text-align: left;
  font-size: 13px;
}
.search-results button:hover {
  background: #ffffff16;
}
.search-results small {
  color: #d0deea;
  font-size: 12px;
}
.location-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 9px;
  margin: 10px 0 16px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  font-size: 12px;
  text-align: left;
}
.location-button svg {
  width: 16px;
  height: 16px;
}
.location-button:hover,
.location-button.is-active {
  background: #ffffff18;
}
.location-error {
  padding: 0 6px 12px;
  color: #ffe3c3;
  font-size: 12px;
}
.cities-label {
  display: flex;
  justify-content: space-between;
  padding: 0 8px 10px;
  color: #ffffffa6;
  font-size: 12px;
  letter-spacing: 1px;
}
.city-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.city-card {
  display: flex;
  flex-direction: column;
  position: relative;
  width: 100%;
  padding: 13px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: #ffffff09;
  text-align: left;
}
.city-card:hover {
  background: #ffffff17;
}
.city-card--selected {
  border-color: #ffffff40;
  background: linear-gradient(125deg, #ffffff29, #ffffff0a);
  box-shadow: 0 4px 16px #09264710;
}
.city-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.city-card strong {
  font-size: 17px;
  font-weight: 500;
}
.city-card small {
  margin-top: 3px;
  color: #ffffffb3;
  font-size: 12px;
}
.city-card__temperature {
  font-size: 26px;
  line-height: 1;
  font-weight: 300;
}
.city-card__condition {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 12px;
  color: #ffffffd9;
}
.city-card__condition .weather-icon {
  width: 27px;
  height: 27px;
  margin: -5px 0;
}
.sidebar-note {
  margin-top: auto;
  padding: 30px 6px 0;
  color: #ffffff80;
  font-size: 12px;
}
.weather-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  container: weather-main / inline-size;
}
.weather-scroll {
  height: 100%;
  overflow: auto;
  padding: 12px 26px 20px;
  scrollbar-width: thin;
  scrollbar-color: #ffffff40 transparent;
  background: radial-gradient(ellipse at 65% 5%, #ffffff12, transparent 60%);
}
.weather-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #ffffffba;
  font-size: 12px;
}
.weather-toolbar > span {
  display: flex;
  align-items: center;
  gap: 7px;
}
.live-dot {
  width: 4px;
  height: 4px;
  background: #d9f1ff;
  border-radius: 50%;
  box-shadow: 0 0 8px #c9eeff90;
}
.weather-toolbar button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: #ffffff0a;
}
.weather-toolbar button:hover {
  background: #ffffff20;
}
.weather-toolbar svg {
  width: 16px;
  height: 16px;
}
.weather-hero {
  text-align: center;
  padding: 12px 0 26px;
  text-shadow: 0 2px 10px #15355e20;
}
.hero-eyebrow {
  font-size: 12px;
  color: #ffffffbd;
  letter-spacing: 2px;
}
.weather-hero h1 {
  margin-top: 4px;
  font-size: 28px;
  font-weight: 400;
  letter-spacing: 1px;
}
.hero-temperature {
  font-size: 82px;
  line-height: 1.12;
  font-weight: 200;
  letter-spacing: -5px;
  padding-left: 12px;
}
.hero-condition {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 16px;
  color: #f1f7ff;
}
.hero-condition .weather-icon {
  width: 29px;
  height: 29px;
}
.hero-range {
  display: flex;
  justify-content: center;
  gap: 14px;
  margin-top: 3px;
  font-size: 12px;
}
.hero-placeholder {
  display: grid;
  place-items: center;
  gap: 24px;
  padding: 35px 0;
  font-size: 12px;
  color: #ffffffc9;
}
.hero-placeholder :deep(.app-skeleton) {
  max-width: 150px;
  --skeleton-base: #ffffff26;
  --skeleton-shine: #ffffff30;
}
.hero-unavailable {
  margin: 35px 0;
  font-size: 12px;
  color: #ffffffce;
}
.weather-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding: 10px 12px;
  border: 1px solid #ffe1b24d;
  border-radius: 10px;
  background: #563c3b55;
  color: #ffebd1;
  font-size: 12px;
}
.weather-error button {
  flex-shrink: 0;
  padding: 3px 8px;
  border: 1px solid #ffe1b24d;
  border-radius: 6px;
  background: #ffffff10;
  font-size: 12px;
}
.glass-card {
  min-width: 0;
  padding: 14px;
  border: 1px solid #ffffff20;
  border-radius: 16px;
  background: var(--weather-glass);
  box-shadow:
    inset 0 1px 0 #ffffff05,
    0 4px 16px #12304c06;
  backdrop-filter: blur(16px);
}
.glass-card h2 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  color: #ffffffb8;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.7px;
}
.glass-card h2 svg {
  width: 14px;
  height: 14px;
}
.glass-card h2 > span {
  font-size: 15px;
  line-height: 14px;
}
.hourly-card {
  margin-bottom: 14px;
  padding-bottom: 10px;
}
.hourly-card h2 {
  margin-bottom: 8px;
}
.hourly-list {
  display: flex;
  gap: 14px;
  overflow-x: auto;
  padding: 0 0 6px;
  scrollbar-width: thin;
  scrollbar-color: #ffffff40 transparent;
}
.hour-item {
  display: flex;
  flex: 0 0 42px;
  flex-direction: column;
  align-items: center;
  font-size: 12px;
}
.hour-item .weather-icon {
  width: 35px;
  height: 35px;
  margin-top: 4px;
}
.hour-item small {
  font-size: 12px;
  color: #ffffff80;
}
.hour-item small.has-rain {
  color: #b2e3ff;
}
.hour-item strong {
  margin-top: 4px;
  font-size: 17px;
  font-weight: 500;
}
.hourly-empty {
  padding: 20px 0;
  font-size: 12px;
  color: #ffffffb8;
}
.weather-details {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  align-items: stretch;
}
.daily-card {
  grid-column: span 2;
  grid-row: span 3;
}
.daily-card h2 {
  margin-bottom: 3px;
}
.day-row {
  display: grid;
  grid-template-columns: 34px 34px 30px minmax(20px, 1fr) 30px;
  align-items: center;
  gap: 7px;
  min-height: 45px;
  border-top: 1px solid #ffffff18;
  font-size: 12px;
}
.day-row:first-of-type {
  border-top: 0;
}
.day-name {
  font-weight: 500;
}
.day-condition {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.day-condition .weather-icon {
  width: 31px;
  height: 31px;
}
.day-condition small {
  margin-top: -5px;
  font-size: 12px;
  color: #b2e3ff;
}
.day-low {
  color: #ffffffa6;
  text-align: right;
}
.day-high {
  text-align: right;
}
.temperature-track {
  position: relative;
  display: block;
  height: 4px;
  border-radius: 10px;
  background: #0c294a45;
  overflow: hidden;
}
.temperature-track > span {
  position: absolute;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #86d7e9, #badb98 45%, #ffd17c);
}
.metric-card {
  display: flex;
  flex-direction: column;
  min-height: 147px;
}
.metric-value {
  font-size: 32px;
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: -0.8px;
}
.metric-value small {
  font-size: 16px;
  letter-spacing: 0;
}
.metric-subtitle {
  margin-top: 2px;
  font-size: 12px;
}
.metric-note {
  margin-top: auto;
  padding-top: 12px;
  color: #ffffffc9;
  font-size: 12px;
  line-height: 1.6;
}
.uv-track {
  position: relative;
  height: 4px;
  margin-top: 12px;
  border-radius: 10px;
  background: linear-gradient(90deg, #7dcf91, #e4d568, #eea05a, #df5d88, #9e70c8);
}
.uv-track span {
  position: absolute;
  top: -2px;
  width: 4px;
  height: 8px;
  border: 1px solid #52658a;
  border-radius: 3px;
  background: #fff;
}
.wind-reading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.compass {
  position: relative;
  flex-shrink: 0;
  width: 45px;
  height: 45px;
  border: 1px dashed #ffffff70;
  border-radius: 50%;
}
.compass > span {
  position: absolute;
  left: 17px;
  top: -7px;
  padding: 0 1px;
  color: #fff;
  background: #36587b;
  font-size: 12px;
}
.compass i {
  display: block;
  position: absolute;
  inset: 9px 19px;
  background: linear-gradient(#f0f7ff 50%, #ffffff30 50%);
  clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%);
}
.humidity-track {
  height: 4px;
  margin-top: 14px;
  overflow: hidden;
  border-radius: 5px;
  background: #0c294a40;
}
.humidity-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #b4e1ff, #f0f7ff);
}
.sun-arc {
  height: 31px;
  margin: 10px 4px 0;
  position: relative;
  overflow: hidden;
  border-bottom: 1px solid #ffffff70;
}
.sun-arc::before {
  content: '';
  position: absolute;
  top: 5px;
  width: 100%;
  height: 65px;
  border: 1px dashed #ffffff50;
  border-radius: 50%;
}
.sun-arc span {
  position: absolute;
  top: 1px;
  left: calc(50% - 4px);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffe1a1;
  box-shadow: 0 0 12px #ffe1a190;
}
.sun-times {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 13px;
}
.sun-times > span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.sun-times > span:last-child {
  text-align: right;
}
.sun-times small {
  font-size: 12px;
  color: #ffffffa6;
}
.pressure-card {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
}
.pressure-card h2 {
  margin: 0;
}
.pressure-card > span {
  font-size: 16px;
}
.pressure-card small {
  color: #ffffffb8;
  font-size: 12px;
}
.weather-footer {
  padding-top: 22px;
  text-align: center;
  color: #ffffffa6;
  font-size: 12px;
  line-height: 1.9;
}
.weather-footer a {
  color: #e1f0ff;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.spinning {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@container weather-main (max-width: 600px) {
  .weather-scroll {
    padding-inline: 18px;
  }
  .weather-details {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .daily-card {
    grid-column: 1 / -1;
    grid-row: auto;
  }
  .metric-card {
    min-height: 156px;
  }
}
@container weather-app (max-width: 620px) {
  .weather-layout {
    flex-direction: column;
  }
  .city-sidebar {
    flex: 0 0 auto;
    padding: 12px 14px;
    border-right: 0;
    border-bottom: 1px solid #ffffff20;
    overflow: visible;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 10px;
  }
  .sidebar-heading,
  .cities-label,
  .sidebar-note {
    display: none;
  }
  .location-button {
    margin: 0;
    padding: 8px;
    font-size: 12px;
  }
  .location-error {
    grid-column: 1 / -1;
    padding: 0;
  }
  .city-list {
    grid-column: 1 / -1;
    flex-direction: row;
    overflow-x: auto;
    padding-bottom: 3px;
    scrollbar-width: thin;
  }
  .city-card {
    flex: 0 0 auto;
    width: auto;
    padding: 6px 12px;
    border-radius: 8px;
  }
  .city-card strong {
    font-size: 12px;
  }
  .city-card small,
  .city-card__condition,
  .city-card__temperature {
    display: none;
  }
  .search-results {
    position: absolute;
    top: 100%;
    width: 100%;
    min-width: 200px;
  }
  .weather-hero {
    padding-top: 8px;
  }
  .hero-temperature {
    font-size: 72px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .spinning {
    animation: none;
  }
}

.city-search {
  min-height: 42px;
}
.city-search input {
  font-size: 14px;
}
.location-button {
  min-height: 40px;
}
.weather-toolbar button {
  width: 36px;
  height: 36px;
}
.weather-toolbar > span,
.sidebar-heading__mark,
.cities-label,
.sidebar-note,
.weather-footer {
  color: #e3edf7;
}
.glass-card {
  border-radius: 16px;
}
.city-card {
  border-radius: 12px;
}
.hero-temperature,
.city-card__temperature {
  font-variant-numeric: tabular-nums;
}
.weather-error {
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  line-height: 1.7;
}
@container weather-app (max-width: 380px) {
  .city-sidebar {
    grid-template-columns: minmax(0, 1fr);
  }
  .location-button {
    justify-content: center;
  }
  .weather-scroll {
    padding-inline: 14px;
  }
}
</style>
<style scoped lang="scss">
.weather-toolbar {
  flex-wrap: wrap;
  gap: 8px 12px;
}
.desktop-weather-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
  min-height: 44px;
  font-size: 12px;
  color: #fff;
  cursor: pointer;
}
.desktop-weather-toggle input {
  appearance: none;
  flex-shrink: 0;
  width: 40px;
  height: 24px;
  margin: 0;
  border: 1px solid #e4efffb3;
  border-radius: 16px;
  background: #0c244e60;
  cursor: pointer;
}
.desktop-weather-toggle input::before {
  content: '';
  display: block;
  width: 16px;
  height: 16px;
  margin: 3px;
  border-radius: 50%;
  background: #e4efff;
  transition: transform var(--app-motion-fast);
}
.desktop-weather-toggle input:checked {
  border-color: #bce6ff;
  background: #bce6ff;
}
.desktop-weather-toggle input:checked::before {
  transform: translateX(16px);
  background: #17486c;
}
.desktop-weather-hint {
  margin: 2px 0 12px;
  color: #e3edf7;
  font-size: 12px;
  line-height: 1.7;
}
@container weather-main (max-width: 380px) {
  .weather-toolbar > span {
    flex-basis: 100%;
  }
  .desktop-weather-toggle {
    margin-left: 0;
    margin-right: auto;
  }
}
</style>

<style scoped lang="scss" src="./atmosphere.scss"></style>
