import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  const recordingStatus = ref<'idle' | 'recording' | 'processing'>('idle')
  const currentEngine = ref<'webSpeech' | 'whisper'>('webSpeech')
  const finalText = ref('')
  const interimText = ref('')
  const isBackendAvailable = ref(false)
  const error = ref<string | null>(null)

  return {
    recordingStatus,
    currentEngine,
    finalText,
    interimText,
    isBackendAvailable,
    error,
  }
})
