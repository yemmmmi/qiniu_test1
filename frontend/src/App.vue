<script setup lang="ts">
import { useRecorder } from './composables/useRecorder'
import { useWebSpeech } from './composables/useWebSpeech'
import StatusIndicator from './components/StatusIndicator.vue'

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
}
</script>

<template>
  <div id="app">
    <header class="app-header">
      <h1>语音输入法</h1>
      <p>支持 Web Speech API 和 Whisper 双引擎的在线语音转文字工具</p>
    </header>
    <main class="app-main">
      <div class="recorder-demo">
        <div class="status-row">
          <StatusIndicator :status="recordingStatus" />
          <span class="status-text">
            {{ recordingStatus === 'idle' ? '空闲' : recordingStatus === 'recording' ? '录音中...' : '处理中...' }}
          </span>
          <span v-if="isListening" class="listening-badge">识别中</span>
        </div>

        <button
          class="record-btn"
          :class="{ recording: recordingStatus === 'recording' }"
          :disabled="recordingStatus === 'processing'"
          @click="handleToggle"
        >
          {{ recordingStatus === 'idle' ? '开始录音' : recordingStatus === 'recording' ? '停止录音' : '处理中...' }}
        </button>

        <p v-if="!isSupported" class="warning-msg">
          当前浏览器不支持 Web Speech API，请使用 Chrome 或 Edge 等支持此功能的浏览器
        </p>
        <p v-if="recorderError" class="error-msg">{{ recorderError }}</p>
        <p v-if="speechError" class="error-msg">{{ speechError }}</p>

        <!-- 文本显示区 -->
        <div class="text-display" v-if="finalText || interimText">
          <div class="text-display-header">
            <span class="text-display-title">识别结果</span>
            <button class="clear-btn" @click="handleClear">清空</button>
          </div>
          <div class="text-content">
            <span class="final-text">{{ finalText }}</span>
            <span v-if="interimText" class="interim-text">{{ interimText }}</span>
          </div>
        </div>

        <p v-if="!finalText && !interimText" class="hint">
          点击"开始录音"后对着麦克风说话，页面将实时显示识别文字
        </p>
      </div>
    </main>
  </div>
</template>

<style scoped>
.app-header {
  text-align: center;
  padding: 2rem 1rem;
}

.app-header h1 {
  font-size: 1.8rem;
  color: #1a56db;
  margin-bottom: 0.5rem;
}

.app-header p {
  color: #6b7280;
  font-size: 0.95rem;
}

.app-main {
  max-width: 800px;
  margin: 0 auto;
  padding: 1rem;
}

.recorder-demo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  padding: 2rem;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 12px;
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

.record-btn {
  padding: 0.75rem 2rem;
  font-size: 1rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  background-color: var(--primary-color, #1a56db);
  color: #fff;
  min-width: 44px;
  min-height: 44px;
  transition: background-color 0.2s;
}

.record-btn:hover {
  background-color: #1e40af;
}

.record-btn.recording {
  background-color: var(--danger-color, #dc2626);
}

.record-btn.recording:hover {
  background-color: #b91c1c;
}

.record-btn:disabled {
  background-color: #9ca3af;
  cursor: not-allowed;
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

.text-display {
  width: 100%;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 8px;
  overflow: hidden;
}

.text-display-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 1rem;
  background-color: #f9fafb;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
}

.text-display-title {
  font-size: 0.85rem;
  font-weight: 500;
  color: #374151;
}

.clear-btn {
  font-size: 0.8rem;
  padding: 0.25rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background-color: #fff;
  color: #6b7280;
  cursor: pointer;
  min-width: 44px;
  min-height: 32px;
  transition: background-color 0.2s;
}

.clear-btn:hover {
  background-color: #f3f4f6;
}

.text-content {
  padding: 1rem;
  min-height: 80px;
  line-height: 1.8;
  font-size: 1rem;
}

.final-text {
  color: #111827;
}

.interim-text {
  color: #9ca3af;
  font-style: italic;
}

.hint {
  color: var(--text-secondary, #6b7280);
  font-size: 0.85rem;
  text-align: center;
}
</style>
