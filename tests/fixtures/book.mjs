const book = {
  id: 'local-test',
  title: '原创测试图书',
  author: '测试作者',
  subtitle: '',
  category: '测试',
  palette: 'sage',
  motif: 'leaf',
  text: '测试正文。',
  source: 'local',
  page: 0,
  started: false,
  want: false,
  finished: false,
  addedAt: 1,
  lastRead: 0,
}
export const testBooks = [{ ...book }, { ...book, id: 'local-second', title: '第二本测试图书' }]
