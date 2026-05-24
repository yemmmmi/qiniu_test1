<script setup lang="ts">
import { computed } from 'vue'
import type { RecordingStatus } from '../stores/app'

const props = withDefaults(defineProps<{
  status: RecordingStatus
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  toggle: []
}>()

const buttonLabel = computed(() => {
  switch (props.status) {
    case 'idle':
      return '开始录音'
    case 'recording':
      return '停止录音'
    case 'processing':
      return '处理中...'
  }
})

const ariaLabel = computed(() => {
  switch (props.status) {
    case 'idle':
      return '点击开始语音录制'
    case 'recording':
      return '点击停止语音录制'
    case 'processing':
      return '正在处理录音，请稍候'
  }
})

const isDisabled = computed(() => props.status === 'processing' || props.disabled)
</script>

<template>
  <button
    class="record-button"
    :class="{
      'record-button--idle': status === 'idle',
      'record-button--recording': status === 'recording',
      'record-button--processing': status === 'processing',
    }"
    :disabled="isDisabled"
    :aria-label="ariaLabel"
    @click="emit('toggle')"
  >
    <span class="record-button__icon">
      <svg
        v-if="status === 'idle'"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="6" fill="currentColor" />
      </svg>
      <svg
        v-else-if="status === 'recording'"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
      </svg>
      <svg
        v-else
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        class="spinner-icon"
      >
        <circle
          cx="12"
          cy="12"
          r="8"
          stroke="currentColor"
          stroke-width="2"
          stroke-dasharray="40 20"
          fill="none"
        />
      </svg>
    </span>
    <span class="record-button__label">{{ buttonLabel }}</span>
  </button>
</template>

<style scoped>
.record-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 180px;
  min-height: 56px;
  padding: 0.875rem 2rem;
  border: none;
  border-radius: var(--radius-lg, 12px);
  font-size: 1.05rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.1s, box-shadow 0.2s;
  user-select: none;
}

.record-button:active:not(:disabled) {
  transform: scale(0.97);
}

/* Idle state - deep blue primary */
.record-button--idle {
  background-color: var(--primary-color, #1a56db);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(26, 86, 219, 0.3);
}

.record-button--idle:hover {
  background-color: var(--primary-hover, #1e40af);
  box-shadow: 0 6px 20px rgba(26, 86, 219, 0.4);
}

/* Recording state - red with breathing animation */
.record-button--recording {
  background-color: var(--danger-color, #dc2626);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(220, 38, 38, 0.3);
  animation: breathing 2s ease-in-out infinite;
}

.record-button--recording:hover {
  background-color: var(--danger-hover, #b91c1c);
}

/* Processing state - gray with loading */
.record-button--processing {
  background-color: #9ca3af;
  color: #ffffff;
  cursor: not-allowed;
  box-shadow: none;
}

/* Breathing animation for recording */
@keyframes breathing {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4);
    transform: scale(1);
  }
  50% {
    box-shadow: 0 0 0 14px rgba(220, 38, 38, 0);
    transform: scale(1.03);
  }
}

/* Spinner animation for processing */
.spinner-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.record-button__icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.record-button__label {
  white-space: nowrap;
}
</style>
