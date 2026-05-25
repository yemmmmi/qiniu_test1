import { ref } from 'vue'
import { useAppStore } from '../stores/app'

/** 后端 API 基础 URL，生产环境通过环境变量配置 */
const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

/**
 * Whisper API 封装 composable
 * 将录制的音频 Blob 通过 FormData 发送到后端进行高精度转写
 */
export function useWhisper() {
  const isLoading = ref<boolean>(false)
  const error = ref<string | null>(null)

  /**
   * 将音频 Blob 发送到后端 Whisper API 进行转写
   * @param blob 录制的音频 Blob
   * @returns 转写结果 { text, duration }
   */
  async function transcribe(blob: Blob): Promise<{ text: string; duration: number }> {
    isLoading.value = true
    error.value = null

    try {
      const formData = new FormData()
      formData.append('audio', blob, 'recording.webm')

      const response = await fetch(`${API_BASE}/api/transcribe`, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(30000),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)

        if (response.status === 413) {
          throw new Error('音频文件过大，请缩短录音时长（最大 25MB）')
        } else if (response.status === 429) {
          throw new Error('请求过于频繁，请稍后再试或切换到 Web Speech 引擎')
        } else if (response.status === 400) {
          throw new Error(errorData?.detail || '无效的音频数据')
        } else {
          throw new Error(errorData?.detail || '转写服务出错，请稍后重试')
        }
      }

      const data = await response.json()
      return { text: data.text, duration: data.duration }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'TimeoutError') {
        error.value = 'Whisper 转写超时（30秒），请重试或切换到 Web Speech 引擎'
      } else if (err instanceof DOMException && err.name === 'AbortError') {
        error.value = '请求已取消'
      } else if (err instanceof TypeError && err.message.includes('fetch')) {
        error.value = '网络连接失败，请检查网络连接或切换到 Web Speech 引擎'
      } else if (err instanceof Error) {
        error.value = err.message
      } else {
        error.value = '未知错误，请重试'
      }
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 检测后端健康状态，更新 store 中的 isBackendAvailable
   */
  async function checkHealth(): Promise<void> {
    const appStore = useAppStore()

    try {
      const response = await fetch(`${API_BASE}/api/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      })

      if (response.ok) {
        const data = await response.json()
        appStore.setBackendAvailable(data.whisper_available === true)
      } else {
        appStore.setBackendAvailable(false)
      }
    } catch {
      appStore.setBackendAvailable(false)
    }
  }

  return {
    transcribe,
    checkHealth,
    isLoading,
    error,
  }
}
