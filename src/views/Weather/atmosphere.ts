import { weatherConditions } from '@/server/weather'

/** Map current WMO conditions to decorative effects; missing data stays neutral. */
export function weatherAtmosphere(code: number | null, isDay = true) {
  const { kind } = weatherConditions(code, isDay)
  const frozen = code !== null && [56, 57, 66, 67].includes(code)
  const hail = code === 96 || code === 99
  const heavy = code !== null && [65, 67, 75, 82, 86, 95, 96, 99].includes(code)
  const precipitation = hail
    ? 'hail'
    : frozen
      ? 'ice'
      : kind === 'snow'
        ? 'snow'
        : kind === 'rain' || kind === 'storm'
          ? 'rain'
          : 'none'
  return {
    kind,
    night: !isDay,
    luminary: ['clear', 'partly-cloudy'].includes(kind) ? (isDay ? 'sun' : 'moon') : null,
    stars: !isDay && ['clear', 'partly-cloudy'].includes(kind),
    clouds:
      kind === 'clear' || kind === 'fog'
        ? 0
        : kind === 'partly-cloudy' || kind === 'snow'
          ? 3
          : kind === 'unknown'
            ? 2
            : 5,
    precipitation,
    particles: precipitation === 'none' ? 0 : heavy ? 48 : 28,
    heavy,
    fog: kind === 'fog',
    frost: kind === 'snow' || frozen || hail,
    lightning: kind === 'storm',
  }
}
