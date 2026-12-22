import type { TVMovie } from '@/tsInterface/index'

export const sampleMovies: TVMovie[] = [
  {
    id: 'sintel-trailer',
    title: '辛特尔',
    originalTitle: 'SINTEL',
    tagline: '一场寻找，越过世界的边界。',
    description:
      '一位年轻的旅者，为寻找失散的小龙踏上未知旅途。走进 Blender 开放电影项目创造的奇幻世界，观看《Sintel》官方预告片。',
    genre: '奇幻冒险',
    year: '2010',
    creator: 'Blender Foundation',
    poster: 'https://media.w3.org/2010/05/sintel/poster.png',
    url: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    source: 'sample',
    creditUrl: 'https://durian.blender.org/',
  },
  {
    id: 'bunny-trailer',
    title: '大雄兔',
    originalTitle: 'BIG BUCK BUNNY',
    tagline: '小小森林，大大奇遇。',
    description:
      '一只温柔的大兔子，三个调皮的森林邻居，以及一场意料之外的反击。观看 Blender 开放动画短片《Big Buck Bunny》官方预告片。',
    genre: '动画喜剧',
    year: '2008',
    creator: 'Blender Foundation',
    poster: 'https://media.w3.org/2010/05/bunny/poster.png',
    url: 'https://media.w3.org/2010/05/bunny/trailer.mp4',
    source: 'sample',
    creditUrl: 'https://peach.blender.org/',
  },
]
