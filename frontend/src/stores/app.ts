import { defineStore } from 'pinia'
import { ref } from 'vue'

export type RecordingStatus = 'idle' | 'recording' | 'processing'
export type EngineType = 'webSpeech' | 'whisper'

export interface HistoryRecord {
  id: string
  timestamp: number
  text: string
  engine: EngineType
  duration: number
}

export const useAppStore = defineStore('app', () => {
  // 录音状态
  const recordingStatus = ref<RecordingStatus>('idle')
  const currentEngine = ref<EngineType>('webSpeech')

  // 文本内容
  const finalText = ref('')
  const interimText = ref('')

  // 历史记录
  const history = ref<HistoryRecord[]>([])

  // UI 状态
  const isBackendAvailable = ref(false)
  const error = ref<string | null>(null)

  // Actions
  function setRecordingStatus(status: RecordingStatus) {
    recordingStatus.value = status
  }

  function setEngine(engine: EngineType) {
    currentEngine.value = engine
  }

  function appendFinalText(text: string) {
    finalText.value += text
  }

  function setInterimText(text: string) {
    interimText.value = text
  }

  function clearText() {
    finalText.value = ''
    interimText.value = ''
  }

  function setError(msg: string | null) {
    error.value = msg
  }

  function setBackendAvailable(available: boolean) {
    isBackendAvailable.value = available
  }

  return {
    // State
    recordingStatus,
    currentEngine,
    finalText,
    interimText,
    history,
    isBackendAvailable,
    error,
    // Actions
    setRecordingStatus,
    setEngine,
    appendFinalText,
    setInterimText,
    clearText,
    setError,
    setBackendAvailable,
  }
})
