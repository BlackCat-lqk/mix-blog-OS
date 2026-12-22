const databaseName = 'mix-os-book-images'
const storeName = 'books'
let database: Promise<IDBDatabase> | undefined

function openDatabase(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => {
      const connection = request.result
      connection.onversionchange = () => {
        connection.close()
        database = undefined
      }
      resolve(connection)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('图片存储被其他窗口占用，请关闭旧窗口后重试。'))
  }).catch((cause) => {
    database = undefined
    throw cause
  })
  return database
}

export async function saveBookImages(
  id: string,
  images: { id: string; blob: Blob }[],
): Promise<void> {
  if (!images.length) return
  const db = await openDatabase()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    transaction
      .objectStore(storeName)
      .put(Object.fromEntries(images.map((image) => [image.id, image.blob])), id)
    transaction.oncomplete = () => resolve()
    transaction.onabort = transaction.onerror = () =>
      reject(new Error('图书图片保存失败，请检查浏览器存储空间后重新导入。'))
  })
}

export async function loadBookImages(id: string): Promise<Record<string, Blob>> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly')
    const request = transaction.objectStore(storeName).get(id)
    transaction.oncomplete = () => resolve(request.result ?? {})
    transaction.onabort = transaction.onerror = () =>
      reject(new Error('图书图片读取失败，请重试。'))
  })
}

export async function removeBookImages(id: string): Promise<void> {
  const db = await openDatabase()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    transaction.objectStore(storeName).delete(id)
    transaction.oncomplete = () => resolve()
    transaction.onabort = transaction.onerror = () => reject(transaction.error)
  })
}
