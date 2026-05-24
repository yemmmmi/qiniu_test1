<script setup lang="ts">
import { ref, onMounted } from 'vue'

export interface ToastProps {
  message: string
  type?: 'success' | 'error' | 'info' | 'warning'
  duration?: number
}

const props = withDefaults(defineProps<ToastProps>(), {
  type: 'info',
  duration: 3000,
})

const emit = defineEmits<{
  close: []
}>()

const visible = ref(false)

onMounted(() => {
  // Trigger enter animation
  requestAnimationFrame(() => {
    visible.value = true
  })

  if (props.duration > 0) {
    setTimeout(() => {
      close()
    }, props.duration)
  }
})

function close() {
  visible.value = false
  setTimeout(() => {
    emit('close')
  }, 300)
}

const iconMap: Record<string, string> = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
  warning: '⚠',
}
</script>

<template>
  <div
    class="toast"
    :class="[`toast--${type}`, { 'toast--visible': visible }]"
    role="status"
    aria-live="polite"
  >
    <span class="toast__icon">{{ iconMap[type] }}</span>
    <span class="toast__message">{{ message }}</span>
    <button class="toast__close" aria-label="关闭通知" @click="close">×</button>
  </div>
</template>

<style scoped>
.toast {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md, 8px);
  font-size: 0.875rem;
  box-shadow: var(--shadow-lg, 0 10px 15px -3px rgba(0, 0, 0, 0.1));
  pointer-events: auto;
  transform: translateX(100%);
  opacity: 0;
  transition: transform 0.3s ease, opacity 0.3s ease;
  max-width: 360px;
  width: 100%;
}

.toast--visible {
  transform: translateX(0);
  opacity: 1;
}

.toast--success {
  background-color: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}

.toast--error {
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}

.toast--info {
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}

.toast--warning {
  background-color: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
}

.toast__icon {
  font-size: 1rem;
  flex-shrink: 0;
  width: 20px;
  text-align: center;
}

.toast__message {
  flex: 1;
  line-height: 1.4;
}

.toast__close {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;
  border: none;
  background: none;
  font-size: 1.1rem;
  color: inherit;
  opacity: 0.6;
  cursor: pointer;
  border-radius: 4px;
  transition: opacity 0.15s, background-color 0.15s;
}

.toast__close:hover {
  opacity: 1;
  background-color: rgba(0, 0, 0, 0.05);
}

@media (max-width: 767px) {
  .toast {
    max-width: 100%;
    transform: translateY(-100%);
  }

  .toast--visible {
    transform: translateY(0);
  }
}
</style>
