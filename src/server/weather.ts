import type {
  WeatherApiResponse,
  WeatherCity,
  WeatherConditions,
  WeatherForecast,
  WeatherGeocodingResponse,
} from '@/tsInterface/index'

const numberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

async function request<T>(url: URL, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(15000)
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (!response.ok)
    throw new Error(
      response.status === 429 ? '查询过于频繁，请稍后重试' : '天气服务暂时不可用，请稍后重试',
    )
  return response.json()
}

export async function searchWeatherCities(
  query: string,
  signal?: AbortSignal,
): Promise<WeatherCity[]> {
  const keyword = query.trim()
  if (keyword.length < 2) return []
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({
    name: keyword,
    count: '8',
    language: 'zh',
    format: 'json',
  }).toString()
  const data = await request<WeatherGeocodingResponse>(url, signal)
  return (data.results ?? [])
    .filter((city) => Number.isFinite(city.latitude) && Number.isFinite(city.longitude))
    .map((city) => ({
      id: String(city.id),
      name: city.name,
      region: [...new Set([city.admin1, city.country].filter(Boolean))].join(' · '),
      latitude: city.latitude,
      longitude: city.longitude,
    }))
}

export function normalizeForecast(data: WeatherApiResponse): WeatherForecast {
  const current = data.current
  if (
    !current ||
    numberOrNull(current.temperature_2m) === null ||
    numberOrNull(current.weather_code) === null ||
    typeof current.time !== 'string' ||
    !Array.isArray(data.hourly?.time) ||
    !data.hourly.time.length ||
    !Array.isArray(data.daily?.time) ||
    !data.daily.time.length
  ) {
    throw new Error('天气数据不完整，请重试')
  }
  // Open-Meteo timestamps are local to the requested city, independent of the browser timezone.
  const currentHour = `${current.time.slice(0, 13)}:00`
  const start = data.hourly.time.findIndex((time) => time >= currentHour)
  return {
    timezone: data.timezone,
    current: {
      time: current.time,
      temperature: current.temperature_2m,
      code: current.weather_code,
      isDay: current.is_day === 1,
      apparent: numberOrNull(current.apparent_temperature),
      humidity: numberOrNull(current.relative_humidity_2m),
      wind: numberOrNull(current.wind_speed_10m),
      windDirection: numberOrNull(current.wind_direction_10m),
      pressure: numberOrNull(current.surface_pressure),
      precipitation: numberOrNull(current.precipitation),
    },
    hourly: (start < 0 ? [] : data.hourly.time.slice(start, start + 24)).map((time, offset) => {
      const i = start + offset
      return {
        time,
        temperature: numberOrNull(data.hourly.temperature_2m?.[i]),
        code: numberOrNull(data.hourly.weather_code?.[i]),
        isDay: data.hourly.is_day?.[i] === 1,
        precipitation: numberOrNull(data.hourly.precipitation_probability?.[i]),
      }
    }),
    daily: data.daily.time.slice(0, 10).map((date, i) => ({
      date,
      code: numberOrNull(data.daily.weather_code?.[i]),
      high: numberOrNull(data.daily.temperature_2m_max?.[i]),
      low: numberOrNull(data.daily.temperature_2m_min?.[i]),
      sunrise: data.daily.sunrise?.[i] ?? null,
      sunset: data.daily.sunset?.[i] ?? null,
      uv: numberOrNull(data.daily.uv_index_max?.[i]),
      precipitation: numberOrNull(data.daily.precipitation_probability_max?.[i]),
    })),
  }
}

export async function getWeather(
  city: WeatherCity,
  signal?: AbortSignal,
): Promise<WeatherForecast> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure',
    hourly: 'temperature_2m,weather_code,is_day,precipitation_probability',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '10',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
  }).toString()
  return normalizeForecast(await request<WeatherApiResponse>(url, signal))
}

export function weatherConditions(code: number | null, isDay = true): WeatherConditions {
  if (code === 0) return { label: isDay ? '晴' : '晴朗', kind: 'clear' }
  if (code === 1 || code === 2)
    return { label: code === 1 ? '大部晴朗' : '多云', kind: 'partly-cloudy' }
  if (code === 3) return { label: '阴', kind: 'cloudy' }
  if (code === 45 || code === 48) return { label: code === 48 ? '雾凇' : '雾', kind: 'fog' }
  if (code !== null && [51, 53, 55, 56, 57].includes(code)) return { label: '毛毛雨', kind: 'rain' }
  if (code !== null && [61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return {
      label: [65, 67, 82].includes(code) ? '大雨' : [61, 80].includes(code) ? '小雨' : '雨',
      kind: 'rain',
    }
  }
  if (code !== null && [71, 73, 75, 77, 85, 86].includes(code)) return { label: '雪', kind: 'snow' }
  if (code !== null && [95, 96, 99].includes(code))
    return { label: code === 95 ? '雷雨' : '雷雨伴冰雹', kind: 'storm' }
  return { label: '天气未知', kind: 'unknown' }
}

export function temperature(value: number | null | undefined) {
  return value == null ? '—' : `${Math.round(value)}°`
}

export function weekday(date: string) {
  return new Intl.DateTimeFormat('zh-CN', { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(`${date}T12:00:00Z`),
  )
}

export function windDirection(degrees: number | null) {
  if (degrees === null) return '—'
  return (
    ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][Math.round(degrees / 45) % 8] ?? '—'
  )
}
