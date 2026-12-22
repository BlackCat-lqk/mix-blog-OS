<script setup lang="ts">
import { computed, inject } from 'vue'
import { temperature, weatherConditions } from '@/server/weather'
import WeatherIcon from '@/views/Weather/WeatherIcon.vue'
import { weatherKey } from '@/views/Weather/useWeather'

const weather = inject(weatherKey)!
const { selected, forecast, loading, error, load } = weather
const emit = defineEmits<{ open: [] }>()
const conditions = computed(() =>
  weatherConditions(forecast.value?.current.code ?? null, forecast.value?.current.isDay),
)
const today = computed(() => forecast.value?.daily[0])
const night = computed(() => forecast.value && !forecast.value.current.isDay)
</script>

<template>
  <section
    class="desktop-weather"
    :class="{ 'desktop-weather--night': night }"
    aria-label="桌面天气卡片"
    :aria-busy="loading"
  >
    <button
      class="desktop-weather__details"
      type="button"
      :aria-label="`查看${selected.name}天气详情`"
      @click="emit('open')"
    >
      <div class="desktop-weather__heading">
        <span>{{ selected.name }}</span
        ><svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="m8 5 5 5-5 5" />
        </svg>
      </div>
      <div class="desktop-weather__current">
        <strong>{{ forecast ? temperature(forecast.current.temperature) : '—' }}</strong>
        <WeatherIcon
          v-if="forecast"
          :code="forecast.current.code"
          :is-day="forecast.current.isDay"
          aria-hidden="true"
        />
        <svg
          v-else
          class="desktop-weather__placeholder"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="M13 36a8 8 0 0 1-1-16 12 12 0 0 1 23-2 9 9 0 1 1 1 18Z" />
        </svg>
      </div>
      <p class="desktop-weather__condition">
        {{ forecast ? conditions.label : loading ? '正在获取天气…' : '暂时无法获取天气' }}
      </p>
      <p v-if="forecast" class="desktop-weather__range">
        最高 {{ temperature(today?.high) }}<span>最低 {{ temperature(today?.low) }}</span>
      </p>
    </button>
    <footer class="desktop-weather__footer">
      <p role="status">
        {{
          error
            ? forecast
              ? '更新失败 · 显示上次天气'
              : '连接失败，请重试'
            : loading
              ? '正在更新…'
              : forecast
                ? `当地 ${forecast.current.time.slice(11, 16)} · 每 15 分钟更新`
                : '等待天气数据'
        }}
      </p>
      <button
        type="button"
        class="desktop-weather__refresh"
        :disabled="loading"
        :aria-label="error ? '重试桌面天气' : '刷新桌面天气'"
        :title="error ? '重试' : '刷新天气'"
        @click="load"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          aria-hidden="true"
        >
          <path d="M20 7v5h-5M4 17v-5h5" />
          <path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1" />
        </svg>
      </button>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.desktop-weather {
  --weather-widget-tint: #184b78;
  position: absolute;
  top: clamp(180px, 25vh, 240px);
  right: clamp(24px, 5vw, 80px);
  width: 248px;
  border: 1px solid #e3f0ff47;
  border-radius: 22px;
  overflow: hidden;
  color: #fff;
  background: color-mix(
    in srgb,
    var(--weather-widget-tint) var(--material-artwork-opacity),
    transparent
  );
  -webkit-backdrop-filter: var(--material-filter);
  backdrop-filter: var(--material-filter);
  box-shadow:
    var(--material-highlight),
    0 12px 40px #09172d33;
  font-variant-numeric: tabular-nums;
  &--night {
    --weather-widget-tint: #222e4d;
  }
  button {
    border: 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid #fff;
    outline-offset: -5px;
  }
  &__details {
    display: block;
    width: 100%;
    padding: 20px 20px 14px;
    border-radius: 20px;
    background: transparent;
    text-align: left;
  }
  &__details:hover {
    background: #ffffff0c;
  }
  &__heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 16px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  &__heading svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    color: #d8eaff;
  }
  &__current {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 8px;
  }
  &__current strong {
    font-size: 58px;
    font-weight: 300;
    line-height: 1.1;
    letter-spacing: -0.06em;
  }
  &__current .weather-icon,
  &__placeholder {
    width: 64px;
    height: 64px;
  }
  &__condition {
    margin-top: 4px;
    font-size: 14px;
  }
  &__range {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 8px;
    color: #e3efff;
    font-size: 12px;
  }
  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 44px;
    padding: 4px 12px 4px 20px;
    border-top: 1px solid #ffffff1f;
  }
  &__footer p {
    min-width: 0;
    color: #e3efff;
    font-size: 12px;
    line-height: 1.6;
  }
  &__refresh {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: transparent;
  }
  &__refresh:hover:not(:disabled) {
    background: #ffffff1a;
  }
  &__refresh:disabled {
    opacity: 0.5;
    cursor: wait;
  }
  &__refresh svg {
    width: 16px;
    height: 16px;
  }
}
@media (max-width: 640px), (max-height: 560px) {
  .desktop-weather {
    top: auto;
    right: 16px;
    bottom: 16px;
    width: min(280px, calc(100% - var(--desktop-inset-left) - 32px));
  }
  .desktop-weather__details {
    padding: 14px 18px 12px;
  }
  .desktop-weather__current {
    margin-top: 0;
  }
  .desktop-weather__current strong {
    font-size: 42px;
  }
  .desktop-weather__current .weather-icon,
  .desktop-weather__placeholder {
    width: 48px;
    height: 48px;
  }
  .desktop-weather__condition {
    position: absolute;
    top: 58px;
    left: 84px;
    max-width: calc(100% - 150px);
    font-size: 13px;
  }
  .desktop-weather__range {
    margin-top: 4px;
  }
}
</style>
