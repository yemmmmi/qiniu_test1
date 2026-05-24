<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { getKeyDisplayName, setHotkeyListeningDisabled } from '../composables/useHotkey'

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
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 0.85rem;
}

.hotkey-settings__current {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.hotkey-settings__label {
  color: #6b7280;
}

.hotkey-settings__key {
  display: inline-block;
  padding: 0.15rem 0.5rem;
  background-color: #fff;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-family: monospace;
  font-size: 0.8rem;
  color: #374151;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.hotkey-settings__btn {
  padding: 0.3rem 0.75rem;
  background-color: #fff;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.8rem;
  color: #374151;
  cursor: pointer;
  transition: all 0.15s ease;
}

.hotkey-settings__btn:hover {
  background-color: #f3f4f6;
  border-color: #9ca3af;
}

.hotkey-settings__listening {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.hotkey-settings__prompt {
  color: #2563eb;
  font-weight: 500;
  animation: pulse-text 1.5s ease-in-out infinite;
}

@keyframes pulse-text {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.hotkey-settings__cancel {
  padding: 0.2rem 0.5rem;
  background: none;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 0.75rem;
  color: #6b7280;
  cursor: pointer;
}

.hotkey-settings__cancel:hover {
  background-color: #f3f4f6;
}
</style>
