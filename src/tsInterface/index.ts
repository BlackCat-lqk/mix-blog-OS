/**
 * @description: ts接口类封装
 */
import type { Component } from 'vue'

export type ThemeMode = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

export type ErrorStatusCode = 403 | 404 | 500

export interface UserInfo {
  isLogin: boolean
  _id: string
  userName: string
  email: string
  desc: string
  avatar: string
  sex: string
  birthday: string | null
  role: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface UserData {
  token: string
  user: UserInfo
}

export interface AppItem {
  zhName?: string
  enName: string
  title?: string
  icon?: string
  component: Component
  requiresAuth?: boolean
  requiresAdmin?: boolean
}

export type ManagedUser = Omit<UserInfo, 'isLogin'>

export interface UserListQuery {
  page: number
  pageSize: number
  keyword: string
  status: string
}

export interface UserListData {
  list: ManagedUser[]
  total: number
}

export interface ManagedUserInput {
  userName: string
  email: string
  password?: string
  role: string
  status: string
  desc: string
}

export interface ApiResult<T> {
  data: { code: number; message?: string; data: T }
}

export interface DesktopWindow {
  id: string
  minimized: boolean
  zIndex: number
}

export interface SidebarApp {
  id: string
  name: string
  icon?: string
  minimized: boolean
}

export interface WindowSidebarItem {
  id: string
  name: string
  icon: string
}

export interface WindowBounds {
  left: number
  top: number
  width: number
  height: number
}

export interface AppWindowProps {
  title?: string
  icon?: string
  minimizeTarget?: () => WindowBounds | undefined
  visible?: boolean
}

export interface TVMovie {
  id: string
  title: string
  originalTitle: string
  tagline: string
  description: string
  genre: string
  year: string
  creator: string
  poster: string
  url: string
  source: 'sample' | 'local'
  creditUrl?: string
}

export interface TVProgress {
  time: number
  duration: number
  updatedAt: number
  completed: boolean
}

export interface TVSavedState {
  watchlist: string[]
  progress: Record<string, TVProgress>
}

export type BooksSection = 'online' | 'read-now' | 'library' | 'want' | 'finished'

export type TranslationLanguage = 'zh-CN' | 'en'

export interface BookTranslation {
  text: string
  source: TranslationLanguage
  target: TranslationLanguage
}

export interface MyMemoryTranslationResponse {
  responseStatus?: number | string
  responseDetails?: string
  quotaFinished?: boolean
  responseData?: { translatedText?: string }
}

export interface Book {
  id: string
  title: string
  author: string
  subtitle: string
  category: string
  palette: string
  motif: string
  text: string
  source: 'online' | 'local'
  remoteId?: string
  url?: string
  coverUrl?: string
  revision?: string
  imageKey?: string
  pageCount?: number
  format?: 'txt' | 'mobi'
  chapters?: { title: string; start: number }[]
  images?: { id: string; alt: string }[]
  coverImage?: string
  page: number
  started: boolean
  want: boolean
  finished: boolean
  addedAt: number
  lastRead: number
}

export interface MobiParsedContent {
  title: string
  author: string
  sections: { title: string; html: string }[]
  images?: { id: string; blob: Blob }[]
  coverImage?: string
}

export type MobiWorkerResponse = { result: MobiParsedContent } | { error: string }

export interface WeatherCity {
  id: string
  name: string
  region: string
  latitude: number
  longitude: number
}

export type WeatherKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'unknown'

export interface WeatherConditions {
  label: string
  kind: WeatherKind
}

export interface WeatherHour {
  time: string
  temperature: number | null
  code: number | null
  isDay: boolean
  precipitation: number | null
}

export interface WeatherDay {
  date: string
  code: number | null
  high: number | null
  low: number | null
  sunrise: string | null
  sunset: string | null
  uv: number | null
  precipitation: number | null
}

export interface WeatherForecast {
  timezone: string
  current: {
    time: string
    temperature: number
    code: number
    isDay: boolean
    apparent: number | null
    humidity: number | null
    wind: number | null
    windDirection: number | null
    pressure: number | null
    precipitation: number | null
  }
  hourly: WeatherHour[]
  daily: WeatherDay[]
}

export interface WeatherGeocodingResponse {
  results?: {
    id: number
    name: string
    admin1?: string
    country?: string
    latitude: number
    longitude: number
  }[]
}

export interface WeatherApiResponse {
  timezone: string
  current: {
    time: string
    temperature_2m: number
    weather_code: number
    is_day: number
    apparent_temperature: number | null
    relative_humidity_2m: number | null
    wind_speed_10m: number | null
    wind_direction_10m: number | null
    surface_pressure: number | null
    precipitation: number | null
  }
  hourly: {
    time: string[]
    temperature_2m: (number | null)[]
    weather_code: (number | null)[]
    is_day: (number | null)[]
    precipitation_probability: (number | null)[]
  }
  daily: {
    time: string[]
    weather_code: (number | null)[]
    temperature_2m_max: (number | null)[]
    temperature_2m_min: (number | null)[]
    sunrise: (string | null)[]
    sunset: (string | null)[]
    uv_index_max: (number | null)[]
    precipitation_probability_max: (number | null)[]
  }
}

export interface SettingsNavigation {
  section: string
}

export interface NavigationSite {
  id: string
  title: string
  description: string
  url: string
  icon: string
}

export interface NavigationSubcategory {
  id: string
  title: string
  sites: NavigationSite[]
}

export interface NavigationCategory {
  id: string
  title: string
  children: NavigationSubcategory[]
}

export interface GalleryAlbum {
  id: string
  name: string
  thumbnail: string
}

export interface GalleryMedia {
  id: string
  albumId: string
  title: string
  type: 'image' | 'video'
  src: string
  thumbnail: string
}

export interface AboutTimelineEntry {
  id: string
  title: string
  date?: string
  description: string
}

export interface AboutPhoto {
  id: string
  src: string
  alt: string
  caption: string
}

export interface AboutContent {
  profile: {
    name: string
    bio: string
    location: string
    status: string
    coverUrl: string
    coverAlt: string
  }
  intro: { eyebrow: string; title: string; highlight: string; description: string }
  site: { name: string; startDate: string; anniversaryDate: string; promise: string }
  labels: { story: string; wishes: string; photos: string; timeline: string; commitment: string }
  wishes: string[]
  photos: AboutPhoto[]
  timeline: AboutTimelineEntry[]
}

export interface AboutDocument {
  content: AboutContent
  revision: number
  updatedAt: string
}

export interface WallpaperData {
  current: string
  history: string[]
  bingEnabled?: boolean
  previousWallpaper?: string
}

export interface BingWallpaperResponse {
  images?: { url?: string }[]
}

export interface FileUploadEmits {
  (e: 'file-selected', file: File): void
}

export type MusicSource = 'local' | 'online'
export type MusicPlayMode = 'loop' | 'single' | 'shuffle'

export interface MusicLyricLine {
  time: number
  text: string
}

export interface MusicLyrics {
  lines: MusicLyricLine[]
  text: string
}

export interface MusicTrack {
  id: string
  source: MusicSource
  fileKey?: string
  fileName: string
  title: string
  artist: string
  url: string
  coverUrl?: string
  lyrics: MusicLyrics
  duration: number
  lyricsUrl?: string
}

export interface ContentRecord {
  [key: string]: string | number | null
  id: string
  description: string
  status: 'active' | 'disabled'
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface OnlineMusic extends ContentRecord {
  title: string
  artist: string
  album: string
  url: string
  coverUrl: string
  lyricsUrl: string
  duration: number
  fileName: string
  source: 'online'
}

export interface ManagedAlbum extends ContentRecord, GalleryAlbum {}
export interface ManagedMedia extends ContentRecord, GalleryMedia {}
export interface ManagedCategory extends ContentRecord {
  title: string
  parentId: string | null
}
export interface ManagedSite extends ContentRecord, NavigationSite {
  categoryId: string
}

export interface OnlineBook extends ContentRecord {
  title: string
  author: string
  category: string
  url: string
  coverUrl: string
  format: 'txt' | 'mobi'
}

export interface ContentByResource {
  books: OnlineBook
  music: OnlineMusic
  'gallery/albums': ManagedAlbum
  'gallery/media': ManagedMedia
  'navigation/categories': ManagedCategory
  'navigation/sites': ManagedSite
}
export type ContentResource = keyof ContentByResource
export interface ContentQuery {
  page: number
  pageSize: number
  keyword: string
  status?: string
  albumId?: string
  type?: string
  parentId?: string
  categoryId?: string
}
export interface ContentPage<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
export interface ContentOption {
  value: string
  label: string
}
export interface ContentField {
  key: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'url' | 'select' | 'asset'
  required?: boolean
  maxLength?: number
  min?: number
  max?: number
  step?: number
  options?: ContentOption[]
  relation?: 'albums' | 'parents' | 'subcategories'
  fileField?: string
  accept?: string
  fileLimit?: number
}
export interface ContentManagerConfig {
  title: string
  label: string
  fields: ContentField[]
}

export interface LanguageTerm {
  id: string
  en: string
  zh: string
  ipa: string
  example: string
  translation: string
}

export interface LanguageLesson {
  id: string
  title: string
  subtitle: string
  tip: string
  terms: LanguageTerm[]
}

export interface LanguageUnit {
  id: string
  title: string
  description: string
  icon: string
  lessons: LanguageLesson[]
}

export interface LanguageChapter {
  id: string
  title: string
  level: LanguageReadingLevel
  minScore: number
  maxScore: number
  subtitle: string
  outcome: string
  units: LanguageUnit[]
}

export interface LanguageVocabularyBlock {
  id: string
  title: string
  lessonTitles: [string, string]
  tip: string
  rows: string
}

export interface LanguageReview {
  due: number
  interval: number
  mistakes: number
}

export interface LanguageProgress {
  version: 1
  goal: number
  weeklyDays: number
  checkpoints: string[]
  dailyPlan?: { revision: 2; date: string; goal: number; tasks: LanguageDailyTask[] }
  completed: string[]
  bookmarks: string[]
  reviews: Record<string, LanguageReview>
  days: Record<string, { xp: number; lessons: number; reviews: number }>
}

export interface LanguageDailyTask {
  id: string
  kind: 'lesson' | 'review' | 'checkpoint' | 'practice'
  title: string
  detail: string
  minutes: number
  done: boolean
  locked: boolean
  target: string
  baseline: number
}

export interface LanguageQuestion {
  id: string
  termId: string
  type: 'meaning' | 'listen' | 'typing'
  options: string[]
  answer: string
}

export interface LanguageSessionResult {
  incorrect: string[]
  correct: number
  total: number
}

export type LanguageReadingLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export interface LanguageArticle {
  id: string
  series: string
  level: LanguageReadingLevel
  title: string
  subtitle: string
  topic: string
  summary: string
  paragraphs: { en: string; zh: string }[]
  vocabulary: { en: string; zh: string; note: string }[]
  questions: { prompt: string; options: string[]; answer: number; explanation: string }[]
}

export interface LanguageReadingState {
  version: 1
  level: LanguageReadingLevel
  fontSize: number
  bilingual: boolean
  bookmarks: string[]
  records: Record<string, { paragraph: number; completed: boolean; updatedAt: number }>
}
