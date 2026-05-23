<script setup lang="ts">
import { useRecorder } from './composables/useRecorder'
import StatusIndicator from './components/StatusIndicator.vue'

const { startRecording, stopRecording, recordingStatus, error } = useRecorder()

async function handleToggle() {
  if (recordingStatus.value === 'idle') {
    await startRecording()
  } else if (recordingStatus.value === 'recording') {
    const blob = await stopRecording()
    console.log('录音完成，音频 Blob:', blob)
    console.log('Blob 大小:', blob.size, 'bytes')
    console.log('Blob 类型:', blob.type)
  }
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
          <span class="status-text">{{ recordingStatus === 'idle' ? '空闲' : recordingStatus === 'recording' ? '录音中...' : '处理中...' }}</span>
        </div>

        <button
          class="record-btn"
          :class="{ recording: recordingStatus === 'recording' }"
          :disabled="recordingStatus === 'processing'"
          @click="handleToggle"
        >
          {{ recordingStatus === 'idle' ? '开始录音' : recordingStatus === 'recording' ? '停止录音' : '处理中...' }}
        </button>

        <p v-if="error" class="error-msg">{{ error }}</p>
        <p class="hint">录音停止后，请打开浏览器控制台查看音频 Blob 输出</p>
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

.error-msg {
  color: var(--danger-color, #dc2626);
  font-size: 0.9rem;
  text-align: center;
}

.hint {
  color: var(--text-secondary, #6b7280);
  font-size: 0.85rem;
  text-align: center;
}
</style>
