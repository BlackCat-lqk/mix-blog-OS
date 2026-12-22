export function aboutDocument(revision = 1) {
  return {
    revision,
    updatedAt: '2026-12-22T00:00:00.000Z',
    content: {
      profile: {
        name: '测试作者',
        bio: '这是测试简介',
        location: '测试城市',
        status: '记录日常',
        coverUrl: '/about/profile-cover.webp',
        coverAlt: '封面说明',
      },
      intro: {
        eyebrow: 'ABOUT',
        title: '关于这里',
        highlight: '日常与灵感',
        description: '由服务端维护的纯文本。',
      },
      site: {
        name: 'MIX OS',
        startDate: '2025-01-01',
        anniversaryDate: '2035-01-01',
        promise: '长期的约定。',
      },
      labels: {
        story: '介绍',
        wishes: '心愿',
        photos: '影像',
        timeline: '记录',
        commitment: '约定',
      },
      wishes: ['认真生活'],
      photos: [
        { id: 'one', src: '/about/mirror.webp', alt: '第一张照片', caption: '第一张' },
        { id: 'two', src: '/about/snow.webp', alt: '第二张照片', caption: '第二张' },
      ],
      timeline: [{ id: 'first', title: '开始', date: '2025-01-01', description: '第一条记录。' }],
    },
  }
}
