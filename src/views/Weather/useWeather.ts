import { computed, onBeforeUnmount, ref, toValue, watch } from 'vue'
import type { InjectionKey, MaybeRefOrGetter } from 'vue'
import type { WeatherCity, WeatherForecast } from '@/tsInterface/index'
import { getWeather, searchWeatherCities } from '@/server/weather'

const storageKey = 'mix-os-weather-v1'
const defaultCities: WeatherCity[] = [
  { id: '1816670', name: '北京', region: '中国', latitude: 39.9075, longitude: 116.3972 },
  { id: '1796236', name: '上海', region: '中国', latitude: 31.2222, longitude: 121.4581 },
  { id: '1809858', name: '广州', region: '广东 · 中国', latitude: 23.1167, longitude: 113.25 },
]

function restoreCities(): { cities: WeatherCity[]; selectedId?: string; desktopEnabled?: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (Array.isArray(saved?.cities)) {
      const cities = saved.cities
        .filter(
          (city: WeatherCity) =>
            city &&
            typeof city.id === 'string' &&
            typeof city.name === 'string' &&
            typeof city.region === 'string' &&
            Number.isFinite(city.latitude) &&
            Math.abs(city.latitude) <= 90 &&
            Number.isFinite(city.longitude) &&
            Math.abs(city.longitude) <= 180,
        )
        .slice(0, 12)
      if (cities.length)
        return {
          cities,
          selectedId: saved.selectedId,
          desktopEnabled: saved.desktopEnabled === true,
        }
    }
  } catch {
    /* Storage may be disabled or contain an older format. */
  }
  return { cities: defaultCities }
}

function requestError(cause: unknown) {
  if (cause instanceof Error && cause.name === 'TimeoutError') return '请求超时，请检查网络后重试'
  if (cause instanceof TypeError) return '无法连接 Open-Meteo，请检查网络后重试'
  return cause instanceof Error ? cause.message : '天气加载失败，请重试'
}

export const weatherKey: InjectionKey<ReturnType<typeof useWeather>> = Symbol('weather')

export function useWeather(appActive: MaybeRefOrGetter<boolean> = true) {
  const saved = restoreCities()
  const cities = ref<WeatherCity[]>(saved.cities)
  const selected = ref<WeatherCity>(
    saved.cities.find((city) => city.id === saved.selectedId) ?? saved.cities[0]!,
  )
  const desktopEnabled = ref(saved.desktopEnabled === true)
  const active = computed(() => desktopEnabled.value || toValue(appActive))
  const forecast = ref<WeatherForecast | null>(null)
  const loading = ref(false)
  const error = ref('')
  const query = ref('')
  const results = ref<WeatherCity[]>([])
  const searching = ref(false)
  const searchError = ref('')
  const locating = ref(false)
  const locationError = ref('')
  let weatherController: AbortController | undefined
  let searchController: AbortController | undefined
  let searchTimer: ReturnType<typeof setTimeout> | undefined
  let locationVersion = 0
  let disposed = false

  async function load() {
    if (disposed || !active.value) return
    weatherController?.abort()
    const controller = new AbortController()
    weatherController = controller
    loading.value = true
    error.value = ''
    try {
      const data = await getWeather(selected.value, controller.signal)
      if (!controller.signal.aborted) forecast.value = data
    } catch (cause) {
      if (!controller.signal.aborted) error.value = requestError(cause)
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }

  function selectCity(city: WeatherCity) {
    locationVersion++
    locating.value = false
    locationError.value = ''
    query.value = ''
    if (city.id !== 'current-location' && !cities.value.some((item) => item.id === city.id)) {
      cities.value = [...cities.value, city].slice(-12)
    }
    if (
      selected.value.id === city.id &&
      selected.value.latitude === city.latitude &&
      selected.value.longitude === city.longitude
    )
      return
    forecast.value = null
    selected.value = city
  }

  function locate() {
    if (locating.value) return
    locationError.value = ''
    if (!navigator.geolocation) {
      locationError.value = '当前浏览器不支持定位，请搜索城市'
      return
    }
    const version = ++locationVersion
    locating.value = true
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (version !== locationVersion) return
        selectCity({
          id: 'current-location',
          name: '我的位置',
          region: `${coords.latitude.toFixed(2)}°, ${coords.longitude.toFixed(2)}°`,
          latitude: coords.latitude,
          longitude: coords.longitude,
        })
      },
      (cause) => {
        if (version !== locationVersion) return
        locating.value = false
        locationError.value =
          cause.code === 1
            ? '定位权限被拒绝，请允许定位或搜索城市'
            : cause.code === 3
              ? '定位超时，请重试或搜索城市'
              : '暂时无法获取位置，请搜索城市'
      },
      { timeout: 10000, maximumAge: 300000 },
    )
  }

  watch(selected, () => void load())
  watch([cities, selected, desktopEnabled], () => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          cities: cities.value,
          selectedId: selected.value.id,
          desktopEnabled: desktopEnabled.value,
        }),
      )
    } catch {
      /* Weather remains usable without persistent storage. */
    }
  })
  watch(
    query,
    (value) => {
      clearTimeout(searchTimer)
      searchController?.abort()
      results.value = []
      searchError.value = ''
      searching.value = false
      if (value.trim().length < 2) return
      const controller = new AbortController()
      searchController = controller
      searching.value = true
      searchTimer = setTimeout(async () => {
        try {
          const data = await searchWeatherCities(value, controller.signal)
          if (!controller.signal.aborted) results.value = data
        } catch (cause) {
          if (!controller.signal.aborted) searchError.value = requestError(cause)
        } finally {
          if (!controller.signal.aborted) searching.value = false
        }
      }, 350)
    },
    { flush: 'sync' },
  )
  // The desktop and app share one request and one refresh timer, even when both are visible.
  watch(
    active,
    (enabled, _previous, onCleanup) => {
      if (!enabled) {
        locationVersion++
        locating.value = false
        query.value = ''
        return
      }
      void load()
      const timer = setInterval(
        () => {
          if (
            !loading.value &&
            (typeof document === 'undefined' || document.visibilityState !== 'hidden')
          )
            void load()
        },
        15 * 60 * 1000,
      )
      onCleanup(() => {
        clearInterval(timer)
        weatherController?.abort()
        loading.value = false
      })
    },
    { immediate: true },
  )
  onBeforeUnmount(() => {
    disposed = true
    locationVersion++
    weatherController?.abort()
    searchController?.abort()
    clearTimeout(searchTimer)
  })

  return {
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
  }
}
