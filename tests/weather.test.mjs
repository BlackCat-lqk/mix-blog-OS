import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as Vue from 'vue'

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
function load(source, imports = {}) {
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require, module, exports) {\n${output}\n})`)(
    (name) => {
      if (!(name in imports)) throw new Error(`Unexpected import: ${name}`)
      return imports[name]
    }, module, module.exports,
  )
  return module.exports
}
const weather = load(read('src/server/weather.ts'))
const city = { id: 'beijing', name: '北京', region: '中国', latitude: 39.9, longitude: 116.4 }
const fixture = () => ({
  timezone: 'Pacific/Auckland',
  current: { time: '2026-12-17T00:15', temperature_2m: 17.4, weather_code: 0, is_day: 0,
    relative_humidity_2m: 60, wind_speed_10m: 0, precipitation: 0 },
  hourly: {
    time: ['2026-12-16T23:00', ...Array.from({ length: 30 }, (_, i) => `2026-12-${17 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`)],
    temperature_2m: [15, null, 0, 18], weather_code: [0, 0, 61, 3], is_day: [0, 0, 0, 1],
    precipitation_probability: [0, 0, 80, null],
  },
  daily: {
    time: ['2026-12-17', '2026-12-18'], weather_code: [0, 61],
    temperature_2m_max: [20, null], temperature_2m_min: [0, -3],
    sunrise: ['2026-12-17T05:40', null], sunset: ['2026-12-17T20:30', null],
    uv_index_max: [8, null], precipitation_probability_max: [0, 80],
  },
})

test('预报按城市当地时间跨日取未来 24 小时，保留零值并区分缺失数据', () => {
  const data = weather.normalizeForecast(fixture())
  assert.equal(data.hourly.length, 24)
  assert.equal(data.hourly[0].time, '2026-12-17T00:00')
  assert.equal(data.hourly[0].temperature, null)
  assert.equal(data.hourly[1].temperature, 0)
  assert.equal(data.hourly[1].precipitation, 80)
  assert.equal(data.current.isDay, false)
  assert.equal(data.current.wind, 0)
  assert.equal(data.current.apparent, null)
  assert.equal(data.daily[0].low, 0)
  assert.equal(data.daily[1].high, null)
  assert.equal(data.daily[1].sunrise, null)
  assert.equal(weather.temperature(null), '—')
  assert.equal(weather.temperature(0), '0°')
  assert.equal(weather.weekday('2026-12-17'), '周四')
})

test('缺失实时天气或预报会报错，过期小时列表不会回退到午夜数据', () => {
  assert.throws(() => weather.normalizeForecast({}), /不完整/)
  const data = fixture()
  data.current.temperature_2m = null
  assert.throws(() => weather.normalizeForecast(data), /不完整/)
  data.current.temperature_2m = 12
  data.current.time = '2027-01-01T12:00'
  assert.deepEqual(weather.normalizeForecast(data).hourly, [])
})

test('覆盖 Open-Meteo WMO 晴、多云、雾、雨、雪和雷暴代码及未知值', () => {
  const groups = { clear: [0], 'partly-cloudy': [1, 2], cloudy: [3], fog: [45, 48],
    rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82],
    snow: [71, 73, 75, 77, 85, 86], storm: [95, 96, 99], unknown: [null, 999] }
  for (const [kind, codes] of Object.entries(groups)) {
    for (const code of codes) assert.equal(weather.weatherConditions(code).kind, kind)
  }
  assert.equal(weather.windDirection(359), '北')
  assert.equal(weather.windDirection(90), '东')
  assert.equal(weather.windDirection(null), '—')
})

test('天气 API 请求显式使用摄氏度、km/h、十日预报及自动时区，并传递取消信号', async (t) => {
  const controller = new AbortController()
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, 'https://api.open-meteo.com')
    assert.equal(url.searchParams.get('latitude'), '39.9')
    assert.equal(url.searchParams.get('forecast_days'), '10')
    assert.equal(url.searchParams.get('temperature_unit'), 'celsius')
    assert.equal(url.searchParams.get('wind_speed_unit'), 'kmh')
    assert.equal(url.searchParams.get('timezone'), 'auto')
    controller.abort()
    assert.equal(options.signal.aborted, true)
    return { ok: true, json: async () => fixture() }
  })
  assert.equal((await weather.getWeather(city, controller.signal)).daily.length, 2)
})

test('城市查询支持中文编码和空结果，服务限流明确报错', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url.searchParams.get('name'), '北京')
    assert.equal(url.searchParams.get('language'), 'zh')
    return { ok: true, json: async () => ({ results: [{ ...city, id: 1, admin1: '北京', country: '中国' }] }) }
  })
  assert.equal((await weather.searchWeatherCities(' 北京 '))[0].region, '北京 · 中国')
  assert.deepEqual(await weather.searchWeatherCities('北'), [])
  assert.equal(fetch.mock.callCount(), 1)
  fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => ({}) }))
  assert.deepEqual(await weather.searchWeatherCities('不存在'), [])
  fetch.mock.mockImplementation(async () => ({ ok: false, status: 429 }))
  await assert.rejects(weather.getWeather(city), /过于频繁/)
})

const pending = () => {
  let resolve, reject
  const promise = new Promise((a, b) => { resolve = a; reject = b })
  return { promise, resolve, reject }
}
const tick = async () => {
  for (let i = 0; i < 5; i++) { await Promise.resolve(); await Vue.nextTick() }
}
function mountWeather(t, getWeather, searchWeatherCities = async () => [], options = {}) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let disk = options.saved ?? null
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => disk, setItem(_key, value) { disk = value } } })
  const { useWeather } = load(read('src/views/Weather/useWeather.ts'), {
    vue: Vue, '@/server/weather': { getWeather, searchWeatherCities },
  })
  let state
  const renderer = Vue.createRenderer({ createComment: () => ({}), insert() {}, remove() {}, parentNode: () => null, nextSibling: () => null })
  const app = renderer.createApp({ setup() { state = useWeather(options.active); return () => null } })
  app.mount({})
  t.after(() => {
    app.unmount()
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return { state, app, disk: () => disk }
}

test('桌面天气默认关闭，不打开应用不请求；启用后关闭应用仍保留数据，禁用后停止请求', async t => {
  const active = Vue.ref(false)
  const requests = []
  const { state, disk } = mountWeather(t, (city, signal) => {
    const request = { ...pending(), city, signal }
    requests.push(request)
    return request.promise
  }, undefined, { active })
  assert.equal(state.desktopEnabled.value, false)
  assert.equal(requests.length, 0)
  active.value = true
  await tick()
  assert.equal(requests.length, 1)
  requests[0].resolve({ city: '北京' })
  await tick()
  state.desktopEnabled.value = true
  await tick()
  active.value = false
  await tick()
  assert.equal(requests.length, 1)
  assert.equal(state.forecast.value.city, '北京')
  assert.equal(JSON.parse(disk()).desktopEnabled, true)
  const refresh = state.load()
  state.desktopEnabled.value = false
  await tick()
  assert.equal(requests[1].signal.aborted, true)
  requests[1].resolve({ city: '过期响应' })
  await refresh
  assert.equal(state.forecast.value.city, '北京')
  await state.load()
  assert.equal(requests.length, 2)
  assert.equal(JSON.parse(disk()).desktopEnabled, false)
})

test('刷新恢复桌面开关与所选城市，切换城市时清空旧天气并忽略迟到结果', async t => {
  const requests = []
  const shanghai = { ...city, id: 'shanghai', name: '上海', latitude: 31.2, longitude: 121.5 }
  const { state } = mountWeather(t, (city, signal) => {
    const request = { ...pending(), city, signal }
    requests.push(request)
    return request.promise
  }, undefined, { active: false, saved: JSON.stringify({ cities: [city, shanghai], selectedId: shanghai.id, desktopEnabled: true }) })
  assert.equal(state.desktopEnabled.value, true)
  assert.equal(requests[0].city.name, '上海')
  requests[0].resolve({ city: '上海' })
  await tick()
  const refresh = state.load()
  state.selectCity(city)
  assert.equal(state.forecast.value, null)
  await tick()
  assert.equal(requests[1].signal.aborted, true)
  requests[2].resolve({ city: '北京' })
  requests[1].resolve({ city: '上海' })
  await refresh
  await tick()
  assert.equal(state.forecast.value.city, '北京')
})

test('桌面天气每15分钟更新，停用或卸载释放定时器，更新失败保留上次天气', async t => {
  const timers = new Map()
  t.mock.method(globalThis, 'setInterval', (callback, delay) => {
    const id = Symbol()
    timers.set(id, { callback, delay })
    return id
  })
  t.mock.method(globalThis, 'clearInterval', id => timers.delete(id))
  let fail = false
  let calls = 0
  const { state, app } = mountWeather(t, async () => {
    calls++
    if (fail) throw new Error('服务离线')
    return { city: '北京' }
  }, undefined, { active: false })
  state.desktopEnabled.value = true
  await tick()
  assert.equal(timers.size, 1)
  const timer = [...timers.values()][0]
  assert.equal(timer.delay, 15 * 60 * 1000)
  fail = true
  timer.callback()
  await tick()
  assert.equal(calls, 2)
  assert.equal(state.error.value, '服务离线')
  assert.equal(state.forecast.value.city, '北京')
  state.desktopEnabled.value = false
  await tick()
  assert.equal(timers.size, 0)
  state.desktopEnabled.value = true
  await tick()
  app.unmount()
  assert.equal(timers.size, 0)
})

test('快速切换城市取消旧请求，迟到响应不能覆盖新城市；刷新失败保留上次天气', async (t) => {
  const requests = []
  const { state } = mountWeather(t, (city, signal) => {
    const request = { ...pending(), city, signal }
    requests.push(request)
    return request.promise
  })
  state.selectCity(state.cities.value[1])
  await tick()
  assert.equal(requests[0].signal.aborted, true)
  requests[1].resolve({ city: '上海' })
  await tick()
  requests[0].resolve({ city: '北京' })
  await tick()
  assert.equal(state.forecast.value.city, '上海')
  const refresh = state.load()
  requests[2].reject(new Error('服务离线'))
  await refresh
  assert.equal(state.error.value, '服务离线')
  assert.equal(state.forecast.value.city, '上海')
})

test('搜索清空和关闭应用时取消请求与定位回调，防止状态被迟到结果修改', async (t) => {
  const search = pending()
  let searchSignal, weatherSignal
  const { state, app } = mountWeather(t, (_city, signal) => { weatherSignal = signal; return new Promise(() => {}) },
    (_query, signal) => { searchSignal = signal; return search.promise })
  state.query.value = '上海'
  await new Promise((resolve) => setTimeout(resolve, 400))
  state.query.value = ''
  assert.equal(searchSignal.aborted, true)
  search.resolve([city])
  await tick()
  assert.deepEqual(state.results.value, [])
  assert.equal(state.searching.value, false)

  let onLocation
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { geolocation: { getCurrentPosition(success) { onLocation = success } } } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'navigator', previous)
    else delete globalThis.navigator
  })
  state.locate()
  state.selectCity(state.cities.value[1])
  onLocation({ coords: { latitude: 1, longitude: 2 } })
  assert.equal(state.selected.value.name, '上海')
  await tick()
  app.unmount()
  assert.equal(weatherSignal.aborted, true)
})
