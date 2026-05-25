<script setup lang="ts">
import { watch, onMounted, computed, ref, defineAsyncComponent } from 'vue'
import { useAppStore } from './stores/app'
import { useRecorder } from './composables/useRecorder'
import { useWebSpeech } from './composables/useWebSpeech'
import { useWhisper } from './composables/useWhisper'
import { useHotkey, getKeyDisplayName } from './composables/useHotkey'
import { usePunctuation } from './composables/usePunctuation'
import { useToast } from './composables/useToast'
import { useAuth } from './composables/useAuth'
import { processCommands, deleteLastSegment } from './composables/useVoiceCommands'
import RecordButton from './components/RecordButton.vue'
import TextDisplay from './components/TextDisplay.vue'
import StatusIndicator from './components/StatusIndicator.vue'
import EngineSelector from './components/EngineSelector.vue'
import HotkeySettings from './components/HotkeySettings.vue'
import ToastContainer from './components/ToastContainer.vue'
import { saveRecord } from './utils/history'

// 懒加载非核心组件（默认折叠状态，不影响首屏）
const CommandSettings = defineAsyncComponent(() => import('./components/CommandSettings.vue'))
const HistoryPanel = defineAsyncComponent(() => import('./components/HistoryPanel.vue'))
const LoginPanel = defineAsyncComponent(() => import('./components/LoginPanel.vue'))

const appStore = useAppStore()
const toast = useToast()
const { isLoggedIn, currentUser } = useAuth()
const textDisplayRef = ref<InstanceType<typeof TextDisplay> | null>(null)
const historyPanelRef = ref<InstanceType<typeof HistoryPanel> | null>(null)
let recordingStartTime = 0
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

// 判断是否为麦克风权限被拒绝的错误
const isMicPermissionDenied = computed(() => {
  return recorderError.value?.includes('麦克风权限被拒绝') ?? false
})

// 判断 Whisper 错误是否为网络相关
const isWhisperNetworkError = computed(() => {
  if (!whisperError.value) return false
  return whisperError.value.includes('网络') || whisperError.value.includes('超时')
})

/**
 * 重试 Web Speech 识别
 */
function retrySpeechRecognition() {
  speechError.value = null
  if (recordingStatus.value === 'recording' && isSupported.value) {
    startRecognition()
  }
}

/**
 * 切换到 Web Speech 引擎（从 Whisper 降级）
 */
function switchToWebSpeech() {
  appStore.setEngine('webSpeech')
  whisperError.value = null
  toast.info('已切换到 Web Speech 引擎')
}

async function handleHotkeyStart() {
  const status = recordingStatus.value
  if (status !== 'idle') return
  punctuation.reset()
  recordingStartTime = Date.now()
  await startRecording()
  if (recordingStatus.value === 'recording') {
    // 不在此处聚焦 textarea，避免快捷键字符被输入到文本框
    // 文本追加时会自动聚焦
    if (appStore.currentEngine === 'webSpeech' && isSupported.value) {
      startRecognition()
    }
  }
}

async function handleHotkeyStop() {
  if (recordingStatus.value !== 'recording') return
  const duration = (Date.now() - recordingStartTime) / 1000
  if (appStore.currentEngine === 'webSpeech') {
    stopRecognition()
  }
  const blob = await stopRecording()
  if (appStore.currentEngine === 'whisper') {
    try {
      const result = await transcribe(blob)
      finalText.value += result.text
    } catch {
      // 错误已在 useWhisper 中处理，toast 通知在 watcher 中触发
    }
  }
  // 保存历史记录
  saveToHistory(duration)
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

// 监听 Whisper 错误，网络相关错误时通过 toast 提示切换引擎
watch(whisperError, (err) => {
  if (err && (err.includes('网络') || err.includes('超时'))) {
    toast.warning('Whisper 服务不可用，建议切换到 Web Speech 引擎', 5000)
  }
})

// 监听后端可用性变化，不可达时通知用户
watch(
  () => appStore.isBackendAvailable,
  (available, prevAvailable) => {
    if (prevAvailable === true && available === false) {
      toast.warning('后端服务不可达，Whisper 引擎已禁用', 5000)
    }
  }
)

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
      toast.success('已删除最后一段', 2000)
      textDisplayRef.value?.focusAndScrollToEnd()
      return
    }

    if (commandResult.command === '清空') {
      // 执行清空操作
      finalText.value = ''
      previousFinalText = ''
      appStore.finalText = ''
      interimText.value = ''
      punctuation.reset()
      toast.success('已清空所有文本', 2000)
      textDisplayRef.value?.focusAndScrollToEnd()
      return
    }

    if (commandResult.command !== null) {
      // 指令匹配：使用处理后的文本（标点或换行）
      const processed = previousFinalText + commandResult.processedText
      finalText.value = processed
      previousFinalText = processed
      appStore.finalText = processed

      // Toast feedback for voice commands
      if (commandResult.command === '换行') {
        toast.success('已换行', 2000)
      } else {
        toast.success(`已插入${commandResult.command}`, 2000)
      }
      textDisplayRef.value?.focusAndScrollToEnd()
    } else {
      // 非指令文本：添加智能标点
      const withPunctuation = punctuation.addPunctuation(delta)
      // 如果现有文本不以标点/换行/空白结尾，插入逗号分隔
      let separator = ''
      if (previousFinalText.length > 0) {
        const lastChar = previousFinalText[previousFinalText.length - 1]
        const endsWithPunctuation = /[。，！？、；：\n\s""''（）《》【】…—·\.\,\!\?\;\:]/.test(lastChar)
        if (!endsWithPunctuation) {
          separator = '，'
        }
      }
      const processed = previousFinalText + separator + withPunctuation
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
    recordingStartTime = Date.now()
    await startRecording()
    // 录音开始后，如果是 Web Speech 引擎则同时启动语音识别
    if (recordingStatus.value === 'recording') {
      textDisplayRef.value?.focusAndScrollToEnd()
      if (appStore.currentEngine === 'webSpeech' && isSupported.value) {
        startRecognition()
      }
    }
  } else if (currentStatus === 'recording') {
    const duration = (Date.now() - recordingStartTime) / 1000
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
    }

    // 保存历史记录
    saveToHistory(duration)
  }
}

/**
 * 保存当前会话到历史记录
 */
function saveToHistory(duration: number) {
  // 使用 nextTick 延迟，确保 finalText 已更新（尤其是 Whisper 模式）
  setTimeout(() => {
    const text = finalText.value.trim()
    if (!text) return
    saveRecord({
      timestamp: Date.now(),
      text,
      engine: appStore.currentEngine,
      duration,
    })
    historyPanelRef.value?.refresh()
  }, 500)
}

function handleHistoryLoad(text: string) {
  finalText.value = text
  previousFinalText = text
  appStore.finalText = text
  textDisplayRef.value?.focusAndScrollToEnd()
}

function handleClear() {
  finalText.value = ''
  interimText.value = ''
  previousFinalText = ''
  punctuation.reset()
  appStore.clearText()
}

function handleTextEdit(newText: string) {
  // User edited text directly in textarea - sync to all state
  finalText.value = newText
  previousFinalText = newText
  appStore.finalText = newText
}
</script>

<template>
  <div id="app">
    <header class="app-header">
      <div class="app-header__top">
        <h1 class="app-header__title">🎙️ 语音输入法</h1>
        <span v-if="isLoggedIn" class="app-header__login-status">欢迎, {{ currentUser }}</span>
      </div>
      <p class="app-header__desc">支持 Web Speech API 和 Whisper 双引擎的在线语音转文字工具</p>
    </header>

    <main class="app-main">
      <!-- 登录/注册面板 -->
      <section class="login-section">
        <LoginPanel />
      </section>
      <!-- 控制区 -->
      <section class="controls-section">
        <div class="controls-row">
          <EngineSelector />
          <HotkeySettings :current-hotkey="currentHotkey" @update="handleHotkeyUpdate" />
        </div>

        <div class="record-area">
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
        </div>

        <!-- Whisper 加载指示器 -->
        <div v-if="whisperLoading" class="whisper-loading">
          <div class="loading-spinner"></div>
          <span class="whisper-loading__text">正在使用 Whisper 进行高精度转写...</span>
        </div>

        <p v-if="!isSupported && appStore.currentEngine === 'webSpeech'" class="warning-msg">
          当前浏览器不支持 Web Speech API，请使用 Chrome 或 Edge 等支持此功能的浏览器
        </p>
        <p v-if="recorderError" class="error-msg">
          {{ recorderError }}
          <span v-if="isMicPermissionDenied" class="error-hint">
            （提示：修改权限后请刷新页面）
          </span>
        </p>
        <div v-if="speechError && appStore.currentEngine === 'webSpeech'" class="error-msg-row">
          <p class="error-msg">{{ speechError }}</p>
          <button class="retry-btn" @click="retrySpeechRecognition">重试</button>
        </div>
        <div v-if="whisperError && appStore.currentEngine === 'whisper'" class="error-msg-row">
          <p class="error-msg">{{ whisperError }}</p>
          <button v-if="isWhisperNetworkError" class="switch-engine-btn" @click="switchToWebSpeech">
            切换到 Web Speech
          </button>
        </div>
      </section>

      <!-- 文本显示区 -->
      <section class="text-section">
        <TextDisplay
          ref="textDisplayRef"
          :final-text="finalText"
          :interim-text="interimText"
          @update:final-text="handleTextEdit"
          @clear="handleClear"
        />
      </section>

      <!-- 语音指令管理 -->
      <section class="command-section">
        <CommandSettings />
      </section>

      <!-- 历史记录面板 -->
      <section class="history-section">
        <HistoryPanel
          ref="historyPanelRef"
          :current-text="finalText"
          @load="handleHistoryLoad"
        />
      </section>

      <!-- 快捷键提示 -->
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
  padding: 2rem 1rem 1.5rem;
  background: linear-gradient(135deg, #eff6ff 0%, #ffffff 100%);
  border-bottom: 1px solid var(--border-color, #e5e7eb);
}

.app-header__top {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  position: relative;
}

.app-header__login-status {
  position: absolute;
  right: 0;
  font-size: 0.85rem;
  color: var(--primary-color, #1a56db);
  font-weight: 500;
}

.app-header__title {
  font-size: 2rem;
  color: var(--primary-color, #1a56db);
  margin-bottom: 0.4rem;
  font-weight: 700;
}

.app-header__desc {
  color: var(--text-secondary, #6b7280);
  font-size: 0.9rem;
}

.login-section {
  width: 100%;
}

.app-main {
  max-width: 680px;
  width: 100%;
  margin: 0 auto;
  padding: 2rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.controls-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  padding: 2rem 1.5rem;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: var(--radius-lg, 12px);
  background-color: var(--bg-secondary, #f9fafb);
  box-shadow: var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.05));
}

.controls-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  width: 100%;
}

.record-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1rem 0;
}

.text-section {
  min-height: 200px;
}

.command-section {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.history-section {
  width: 100%;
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
}

.whisper-badge {
  font-size: 0.75rem;
  background-color: #6366f1;
  color: #fff;
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
}

.whisper-loading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background-color: var(--primary-light, #eff6ff);
  border: 1px solid var(--primary-border, #bfdbfe);
  border-radius: var(--radius-md, 8px);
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
}

.error-msg {
  color: var(--danger-color, #dc2626);
  font-size: 0.875rem;
  text-align: center;
}

.error-hint {
  display: block;
  font-size: 0.8rem;
  color: var(--text-secondary, #6b7280);
  margin-top: 0.25rem;
}

.error-msg-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.retry-btn,
.switch-engine-btn {
  padding: 0.35rem 0.75rem;
  font-size: 0.8rem;
  border: 1px solid var(--primary-color, #1a56db);
  background-color: var(--primary-light, #eff6ff);
  color: var(--primary-color, #1a56db);
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.retry-btn:hover,
.switch-engine-btn:hover {
  background-color: var(--primary-color, #1a56db);
  color: #fff;
}

.hotkey-hint {
  text-align: center;
  padding: 0.75rem;
  color: var(--text-secondary, #6b7280);
  font-size: 0.85rem;
  border-top: 1px solid var(--border-color, #e5e7eb);
  transition: all 0.2s ease;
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
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.hotkey-hint--active kbd {
  background-color: #fee2e2;
  border-color: #fca5a5;
  color: var(--danger-color, #dc2626);
}

/* 小屏适配 */
@media (max-width: 374px) {
  .app-header__title {
    font-size: 1.5rem;
  }

  .controls-section {
    padding: 1.25rem 1rem;
  }
}

/* 大屏稍微放宽 */
@media (min-width: 768px) {
  .app-main {
    max-width: 720px;
    padding: 2.5rem 1.5rem;
  }

  .app-header {
    padding: 2.5rem 1.5rem 2rem;
  }

  .app-header__title {
    font-size: 2.2rem;
  }
}
</style>
