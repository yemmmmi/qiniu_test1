<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getHistory, deleteRecord, clearHistory, exportAsText } from '../utils/history'
import type { HistoryRecord } from '../utils/history'

const props = defineProps<{
  currentText: string
}>()

const emit = defineEmits<{
  load: [text: string]
}>()

const isExpanded = ref(false)
const records = ref<HistoryRecord[]>([])
const showClearConfirm = ref(false)

function toggleExpanded() {
  isExpanded.value = !isExpanded.value
  if (isExpanded.value) {
    refreshHistory()
  }
}

function refreshHistory() {
  records.value = getHistory().slice().reverse()
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()

  const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  if (isToday) {
    return `今天 ${time}`
  }
  const dateStr = date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
  return `${dateStr} ${time}`
}

function truncateText(text: string, maxLen = 40): string {
  if (text.length <= maxLen) return text
  return text.slice(0, maxLen) + '...'
}

function handleLoad(record: HistoryRecord) {
  emit('load', record.text)
}

function handleDelete(id: string) {
  deleteRecord(id)
  refreshHistory()
}

function handleClearAll() {
  showClearConfirm.value = true
}

function confirmClear() {
  clearHistory()
  records.value = []
  showClearConfirm.value = false
}

function cancelClear() {
  showClearConfirm.value = false
}

function handleExport() {
  if (props.currentText) {
    exportAsText(props.currentText)
  }
}

/** 外部调用刷新历史列表 */
function refresh() {
  refreshHistory()
}

onMounted(() => {
  refreshHistory()
})

defineExpose({ refresh })
</script>

<template>
  <div class="history-panel">
    <button
      class="history-panel__toggle"
      @click="toggleExpanded"
      :aria-expanded="isExpanded"
      aria-controls="history-content"
    >
      <span class="history-panel__icon">📋</span>
      <span class="history-panel__title">历史记录</span>
      <span class="history-panel__badge" v-if="records.length">{{ records.length }}</span>
      <span class="history-panel__arrow" :class="{ 'history-panel__arrow--expanded': isExpanded }">
        ▶
      </span>
    </button>

    <div
      v-show="isExpanded"
      id="history-content"
      class="history-panel__content"
    >
      <!-- 操作栏 -->
      <div class="history-panel__actions">
        <button
          class="history-panel__action-btn history-panel__action-btn--export"
          :disabled="!currentText"
          @click="handleExport"
          aria-label="导出当前文本为 txt 文件"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>导出文本</span>
        </button>
        <button
          class="history-panel__action-btn history-panel__action-btn--clear"
          :disabled="records.length === 0"
          @click="handleClearAll"
          aria-label="清空所有历史记录"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>清空全部</span>
        </button>
      </div>

      <!-- 历史列表 -->
      <div v-if="records.length === 0" class="history-panel__empty">
        暂无历史记录
      </div>
      <ul v-else class="history-panel__list">
        <li
          v-for="record in records"
          :key="record.id"
          class="history-panel__item"
        >
          <button class="history-panel__item-main" @click="handleLoad(record)" :aria-label="`加载记录: ${truncateText(record.text, 20)}`">
            <div class="history-panel__item-header">
              <span class="history-panel__item-time">{{ formatTime(record.timestamp) }}</span>
              <span class="history-panel__item-engine" :class="`history-panel__item-engine--${record.engine}`">
                {{ record.engine === 'webSpeech' ? 'Web Speech' : 'Whisper' }}
              </span>
            </div>
            <p class="history-panel__item-text">{{ truncateText(record.text) }}</p>
          </button>
          <button
            class="history-panel__item-delete"
            @click.stop="handleDelete(record.id)"
            :aria-label="`删除记录: ${truncateText(record.text, 20)}`"
          >
            ✕
          </button>
        </li>
      </ul>

      <!-- 清空确认对话框 -->
      <Transition name="fade">
        <div v-if="showClearConfirm" class="history-panel__confirm-overlay" @click.self="cancelClear">
          <div class="history-panel__confirm-dialog" role="alertdialog" aria-labelledby="history-clear-title">
            <p id="history-clear-title" class="history-panel__confirm-text">确定要清空所有历史记录吗？此操作不可撤销。</p>
            <div class="history-panel__confirm-actions">
              <button class="history-panel__confirm-btn history-panel__confirm-btn--cancel" @click="cancelClear">
                取消
              </button>
              <button class="history-panel__confirm-btn history-panel__confirm-btn--confirm" @click="confirmClear">
                确定清空
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>


<style scoped>
.history-panel {
  width: 100%;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 8px;
  overflow: hidden;
  background-color: #fff;
}

.history-panel__toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.75rem 1rem;
  min-height: 44px;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 0.9rem;
  color: var(--text-primary, #374151);
  transition: background-color 0.2s;
}

.history-panel__toggle:hover {
  background-color: #f9fafb;
}

.history-panel__icon {
  font-size: 1.1rem;
}

.history-panel__title {
  flex: 1;
  text-align: left;
  font-weight: 500;
}

.history-panel__badge {
  font-size: 0.7rem;
  background-color: var(--primary-color, #1a56db);
  color: #fff;
  padding: 0.1rem 0.4rem;
  border-radius: 9999px;
  min-width: 1.2rem;
  text-align: center;
}

.history-panel__arrow {
  font-size: 0.7rem;
  transition: transform 0.2s;
  color: #9ca3af;
}

.history-panel__arrow--expanded {
  transform: rotate(90deg);
}

.history-panel__content {
  padding: 0 1rem 1rem;
  border-top: 1px solid #f3f4f6;
}

.history-panel__actions {
  display: flex;
  gap: 0.5rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid #f3f4f6;
}

.history-panel__action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.4rem 0.7rem;
  min-height: 36px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background-color: #ffffff;
  color: #6b7280;
  font-size: 0.78rem;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s, border-color 0.15s;
}

.history-panel__action-btn:hover:not(:disabled) {
  background-color: #f3f4f6;
  color: #374151;
  border-color: #9ca3af;
}

.history-panel__action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.history-panel__action-btn--export {
  color: var(--primary-color, #1a56db);
  border-color: var(--primary-color, #1a56db);
}

.history-panel__action-btn--export:hover:not(:disabled) {
  background-color: #eff6ff;
  color: #1e40af;
}

.history-panel__action-btn--clear {
  color: var(--danger-color, #dc2626);
  border-color: var(--danger-color, #dc2626);
}

.history-panel__action-btn--clear:hover:not(:disabled) {
  background-color: #fef2f2;
  color: #b91c1c;
}

.history-panel__empty {
  text-align: center;
  padding: 1.5rem 0;
  color: #9ca3af;
  font-size: 0.85rem;
}

.history-panel__list {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
  max-height: 300px;
  overflow-y: auto;
}

.history-panel__item {
  display: flex;
  align-items: stretch;
  border-bottom: 1px solid #f3f4f6;
}

.history-panel__item:last-child {
  border-bottom: none;
}

.history-panel__item-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.6rem 0.5rem;
  border: none;
  background: none;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.15s;
  border-radius: 4px;
}

.history-panel__item-main:hover {
  background-color: #f9fafb;
}

.history-panel__item-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.history-panel__item-time {
  font-size: 0.72rem;
  color: #9ca3af;
}

.history-panel__item-engine {
  font-size: 0.65rem;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  font-weight: 500;
}

.history-panel__item-engine--webSpeech {
  background-color: #ecfdf5;
  color: #059669;
}

.history-panel__item-engine--whisper {
  background-color: #eef2ff;
  color: #6366f1;
}

.history-panel__item-text {
  font-size: 0.82rem;
  color: #374151;
  line-height: 1.4;
  margin: 0;
  word-break: break-all;
}

.history-panel__item-delete {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  min-height: 44px;
  border: none;
  background: none;
  color: #d1d5db;
  cursor: pointer;
  font-size: 0.8rem;
  transition: color 0.15s;
}

.history-panel__item-delete:hover {
  color: var(--danger-color, #dc2626);
}

/* 清空确认对话框 */
.history-panel__confirm-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.history-panel__confirm-dialog {
  background-color: #ffffff;
  border-radius: 12px;
  padding: 1.5rem;
  max-width: 320px;
  width: 90%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.history-panel__confirm-text {
  font-size: 0.95rem;
  color: #374151;
  margin-bottom: 1.25rem;
  text-align: center;
}

.history-panel__confirm-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}

.history-panel__confirm-btn {
  padding: 0.5rem 1.25rem;
  min-width: 44px;
  min-height: 44px;
  border-radius: 8px;
  font-size: 0.9rem;
  cursor: pointer;
  border: none;
  transition: background-color 0.15s;
}

.history-panel__confirm-btn--cancel {
  background-color: #f3f4f6;
  color: #374151;
}

.history-panel__confirm-btn--cancel:hover {
  background-color: #e5e7eb;
}

.history-panel__confirm-btn--confirm {
  background-color: var(--danger-color, #dc2626);
  color: #ffffff;
}

.history-panel__confirm-btn--confirm:hover {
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
