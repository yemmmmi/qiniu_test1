<script setup lang="ts">
import { ref } from 'vue'
import { COMMAND_MAP } from '../composables/useVoiceCommands'

const isExpanded = ref(false)

function toggleExpanded() {
  isExpanded.value = !isExpanded.value
}

/** 指令显示列表，将内部标识转换为用户友好的描述 */
const commandList = Object.entries(COMMAND_MAP).map(([keyword, action]) => {
  let description: string
  switch (action) {
    case '\n':
      description = '插入换行'
      break
    case 'DELETE_LAST':
      description = '删除最后一段'
      break
    default:
      description = `插入 ${action}`
  }
  return { keyword, description }
})
</script>

<template>
  <div class="command-reference">
    <button
      class="command-reference__toggle"
      @click="toggleExpanded"
      :aria-expanded="isExpanded"
      aria-controls="command-list"
    >
      <span class="command-reference__icon">🎤</span>
      <span class="command-reference__title">语音指令参考</span>
      <span class="command-reference__arrow" :class="{ 'command-reference__arrow--expanded': isExpanded }">
        ▶
      </span>
    </button>

    <div
      v-show="isExpanded"
      id="command-list"
      class="command-reference__content"
    >
      <p class="command-reference__hint">说出以下关键词即可执行对应操作：</p>
      <table class="command-reference__table">
        <thead>
          <tr>
            <th>语音指令</th>
            <th>效果</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="cmd in commandList" :key="cmd.keyword">
            <td class="command-reference__keyword">"{{ cmd.keyword }}"</td>
            <td>{{ cmd.description }}</td>
          </tr>
        </tbody>
      </table>
      <p class="command-reference__note">
        💡 标点会根据停顿和语气词自动插入（仅 Web Speech 模式）
      </p>
    </div>
  </div>
</template>

<style scoped>
.command-reference {
  width: 100%;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 8px;
  overflow: hidden;
  background-color: #fff;
}

.command-reference__toggle {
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

.command-reference__toggle:hover {
  background-color: #f9fafb;
}

.command-reference__icon {
  font-size: 1.1rem;
}

.command-reference__title {
  flex: 1;
  text-align: left;
  font-weight: 500;
}

.command-reference__arrow {
  font-size: 0.7rem;
  transition: transform 0.2s;
  color: #9ca3af;
}

.command-reference__arrow--expanded {
  transform: rotate(90deg);
}

.command-reference__content {
  padding: 0 1rem 1rem;
  border-top: 1px solid #f3f4f6;
}

.command-reference__hint {
  font-size: 0.8rem;
  color: #6b7280;
  margin: 0.75rem 0 0.5rem;
}

.command-reference__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

.command-reference__table th {
  text-align: left;
  padding: 0.4rem 0.5rem;
  border-bottom: 1px solid #e5e7eb;
  color: #6b7280;
  font-weight: 500;
  font-size: 0.8rem;
}

.command-reference__table td {
  padding: 0.4rem 0.5rem;
  border-bottom: 1px solid #f3f4f6;
}

.command-reference__keyword {
  font-weight: 500;
  color: var(--primary-color, #1a56db);
}

.command-reference__note {
  font-size: 0.78rem;
  color: #9ca3af;
  margin: 0.75rem 0 0;
  padding-top: 0.5rem;
  border-top: 1px solid #f3f4f6;
}
</style>
