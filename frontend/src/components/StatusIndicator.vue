<script setup lang="ts">
import type { RecordingStatus } from '../composables/useRecorder'

defineProps<{
  status: RecordingStatus
}>()
</script>

<template>
  <div class="status-indicator" :class="`status-${status}`" :aria-label="status === 'recording' ? '录音中' : status === 'processing' ? '处理中' : '空闲'">
    <span v-if="status === 'recording'" class="dot pulse"></span>
    <span v-else-if="status === 'processing'" class="spinner"></span>
    <span v-else class="dot static"></span>
  </div>
</template>

<style scoped>
.status-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
}

.dot {
  display: block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.dot.static {
  background-color: var(--text-secondary, #6b7280);
}

.dot.pulse {
  background-color: var(--danger-color, #dc2626);
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.4);
    opacity: 0.6;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.spinner {
  display: block;
  width: 12px;
  height: 12px;
  border: 2px solid var(--border-color, #e5e7eb);
  border-top-color: var(--primary-color, #1a56db);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
