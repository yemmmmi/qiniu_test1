<script setup lang="ts">
import { computed } from 'vue'
import { useAppStore } from '../stores/app'
import type { EngineType } from '../stores/app'

const appStore = useAppStore()

const currentEngine = computed(() => appStore.currentEngine)
const isDisabled = computed(() => appStore.recordingStatus !== 'idle')
const isBackendAvailable = computed(() => appStore.isBackendAvailable)

function selectEngine(engine: EngineType) {
  if (isDisabled.value) return
  if (engine === 'whisper' && !isBackendAvailable.value) return
  appStore.setEngine(engine)
}
</script>

<template>
  <div class="engine-selector" :class="{ 'engine-selector--disabled': isDisabled }">
    <span class="engine-selector__label">识别引擎：</span>
    <div class="engine-selector__options">
      <button
        class="engine-option"
        :class="{ 'engine-option--active': currentEngine === 'webSpeech' }"
        :disabled="isDisabled"
        @click="selectEngine('webSpeech')"
      >
        <span class="engine-option__icon">🎙️</span>
        <span class="engine-option__text">Web Speech (实时)</span>
      </button>

      <div class="engine-option-wrapper">
        <button
          class="engine-option"
          :class="{
            'engine-option--active': currentEngine === 'whisper',
            'engine-option--unavailable': !isBackendAvailable,
          }"
          :disabled="isDisabled || !isBackendAvailable"
          @click="selectEngine('whisper')"
        >
          <span class="engine-option__icon">🤖</span>
          <span class="engine-option__text">Whisper (高精度)</span>
        </button>
        <span v-if="!isBackendAvailable" class="engine-option__tooltip">
          后端服务不可用，无法使用 Whisper 引擎
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.engine-selector {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  justify-content: center;
  width: 100%;
}

.engine-selector--disabled {
  opacity: 0.6;
}

.engine-selector__label {
  font-size: 0.85rem;
  color: var(--text-secondary, #6b7280);
  white-space: nowrap;
}

.engine-selector__options {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
}

.engine-option-wrapper {
  position: relative;
}

.engine-option {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  border: 1.5px solid var(--border-color, #e5e7eb);
  border-radius: 8px;
  background-color: #fff;
  cursor: pointer;
  font-size: 0.85rem;
  color: var(--text-primary, #374151);
  transition: all 0.2s ease;
  min-height: 44px;
}

.engine-option:hover:not(:disabled) {
  border-color: var(--primary-color, #1a56db);
  background-color: #f0f5ff;
}

.engine-option--active {
  border-color: var(--primary-color, #1a56db);
  background-color: #eff6ff;
  color: var(--primary-color, #1a56db);
  font-weight: 500;
}

.engine-option--unavailable {
  opacity: 0.5;
  cursor: not-allowed;
}

.engine-option:disabled {
  cursor: not-allowed;
}

.engine-option__icon {
  font-size: 1rem;
}

.engine-option__text {
  white-space: nowrap;
}

.engine-option__tooltip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  background-color: #1f2937;
  color: #fff;
  font-size: 0.75rem;
  padding: 0.4rem 0.6rem;
  border-radius: 4px;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.2s ease;
  z-index: 10;
}

.engine-option-wrapper:hover .engine-option__tooltip {
  opacity: 1;
}

.engine-option__tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 4px solid transparent;
  border-top-color: #1f2937;
}
</style>
