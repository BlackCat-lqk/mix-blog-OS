import type { MobiWorkerResponse } from '@/tsInterface/index'
import { parseMobi } from './parseMobi'

self.onmessage = async (event: MessageEvent<ArrayBuffer>) => {
  let response: MobiWorkerResponse
  try {
    response = { result: await parseMobi(new Uint8Array(event.data)) }
  } catch (cause) {
    response = { error: cause instanceof Error ? cause.message : 'MOBI 导入失败，请重新选择文件。' }
  }
  self.postMessage(response)
}
