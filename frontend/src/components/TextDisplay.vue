<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { usePolish } from '../composables/usePolish'
import { useToast } from '../composables/useToast'

const props = defineProps<{
  finalText: string
  interimText: string
}>()

const emit = defineEmits<{
  clear: []
  'update:finalText': [value: string]
}>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const copySuccess = ref(false)
const showClearConfirm = ref(false)

// AI 润色
const { polish, isPolishing } = usePolish()
const toast = useToast()
const polishModel = ref<'deepseek-v4-flash' | 'deepseek-v4-pro'>('deepseek-v4-flash')

async function handlePolish() {
  if (!props.finalText.trim() || isPolishing.value) return
  try {
    const result = await polish(props.finalText, polishModel.value)
    emit('update:finalText', result)
    toast.success('润色完成')
  } catch (err: any) {
    toast.error(err.message || '润色失败，请稍后重试')
  }
}

// Sync textarea value when finalText prop changes externally (e.g., from voice input)
watch(() => props.finalText, (newVal) => {
  const textarea = textareaRef.value
  if (!textarea) return
  // Only update if the value actually differs (avoid cursor jump during user typing)
  if (textarea.value !== newVal) {
    textarea.value = newVal
    // Scroll to bottom and place cursor at end when text is appended externally
    nextTick(() => {
      textarea.scrollTop = textarea.scrollHeight
      textarea.selectionStart = textarea.selectionEnd = newVal.length
    })
  }
})

function handleInput(event: Event) {
  const target = event.target as HTMLTextAreaElement
  emit('update:finalText', target.value)
}

async function handleCopy() {
  const textToCopy = props.finalText + props.interimText
  if (!textToCopy) return

  try {
    await navigator.clipboard.writeText(textToCopy)
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch {
    // Fallback for browsers that don't support clipboard API
    const tempTextarea = document.createElement('textarea')
    tempTextarea.value = textToCopy
    tempTextarea.style.position = 'fixed'
    tempTextarea.style.opacity = '0'
    document.body.appendChild(tempTextarea)
    tempTextarea.select()
    document.execCommand('copy')
    document.body.removeChild(tempTextarea)
    copySuccess.value = true
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  }
}

function handleClearClick() {
  showClearConfirm.value = true
}

function confirmClear() {
  showClearConfirm.value = false
  emit('clear')
}

function cancelClear() {
  showClearConfirm.value = false
}

/**
 * Expose method to allow parent to focus textarea and set cursor position
 */
function focusAndScrollToEnd() {
  const textarea = textareaRef.value
  if (!textarea) return
  textarea.focus()
  textarea.scrollTop = textarea.scrollHeight
  textarea.selectionStart = textarea.selectionEnd = textarea.value.length
}

defineExpose({ focusAndScrollToEnd, textareaRef })
</script>

<template>
  <div class="text-display">
    <div class="text-display__header">
      <span class="text-display__title">识别结果</span>
      <div class="text-display__actions">
        <div class="text-display__polish-group">
          <select
            v-model="polishModel"
            class="text-display__model-select"
            :disabled="isPolishing"
            aria-label="选择润色模型"
          >
            <option value="deepseek-v4-flash">V4 Flash</option>
            <option value="deepseek-v4-pro">V4 Pro</option>
          </select>
          <button
            class="text-display__btn text-display__btn--polish"
            :disabled="!finalText.trim() || isPolishing"
            aria-label="AI 润色文本"
            @click="handlePolish"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 2L9 12l-7 1 5 4-2 7 7-4 7 4-2-7 5-4-7-1L12 2z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>{{ isPolishing ? '正在润色...' : 'AI 润色' }}</span>
          </button>
        </div>
        <button
          class="text-display__btn text-display__btn--copy"
          :disabled="!finalText && !interimText"
          aria-label="复制文本到剪贴板"
          @click="handleCopy"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" stroke-width="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" stroke-width="2" />
          </svg>
          <span>{{ copySuccess ? '已复制' : '复制' }}</span>
        </button>
        <button
          class="text-display__btn text-display__btn--clear"
          :disabled="!finalText && !interimText"
          aria-label="清空所有文本"
          @click="handleClearClick"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>清空</span>
        </button>
      </div>
    </div>

    <div class="text-display__content">
      <textarea
        ref="textareaRef"
        class="text-display__textarea"
        :value="finalText"
        placeholder="点击「开始录音」后对着麦克风说话，识别文字将显示在此处。您也可以直接在此编辑文本。"
        @input="handleInput"
      ></textarea>
      <p v-if="interimText" class="text-display__interim">{{ interimText }}</p>
    </div>

    <!-- Copy success toast -->
    <Transition name="toast">
      <div v-if="copySuccess" class="text-display__toast" role="status" aria-live="polite">
        ✓ 已复制到剪贴板
      </div>
    </Transition>

    <!-- Clear confirmation dialog -->
    <Transition name="fade">
      <div v-if="showClearConfirm" class="text-display__confirm-overlay" @click.self="cancelClear">
        <div class="text-display__confirm-dialog" role="alertdialog" aria-labelledby="clear-confirm-title">
          <p id="clear-confirm-title" class="text-display__confirm-text">确定要清空所有识别文本吗？</p>
          <div class="text-display__confirm-actions">
            <button class="text-display__confirm-btn text-display__confirm-btn--cancel" @click="cancelClear">
              取消
            </button>
            <button class="text-display__confirm-btn text-display__confirm-btn--confirm" @click="confirmClear">
              确定清空
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.text-display {
  width: 100%;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 12px;
  overflow: visible;
  position: relative;
}

.text-display__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  background-color: #f9fafb;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
}

.text-display__title {
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
}

.text-display__actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.text-display__polish-group {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.text-display__model-select {
  padding: 0.35rem 0.5rem;
  font-size: 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background-color: #ffffff;
  color: #374151;
  cursor: pointer;
  height: 34px;
}

.text-display__model-select:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.text-display__btn--polish {
  color: #7c3aed;
  border-color: #7c3aed;
}

.text-display__btn--polish:hover:not(:disabled) {
  background-color: #f5f3ff;
  color: #6d28d9;
}

.text-display__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.5rem 0.75rem;
  min-width: 44px;
  min-height: 44px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background-color: #ffffff;
  color: #6b7280;
  font-size: 0.8rem;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s, border-color 0.15s;
}

.text-display__btn:hover:not(:disabled) {
  background-color: #f3f4f6;
  color: #374151;
  border-color: #9ca3af;
}

.text-display__btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.text-display__btn--copy {
  color: var(--primary-color, #1a56db);
  border-color: var(--primary-color, #1a56db);
}

.text-display__btn--copy:hover:not(:disabled) {
  background-color: #eff6ff;
  color: #1e40af;
}

.text-display__content {
  padding: 1rem;
}

.text-display__textarea {
  width: 100%;
  min-height: 150px;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  font-family: inherit;
  font-size: 1rem;
  line-height: 1.8;
  color: #111827;
  white-space: pre-wrap;
  word-break: break-word;
  field-sizing: content;
}

.text-display__textarea::placeholder {
  color: var(--text-secondary, #6b7280);
  font-size: 0.9rem;
}

.text-display__interim {
  color: #9ca3af;
  font-style: italic;
  font-size: 0.95rem;
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px dashed var(--border-color, #e5e7eb);
}

/* Toast notification */
.text-display__toast {
  position: absolute;
  bottom: -3rem;
  left: 50%;
  transform: translateX(-50%);
  background-color: #065f46;
  color: #ffffff;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-size: 0.85rem;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 10;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}

/* Clear confirmation overlay */
.text-display__confirm-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.text-display__confirm-dialog {
  background-color: #ffffff;
  border-radius: 12px;
  padding: 1.5rem;
  max-width: 320px;
  width: 90%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.text-display__confirm-text {
  font-size: 0.95rem;
  color: #374151;
  margin-bottom: 1.25rem;
  text-align: center;
}

.text-display__confirm-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}

.text-display__confirm-btn {
  padding: 0.5rem 1.25rem;
  min-width: 44px;
  min-height: 44px;
  border-radius: 8px;
  font-size: 0.9rem;
  cursor: pointer;
  border: none;
  transition: background-color 0.15s;
}

.text-display__confirm-btn--cancel {
  background-color: #f3f4f6;
  color: #374151;
}

.text-display__confirm-btn--cancel:hover {
  background-color: #e5e7eb;
}

.text-display__confirm-btn--confirm {
  background-color: var(--danger-color, #dc2626);
  color: #ffffff;
}

.text-display__confirm-btn--confirm:hover {
  background-color: #b91c1c;
}

/* Fade transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
