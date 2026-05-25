<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { getKeyDisplayName, setHotkeyListeningDisabled } from '../composables/useHotkey'
import { useAuth } from '../composables/useAuth'
import { syncToRemote } from '../composables/useConfigSync'

const props = defineProps<{
  currentHotkey: string
}>()

const emit = defineEmits<{
  (e: 'update', keyCode: string): void
}>()

const isListening = ref(false)

const hotkeyDisplayName = computed(() => getKeyDisplayName(props.currentHotkey))

function startListening() {
  // 延迟设置，避免当前 click 事件冒泡到 document 时触发 handleClickOutside
  setTimeout(() => {
    isListening.value = true
    setHotkeyListeningDisabled(true)
  }, 0)
}

function handleKeyDown(event: KeyboardEvent) {
  if (!isListening.value) return

  event.preventDefault()
  event.stopPropagation()

  // 忽略修饰键单独按下（Shift/Ctrl/Alt/Meta 单独按不设置）
  const ignoredKeys = ['Shift', 'Control', 'Alt', 'Meta']
  if (ignoredKeys.includes(event.key)) return

  isListening.value = false
  setHotkeyListeningDisabled(false)
  emit('update', event.code)

  // 登录状态下同步到远端
  const { isLoggedIn } = useAuth()
  if (isLoggedIn.value) {
    syncToRemote()
  }
}

function cancelListening() {
  isListening.value = false
  setHotkeyListeningDisabled(false)
}

// 点击外部取消监听
function handleClickOutside(event: MouseEvent) {
  if (isListening.value) {
    const target = event.target as HTMLElement
    if (!target.closest('.hotkey-settings')) {
      cancelListening()
    }
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeyDown, true)
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown, true)
  document.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div class="hotkey-settings">
    <div class="hotkey-settings__current">
      <span class="hotkey-settings__label">快捷键：</span>
      <kbd class="hotkey-settings__key">{{ hotkeyDisplayName }}</kbd>
    </div>
    <button
      v-if="!isListening"
      class="hotkey-settings__btn"
      @click="startListening"
    >
      修改快捷键
    </button>
    <div v-else class="hotkey-settings__listening">
      <span class="hotkey-settings__prompt">请按下新的快捷键...</span>
      <button class="hotkey-settings__cancel" @click="cancelListening">取消</button>
    </div>
  </div>
</template>

<style scoped>
.hotkey-settings {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  background-color: var(--bg-secondary, #f9fafb);
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: var(--radius-md, 8px);
  font-size: 0.85rem;
  flex-wrap: wrap;
  justify-content: center;
  width: 100%;
}

.hotkey-settings__current {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.hotkey-settings__label {
  color: var(--text-secondary, #6b7280);
}

.hotkey-settings__key {
  display: inline-block;
  padding: 0.15rem 0.5rem;
  background-color: #fff;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.8rem;
  color: var(--text-color, #374151);
  box-shadow: var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.05));
}

.hotkey-settings__btn {
  padding: 0.5rem 0.75rem;
  min-height: 44px;
  min-width: 44px;
  background-color: #fff;
  border: 1px solid #d1d5db;
  border-radius: var(--radius-sm, 6px);
  font-size: 0.8rem;
  color: var(--text-color, #374151);
  cursor: pointer;
  transition: all var(--transition-fast, 0.15s ease);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.hotkey-settings__btn:hover {
  background-color: var(--bg-tertiary, #f3f4f6);
  border-color: #9ca3af;
}

.hotkey-settings__listening {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hotkey-settings__prompt {
  color: var(--primary-color, #2563eb);
  font-weight: 500;
  animation: pulse-text 1.5s ease-in-out infinite;
}

@keyframes pulse-text {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.hotkey-settings__cancel {
  padding: 0.5rem 0.75rem;
  min-height: 44px;
  min-width: 44px;
  background: none;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 0.8rem;
  color: var(--text-secondary, #6b7280);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.hotkey-settings__cancel:hover {
  background-color: var(--bg-tertiary, #f3f4f6);
}

@media (max-width: 374px) {
  .hotkey-settings {
    padding: 0.5rem 0.75rem;
    gap: 0.5rem;
  }
}
</style>
