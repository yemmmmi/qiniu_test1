<script setup lang="ts">
import { watch } from 'vue'
import { useAppStore } from './stores/app'
import { useRecorder } from './composables/useRecorder'
import { useWebSpeech } from './composables/useWebSpeech'
import RecordButton from './components/RecordButton.vue'
import TextDisplay from './components/TextDisplay.vue'
import StatusIndicator from './components/StatusIndicator.vue'

const appStore = useAppStore()
const { startRecording, stopRecording, recordingStatus, error: recorderError } = useRecorder()
const {
  startRecognition,
  stopRecognition,
  finalText,
  interimText,
  isListening,
  isSupported,
  error: speechError,
} = useWebSpeech()

// Sync composable state to Pinia store
watch(recordingStatus, (status) => {
  appStore.setRecordingStatus(status)
})

watch(finalText, (text) => {
  appStore.finalText = text
})

watch(interimText, (text) => {
  appStore.interimText = text
})

async function handleToggle() {
  if (recordingStatus.value === 'idle') {
    await startRecording()
    // 录音开始后同时启动语音识别
    if (recordingStatus.value === 'recording' && isSupported.value) {
      startRecognition()
    }
  } else if (recordingStatus.value === 'recording') {
    // 停止语音识别
    stopRecognition()
    const blob = await stopRecording()
    console.log('录音完成，音频 Blob:', blob)
    console.log('Blob 大小:', blob.size, 'bytes')
    console.log('Blob 类型:', blob.type)
  }
}

function handleClear() {
  finalText.value = ''
  interimText.value = ''
  appStore.clearText()
}
</script>

<template>
  <div id="app">
    <header class="app-header">
      <h1>语音输入法</h1>
      <p class="app-header__desc">支持 Web Speech API 和 Whisper 双引擎的在线语音转文字工具</p>
    </header>

    <main class="app-main">
      <section class="controls-section">
        <div class="status-row">
          <StatusIndicator :status="recordingStatus" />
          <span class="status-text">
            {{ recordingStatus === 'idle' ? '就绪' : recordingStatus === 'recording' ? '录音中...' : '处理中...' }}
          </span>
          <span v-if="isListening" class="listening-badge">识别中</span>
        </div>

        <RecordButton :status="recordingStatus" @toggle="handleToggle" />

        <p v-if="!isSupported" class="warning-msg">
          当前浏览器不支持 Web Speech API，请使用 Chrome 或 Edge 等支持此功能的浏览器
        </p>
        <p v-if="recorderError" class="error-msg">{{ recorderError }}</p>
        <p v-if="speechError" class="error-msg">{{ speechError }}</p>
      </section>

      <section class="text-section">
        <TextDisplay
          :final-text="finalText"
          :interim-text="interimText"
          @clear="handleClear"
        />
      </section>
    </main>
  </div>
</template>

<style scoped>
.app-header {
  text-align: center;
  padding: 2rem 1rem 1rem;
}

.app-header h1 {
  font-size: 1.8rem;
  color: var(--primary-color, #1a56db);
  margin-bottom: 0.5rem;
}

.app-header__desc {
  color: var(--text-secondary, #6b7280);
  font-size: 0.95rem;
}

.app-main {
  max-width: 800px;
  margin: 0 auto;
  padding: 1.5rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.controls-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
  padding: 2rem;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 12px;
  background-color: #fafbfc;
}

.text-section {
  position: relative;
}

.status-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.status-text {
  font-size: 0.9rem;
  color: var(--text-secondary, #6b7280);
}

.listening-badge {
  font-size: 0.75rem;
  background-color: #10b981;
  color: #fff;
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
  margin-left: 0.5rem;
}

.warning-msg {
  color: #d97706;
  font-size: 0.9rem;
  text-align: center;
  background-color: #fffbeb;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: 1px solid #fde68a;
}

.error-msg {
  color: var(--danger-color, #dc2626);
  font-size: 0.9rem;
  text-align: center;
}
</style>
