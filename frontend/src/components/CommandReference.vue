<script setup lang="ts">
import { ref, computed } from 'vue'
import { BUILT_IN_COMMANDS, DELETE_LAST, CLEAR_ALL, allCommands } from '../composables/useVoiceCommands'

const isExpanded = ref(false)

function toggleExpanded() {
  isExpanded.value = !isExpanded.value
}

/** 将 action 转换为用户友好的描述 */
function getActionDescription(action: string): string {
  switch (action) {
    case '\n':
      return '插入换行'
    case DELETE_LAST:
      return '删除最后一段'
    case CLEAR_ALL:
      return '清空所有文本'
    default:
      return `插入 ${action}`
  }
}

/** 指令显示列表，响应式合并内置 + 自定义 */
const commandList = computed(() =>
  Object.entries(allCommands.value).map(([keyword, action]) => ({
    keyword,
    description: getActionDescription(action),
    isCustom: !(keyword in BUILT_IN_COMMANDS),
  }))
)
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
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="cmd in commandList" :key="cmd.keyword">
            <td class="command-reference__keyword">"{{ cmd.keyword }}"</td>
            <td>{{ cmd.description }}</td>
            <td>
              <span
                v-if="cmd.isCustom"
                class="command-reference__custom-badge"
              >
                自定义
              </span>
            </td>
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

.command-reference__custom-badge {
  font-size: 0.7rem;
  padding: 0.1rem 0.4rem;
  border-radius: 9999px;
  background-color: #dbeafe;
  color: #1d4ed8;
  white-space: nowrap;
}

.command-reference__note {
  font-size: 0.78rem;
  color: #9ca3af;
  margin: 0.75rem 0 0;
  padding-top: 0.5rem;
  border-top: 1px solid #f3f4f6;
}
</style>
