import { ref } from 'vue'

const isPolishing = ref(false)
const polishError = ref<string | null>(null)

export function usePolish() {
  async function polish(text: string, model: string = 'deepseek-v4-flash'): Promise<string> {
    if (!text.trim()) {
      throw new Error('文本不能为空')
    }

    isPolishing.value = true
    polishError.value = null

    try {
      const response = await fetch('http://localhost:8000/api/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.detail || `润色请求失败 (${response.status})`)
      }

      const data = await response.json()
      return data.polished_text
    } catch (err: any) {
      const message = err.message || '润色失败，请稍后重试'
      polishError.value = message
      throw err
    } finally {
      isPolishing.value = false
    }
  }

  return {
    polish,
    isPolishing,
    polishError,
  }
}
