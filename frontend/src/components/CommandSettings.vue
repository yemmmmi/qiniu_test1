<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  BUILT_IN_COMMANDS,
  DELETE_LAST,
  CLEAR_ALL,
  addCustomCommand,
  updateCustomCommand,
  removeCustomCommand,
  getCustomCommands,
  type CommandActionType,
} from '../composables/useVoiceCommands'
import { useAuth } from '../composables/useAuth'
import { syncToRemote } from '../composables/useConfigSync'

const isExpanded = ref(false)

// 添加表单状态
const newKeyword = ref('')
const newActionType = ref<CommandActionType>('insert')
const newInsertText = ref('')
const formError = ref('')

// 编辑状态
const editingKeyword = ref<string | null>(null)
const editKeyword = ref('')
const editActionType = ref<CommandActionType>('insert')
const editInsertText = ref('')
const editError = ref('')

/** 内置指令列表 */
const builtInList = computed(() =>
  Object.entries(BUILT_IN_COMMANDS).map(([keyword, action]) => ({
    keyword,
    description: getActionDescription(action),
    isBuiltIn: true,
  }))
)

/** 自定义指令列表 */
const customList = computed(() =>
  getCustomCommands().map((cmd) => ({
    keyword: cmd.keyword,
    actionType: cmd.actionType,
    insertText: cmd.insertText || '',
    description: getActionDescription(
      cmd.actionType === 'newline' ? '\n' :
      cmd.actionType === 'delete' ? DELETE_LAST :
      cmd.insertText || ''
    ),
    isBuiltIn: false,
  }))
)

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
      return action ? `插入 "${action}"` : '无操作'
  }
}

/** 操作类型选项 */
const actionTypeOptions = [
  { value: 'insert' as CommandActionType, label: '插入文本' },
  { value: 'newline' as CommandActionType, label: '换行' },
  { value: 'delete' as CommandActionType, label: '删除' },
]

function toggleExpanded() {
  isExpanded.value = !isExpanded.value
}

function handleAdd() {
  formError.value = ''

  const keyword = newKeyword.value.trim()
  if (!keyword) {
    formError.value = '请输入触发词'
    return
  }

  if (newActionType.value === 'insert' && !newInsertText.value.trim()) {
    formError.value = '请输入要插入的文本'
    return
  }

  const success = addCustomCommand(
    keyword,
    newActionType.value,
    newActionType.value === 'insert' ? newInsertText.value.trim() : undefined
  )

  if (!success) {
    if (keyword in BUILT_IN_COMMANDS) {
      formError.value = '不能覆盖内置指令'
    } else {
      formError.value = '该触发词已存在'
    }
    return
  }

  // 清空表单
  newKeyword.value = ''
  newInsertText.value = ''
  newActionType.value = 'insert'

  // 登录状态下同步到远端
  const { isLoggedIn } = useAuth()
  if (isLoggedIn.value) {
    syncToRemote()
  }
}

function handleDelete(keyword: string) {
  removeCustomCommand(keyword)
  // 登录状态下同步到远端
  const { isLoggedIn } = useAuth()
  if (isLoggedIn.value) {
    syncToRemote()
  }
}

function handleEdit(cmd: { keyword: string; actionType: CommandActionType; insertText: string }) {
  editingKeyword.value = cmd.keyword
  editKeyword.value = cmd.keyword
  editActionType.value = cmd.actionType
  editInsertText.value = cmd.insertText
  editError.value = ''
}

function handleEditSave() {
  editError.value = ''

  if (!editKeyword.value.trim()) {
    editError.value = '触发词不能为空'
    return
  }

  if (editActionType.value === 'insert' && !editInsertText.value.trim()) {
    editError.value = '请输入要插入的文本'
    return
  }

  const success = updateCustomCommand(
    editingKeyword.value!,
    editKeyword.value.trim(),
    editActionType.value,
    editActionType.value === 'insert' ? editInsertText.value.trim() : undefined
  )

  if (!success) {
    editError.value = '更新失败：触发词冲突或无效'
    return
  }

  editingKeyword.value = null

  // 登录状态下同步到远端
  const { isLoggedIn } = useAuth()
  if (isLoggedIn.value) {
    syncToRemote()
  }
}

function handleEditCancel() {
  editingKeyword.value = null
  editError.value = ''
}
</script>

<template>
  <div class="command-settings">
    <button
      class="command-settings__toggle"
      @click="toggleExpanded"
      :aria-expanded="isExpanded"
      aria-controls="command-settings-content"
    >
      <span class="command-settings__icon">🎤</span>
      <span class="command-settings__title">语音指令管理</span>
      <span class="command-settings__arrow" :class="{ 'command-settings__arrow--expanded': isExpanded }">
        ▶
      </span>
    </button>

    <div
      v-show="isExpanded"
      id="command-settings-content"
      class="command-settings__content"
    >
      <p class="command-settings__hint">说出以下关键词即可执行对应操作：</p>
      <!-- 指令列表 -->
      <div class="command-settings__list">
        <!-- 内置指令 -->
        <div
          v-for="cmd in builtInList"
          :key="cmd.keyword"
          class="command-settings__item"
        >
          <span class="command-settings__keyword">"{{ cmd.keyword }}"</span>
          <span class="command-settings__desc">{{ cmd.description }}</span>
          <span class="command-settings__badge command-settings__badge--builtin">内置</span>
        </div>

        <!-- 自定义指令 -->
        <div
          v-for="cmd in customList"
          :key="cmd.keyword"
          class="command-settings__item"
          :class="{ 'command-settings__item--editing': editingKeyword === cmd.keyword }"
        >
          <!-- 普通显示模式 -->
          <template v-if="editingKeyword !== cmd.keyword">
            <span class="command-settings__keyword">"{{ cmd.keyword }}"</span>
            <span class="command-settings__desc">{{ cmd.description }}</span>
            <span class="command-settings__badge command-settings__badge--custom">自定义</span>
            <button
              class="command-settings__edit-btn"
              @click="handleEdit(cmd)"
              :aria-label="`编辑指令 ${cmd.keyword}`"
            >
              ✎
            </button>
            <button
              class="command-settings__delete-btn"
              @click="handleDelete(cmd.keyword)"
              :aria-label="`删除指令 ${cmd.keyword}`"
            >
              ✕
            </button>
          </template>

          <!-- 编辑模式 -->
          <template v-else>
            <div class="command-settings__edit-form">
              <div class="command-settings__edit-row">
                <input
                  v-model="editKeyword"
                  type="text"
                  class="command-settings__input"
                  placeholder="触发词"
                />
                <select v-model="editActionType" class="command-settings__select">
                  <option v-for="opt in actionTypeOptions" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
              </div>
              <div v-if="editActionType === 'insert'" class="command-settings__edit-row">
                <input
                  v-model="editInsertText"
                  type="text"
                  class="command-settings__input command-settings__input--full"
                  placeholder="要插入的文本"
                />
              </div>
              <div class="command-settings__edit-row">
                <button class="command-settings__save-btn" @click="handleEditSave">保存</button>
                <button class="command-settings__cancel-btn" @click="handleEditCancel">取消</button>
              </div>
              <p v-if="editError" class="command-settings__error">{{ editError }}</p>
            </div>
          </template>
        </div>
      </div>

      <!-- 添加表单 -->
      <div class="command-settings__form">
        <h4 class="command-settings__form-title">添加指令</h4>
        <div class="command-settings__form-row">
          <input
            v-model="newKeyword"
            type="text"
            class="command-settings__input"
            placeholder="触发词（如：分段）"
            @keyup.enter="handleAdd"
          />
          <select v-model="newActionType" class="command-settings__select">
            <option v-for="opt in actionTypeOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>
        <div v-if="newActionType === 'insert'" class="command-settings__form-row">
          <input
            v-model="newInsertText"
            type="text"
            class="command-settings__input command-settings__input--full"
            placeholder="要插入的文本"
            @keyup.enter="handleAdd"
          />
        </div>
        <div class="command-settings__form-row">
          <button class="command-settings__add-btn" @click="handleAdd">
            添加
          </button>
        </div>
        <p v-if="formError" class="command-settings__error">{{ formError }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.command-settings {
  width: 100%;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 8px;
  overflow: hidden;
  background-color: #fff;
}

.command-settings__toggle {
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

.command-settings__toggle:hover {
  background-color: #f9fafb;
}

.command-settings__icon {
  font-size: 1.1rem;
}

.command-settings__title {
  flex: 1;
  text-align: left;
  font-weight: 500;
}

.command-settings__arrow {
  font-size: 0.7rem;
  transition: transform 0.2s;
  color: #9ca3af;
}

.command-settings__arrow--expanded {
  transform: rotate(90deg);
}

.command-settings__content {
  padding: 0.75rem 1rem 1rem;
  border-top: 1px solid #f3f4f6;
}

.command-settings__hint {
  font-size: 0.8rem;
  color: #6b7280;
  margin: 0 0 0.75rem;
}

.command-settings__list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.command-settings__item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.5rem;
  border-radius: 6px;
  background-color: #f9fafb;
  font-size: 0.85rem;
}

.command-settings__keyword {
  font-weight: 500;
  color: var(--primary-color, #1a56db);
  min-width: 60px;
}

.command-settings__desc {
  flex: 1;
  color: var(--text-secondary, #6b7280);
}

.command-settings__badge {
  font-size: 0.7rem;
  padding: 0.1rem 0.4rem;
  border-radius: 9999px;
  white-space: nowrap;
}

.command-settings__badge--builtin {
  background-color: #e5e7eb;
  color: #6b7280;
}

.command-settings__badge--custom {
  background-color: #dbeafe;
  color: #1d4ed8;
}

.command-settings__delete-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: none;
  color: #ef4444;
  cursor: pointer;
  border-radius: 4px;
  font-size: 0.8rem;
  transition: background-color 0.2s;
}

.command-settings__delete-btn:hover {
  background-color: #fee2e2;
}

.command-settings__edit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: none;
  color: #2563eb;
  cursor: pointer;
  border-radius: 4px;
  font-size: 0.85rem;
  transition: background-color 0.2s;
}

.command-settings__edit-btn:hover {
  background-color: #dbeafe;
}

.command-settings__item--editing {
  flex-direction: column;
  align-items: stretch;
  padding: 0.6rem 0.5rem;
}

.command-settings__edit-form {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  width: 100%;
}

.command-settings__edit-row {
  display: flex;
  gap: 0.5rem;
}

.command-settings__save-btn {
  padding: 0.3rem 0.8rem;
  background-color: #16a34a;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: background-color 0.2s;
  min-height: 32px;
}

.command-settings__save-btn:hover {
  background-color: #15803d;
}

.command-settings__cancel-btn {
  padding: 0.3rem 0.8rem;
  background-color: #e5e7eb;
  color: #374151;
  border: none;
  border-radius: 6px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: background-color 0.2s;
  min-height: 32px;
}

.command-settings__cancel-btn:hover {
  background-color: #d1d5db;
}

.command-settings__form {
  border-top: 1px solid #f3f4f6;
  padding-top: 0.75rem;
}

.command-settings__form-title {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-primary, #374151);
  margin: 0 0 0.5rem;
}

.command-settings__form-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.command-settings__input {
  flex: 1;
  padding: 0.4rem 0.6rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.85rem;
  outline: none;
  transition: border-color 0.2s;
}

.command-settings__input:focus {
  border-color: var(--primary-color, #1a56db);
}

.command-settings__input--full {
  width: 100%;
}

.command-settings__select {
  padding: 0.4rem 0.6rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.85rem;
  background-color: #fff;
  outline: none;
  cursor: pointer;
}

.command-settings__select:focus {
  border-color: var(--primary-color, #1a56db);
}

.command-settings__add-btn {
  padding: 0.4rem 1rem;
  background-color: var(--primary-color, #1a56db);
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  transition: background-color 0.2s;
  min-height: 36px;
}

.command-settings__add-btn:hover {
  background-color: #1e40af;
}

.command-settings__error {
  font-size: 0.8rem;
  color: #ef4444;
  margin: 0.25rem 0 0;
}
</style>
