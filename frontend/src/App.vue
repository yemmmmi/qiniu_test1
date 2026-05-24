<script setup lang="ts">
import { watch, onMounted, computed } from 'vue'
import { useAppStore } from './stores/app'
import { useRecorder } from './composables/useRecorder'
import { useWebSpeech } from './composables/useWebSpeech'
import { useWhisper } from './composables/useWhisper'
import { useHotkey, getKeyDisplayName } from './composables/useHotkey'
import { usePunctuation } from './composables/usePunctuation'
import { processCommands, deleteLastSegment } from './composables/useVoiceCommands'
import RecordButton from './components/RecordButton.vue'
import TextDisplay from './components/TextDisplay.vue'
import StatusIndicator from './components/StatusIndicator.vue'
import EngineSelector from './components/EngineSelector.vue'
import HotkeySettings from './components/HotkeySettings.vue'
import CommandReference from './components/CommandReference.vue'
import ToastContainer from './components/ToastContainer.vue'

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
const { transcribe, checkHealth, isLoading: whisperLoading, error: whisperError } = useWhisper()

// 标点插入（仅用于 Web Speech 模式）
const punctuation = usePunctuation()

// 快捷键按住说话
const { currentHotkey, isHotkeyActive, setHotkey } = useHotkey({
  onStart: () => handleHotkeyStart(),
  onStop: () => handleHotkeyStop(),
})

const hotkeyDisplayName = computed(() => getKeyDisplayName(currentHotkey.value))

async function handleHotkeyStart() {
  const status = recordingStatus.value
  if (status !== 'idle') return
  punctuation.reset()
  await startRecording()
  if (recordingStatus.value === 'recording') {
    if (appStore.currentEngine === 'webSpeech' && isSupported.value) {
      startRecognition()
    }
  }
}

async function handleHotkeyStop() {
  if (recordingStatus.value !== 'recording') return
  if (appStore.currentEngine === 'webSpeech') {
    stopRecognition()
  }
  const blob = await stopRecording()
  if (appStore.currentEngine === 'whisper') {
    try {
      const result = await transcribe(blob)
      finalText.value += result.text
    } catch {
      // 错误已在 useWhisper 中处理
    }
  }
}

function handleHotkeyUpdate(keyCode: string) {
  setHotkey(keyCode)
}

// 应用启动时检测后端可用性
onMounted(() => {
  checkHealth()
})

// Sync composable state to Pinia store
watch(recordingStatus, (status) => {
  appStore.setRecordingStatus(status)
})

// 追踪上一次 finalText 的值，用于计算增量
let previousFinalText = ''

watch(finalText, (newText) => {
  // 计算新增的文本片段
  const delta = newText.slice(previousFinalText.length)

  if (delta && appStore.currentEngine === 'webSpeech') {
    // Web Speech 模式：先处理语音指令，再处理标点
    const commandResult = processCommands(delta, previousFinalText)

    if (commandResult.command === '删除') {
      // 执行删除操作
      const newContent = deleteLastSegment(previousFinalText)
      finalText.value = newContent
      previousFinalText = newContent
      appStore.finalText = newContent
      return
    }

    if (commandResult.command !== null) {
      // 指令匹配：使用处理后的文本（标点或换行）
      const processed = previousFinalText + commandResult.processedText
      finalText.value = processed
      previousFinalText = processed
      appStore.finalText = processed
    } else {
      // 非指令文本：添加智能标点
      const withPunctuation = punctuation.addPunctuation(delta)
      const processed = previousFinalText + withPunctuation
      finalText.value = processed
      previousFinalText = processed
      appStore.finalText = processed
    }
  } else {
    // Whisper 模式或无增量：直接同步
    previousFinalText = newText
    appStore.finalText = newText
  }
})

watch(interimText, (text) => {
  appStore.interimText = text
})

async function handleToggle() {
  const currentStatus = recordingStatus.value

  if (currentStatus === 'idle') {
    punctuation.reset()
    await startRecording()
    // 录音开始后，如果是 Web Speech 引擎则同时启动语音识别
    if (recordingStatus.value === 'recording') {
      if (appStore.currentEngine === 'webSpeech' && isSupported.value) {
        startRecognition()
      }
    }
  } else if (currentStatus === 'recording') {
    // 停止语音识别（Web Speech 模式下）
    if (appStore.currentEngine === 'webSpeech') {
      stopRecognition()
    }

    const blob = await stopRecording()

    // Whisper 模式：将音频发送到后端
    if (appStore.currentEngine === 'whisper') {
      try {
        const result = await transcribe(blob)
        // 将 Whisper 转写结果追加到文本
        finalText.value += result.text
      } catch {
        // 错误已在 useWhisper 中处理
      }
    } else {
      console.log('录音完成，音频 Blob:', blob)
      console.log('Blob 大小:', blob.size, 'bytes')
      console.log('Blob 类型:', blob.type)
    }
  }
}

function handleClear() {
  finalText.value = ''
  interimText.value = ''
  previousFinalText = ''
  punctuation.reset()
  appStore.clearText()
}
</script>

<template>
  <div id="app">
    <header class="app-header">
      <h1 class="app-header__title">语音输入法</h1>
      <p class="app-header__desc">支持 Web Speech API 和 Whisper 双引擎的在线语音转文字工具</p>
    </header>

    <main class="app-main">
      <div class="app-layout">
        <!-- Left column: Controls -->
        <section class="controls-column">
          <div class="controls-section">
            <EngineSelector />
            <HotkeySettings :current-hotkey="currentHotkey" @update="handleHotkeyUpdate" />

            <div class="status-row">
              <StatusIndicator :status="recordingStatus" />
              <span class="status-text">
                {{ recordingStatus === 'idle'
                  ? (whisperLoading ? '转写中...' : '就绪')
                  : recordingStatus === 'recording'
                    ? '录音中...'
                    : '处理中...' }}
              </span>
              <span v-if="isListening && appStore.currentEngine === 'webSpeech'" class="listening-badge">识别中</span>
              <span v-if="whisperLoading" class="whisper-badge">Whisper 处理中</span>
            </div>

            <RecordButton :status="recordingStatus" :disabled="whisperLoading" @toggle="handleToggle" />

            <!-- Whisper 加载指示器 -->
            <div v-if="whisperLoading" class="whisper-loading">
              <div class="loading-spinner"></div>
              <span class="whisper-loading__text">正在使用 Whisper 进行高精度转写...</span>
            </div>

            <p v-if="!isSupported && appStore.currentEngine === 'webSpeech'" class="warning-msg">
              当前浏览器不支持 Web Speech API，请使用 Chrome 或 Edge 等支持此功能的浏览器
            </p>
            <p v-if="recorderError" class="error-msg">{{ recorderError }}</p>
            <p v-if="speechError && appStore.currentEngine === 'webSpeech'" class="error-msg">{{ speechError }}</p>
            <p v-if="whisperError && appStore.currentEngine === 'whisper'" class="error-msg">{{ whisperError }}</p>
          </div>

          <div class="command-section">
            <CommandReference />
          </div>
        </section>

        <!-- Right column: Text display -->
        <section class="text-column">
          <TextDisplay
            :final-text="finalText"
            :interim-text="interimText"
            @clear="handleClear"
          />
        </section>
      </div>

      <footer class="hotkey-hint" :class="{ 'hotkey-hint--active': isHotkeyActive }">
        <span>按住 <kbd>{{ hotkeyDisplayName }}</kbd> 快速录音</span>
      </footer>
    </main>

    <!-- Toast notifications -->
    <ToastContainer />
  </div>
</template>

<style scoped>
.app-header {
  text-align: center;
  padding: 1.5rem 1rem 1rem;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
  background-color: var(--bg-color, #ffffff);
}

.app-header__title {
  font-size: 1.6rem;
  color: var(--primary-color, #1a56db);
  margin-bottom: 0.35rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.app-header__desc {
  color: var(--text-secondary, #6b7280);
  font-size: 0.9rem;
}

.app-main {
  flex: 1;
  max-width: var(--container-max, 1200px);
  width: 100%;
  margin: 0 auto;
  padding: 1.5rem var(--container-padding, 1rem);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* Responsive layout container */
.app-layout {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* Controls column */
.controls-column {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.controls-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
  padding: 1.5rem;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: var(--radius-lg, 12px);
  background-color: var(--bg-secondary, #f9fafb);
}

.command-section {
  width: 100%;
}

/* Text column */
.text-column {
  position: relative;
  min-height: 200px;
}

.status-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
}

.status-text {
  font-size: 0.9rem;
  color: var(--text-secondary, #6b7280);
}

.listening-badge {
  font-size: 0.75rem;
  background-color: var(--success-color, #059669);
  color: #fff;
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
  margin-left: 0.25rem;
}

.whisper-badge {
  font-size: 0.75rem;
  background-color: #6366f1;
  color: #fff;
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
  margin-left: 0.25rem;
}

.whisper-loading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background-color: var(--primary-light, #eff6ff);
  border: 1px solid var(--primary-border, #bfdbfe);
  border-radius: var(--radius-md, 8px);
  width: 100%;
  max-width: 360px;
}

.whisper-loading__text {
  font-size: 0.85rem;
  color: var(--primary-color, #1a56db);
}

.warning-msg {
  color: var(--warning-color, #d97706);
  font-size: 0.875rem;
  text-align: center;
  background-color: var(--warning-light, #fffbeb);
  padding: 0.5rem 1rem;
  border-radius: var(--radius-sm, 6px);
  border: 1px solid var(--warning-border, #fde68a);
  width: 100%;
}

.error-msg {
  color: var(--danger-color, #dc2626);
  font-size: 0.875rem;
  text-align: center;
}

.hotkey-hint {
  text-align: center;
  padding: 0.75rem;
  color: var(--text-secondary, #6b7280);
  font-size: 0.85rem;
  border-top: 1px solid var(--border-color, #e5e7eb);
  transition: all var(--transition-normal, 0.2s ease);
  margin-top: auto;
}

.hotkey-hint--active {
  color: var(--danger-color, #dc2626);
  background-color: var(--danger-light, #fef2f2);
  border-color: var(--danger-border, #fecaca);
}

.hotkey-hint kbd {
  display: inline-block;
  padding: 0.1rem 0.4rem;
  background-color: var(--bg-tertiary, #f3f4f6);
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.8rem;
  box-shadow: var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.05));
}

.hotkey-hint--active kbd {
  background-color: #fee2e2;
  border-color: #fca5a5;
  color: var(--danger-color, #dc2626);
}

/* ===== Desktop layout: two columns at >= 768px ===== */
@media (min-width: 768px) {
  .app-header {
    padding: 2rem 1.5rem 1.25rem;
  }

  .app-header__title {
    font-size: 2rem;
  }

  .app-main {
    padding: 2rem 1.5rem;
  }

  .app-layout {
    flex-direction: row;
    align-items: flex-start;
    gap: 2rem;
  }

  .controls-column {
    flex: 0 0 380px;
    max-width: 380px;
    position: sticky;
    top: 1rem;
  }

  .text-column {
    flex: 1;
    min-height: 400px;
  }
}

/* Large desktop */
@media (min-width: 1024px) {
  .controls-column {
    flex: 0 0 420px;
    max-width: 420px;
  }

  .app-main {
    padding: 2rem 2rem;
  }
}

/* Small mobile adjustments */
@media (max-width: 374px) {
  .app-header__title {
    font-size: 1.3rem;
  }

  .app-header__desc {
    font-size: 0.8rem;
  }

  .controls-section {
    padding: 1rem;
    gap: 1rem;
  }
}
</style>
