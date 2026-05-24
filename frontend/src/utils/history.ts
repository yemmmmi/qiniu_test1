/**
 * History Manager - 管理语音识别会话历史记录
 * 使用 localStorage 持久化存储
 */

export interface HistoryRecord {
  id: string
  timestamp: number
  text: string
  engine: 'webSpeech' | 'whisper'
  duration: number
}

const STORAGE_KEY = 'voice-input-history'
const MAX_RECORDS = 50

/**
 * 生成唯一 ID
 */
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/**
 * 获取所有历史记录
 */
export function getHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const records = JSON.parse(raw)
    if (!Array.isArray(records)) return []
    return records as HistoryRecord[]
  } catch {
    return []
  }
}

/**
 * 保存一条历史记录
 * 自动生成 id，超过 50 条时删除最旧的
 */
export function saveRecord(record: Omit<HistoryRecord, 'id'>): void {
  const records = getHistory()
  const newRecord: HistoryRecord = {
    ...record,
    id: generateId(),
  }
  records.push(newRecord)

  // 超出限制时删除最旧的记录
  while (records.length > MAX_RECORDS) {
    records.shift()
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

/**
 * 删除单条历史记录
 */
export function deleteRecord(id: string): void {
  const records = getHistory()
  const filtered = records.filter((r) => r.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
}

/**
 * 清空所有历史记录
 */
export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY)
}

/**
 * 导出文本为 .txt 文件下载
 */
export function exportAsText(text: string, filename?: string): void {
  const name = filename || `voice-input-${new Date().toISOString().slice(0, 10)}.txt`
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
