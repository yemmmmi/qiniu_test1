/**
 * 语音指令处理 composable
 * 在文本追加到 TextDisplay 之前拦截并处理语音指令
 *
 * 支持的指令：
 * - "换行" → 插入换行符 \n
 * - "删除" → 删除最后一个片段
 * - "清空" → 删除所有文本
 * - "句号" → 插入 。
 * - "逗号" → 插入 ，
 * - "问号" → 插入 ？
 * - "感叹号" → 插入 ！
 * - 用户自定义指令 → 插入文本/换行/删除
 */

import { ref, computed } from 'vue'

/** 特殊操作标识 */
export const DELETE_LAST = 'DELETE_LAST' as const

/** 自定义指令操作类型 */
export type CommandActionType = 'insert' | 'newline' | 'delete'

/** 自定义指令数据结构 */
export interface CustomCommand {
  keyword: string
  actionType: CommandActionType
  /** 当 actionType 为 'insert' 时，要插入的文本 */
  insertText?: string
}

/** localStorage key */
const STORAGE_KEY = 'voice-input-custom-commands'

/** 清空操作标识 */
export const CLEAR_ALL = 'CLEAR_ALL' as const

/** 内置指令映射表 */
export const BUILT_IN_COMMANDS: Record<string, string> = {
  '换行': '\n',
  '删除': DELETE_LAST,
  '清空': CLEAR_ALL,
  '句号': '。',
  '逗号': '，',
  '问号': '？',
  '感叹号': '！',
}

/** 内置指令关键词列表 */
export const BUILT_IN_KEYWORDS = Object.keys(BUILT_IN_COMMANDS)

// --- 响应式自定义指令状态 ---

/** 从 localStorage 加载自定义指令 */
function loadCustomCommands(): CustomCommand[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (e) {
    console.warn('Failed to load custom commands from localStorage:', e)
  }
  return []
}

/** 保存自定义指令到 localStorage */
function saveCustomCommands(commands: CustomCommand[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(commands))
  } catch (e) {
    console.warn('Failed to save custom commands to localStorage:', e)
  }
}

/** 响应式自定义指令列表 */
const customCommands = ref<CustomCommand[]>(loadCustomCommands())

/** 将自定义指令转换为 action 字符串 */
function resolveCustomAction(cmd: CustomCommand): string {
  switch (cmd.actionType) {
    case 'newline':
      return '\n'
    case 'delete':
      return DELETE_LAST
    case 'insert':
      return cmd.insertText || ''
    default:
      return ''
  }
}

/** 合并后的所有指令映射（内置 + 自定义），响应式计算属性 */
export const allCommands = computed<Record<string, string>>(() => {
  const merged: Record<string, string> = { ...BUILT_IN_COMMANDS }
  for (const cmd of customCommands.value) {
    // 自定义指令不覆盖内置指令
    if (!(cmd.keyword in BUILT_IN_COMMANDS)) {
      merged[cmd.keyword] = resolveCustomAction(cmd)
    }
  }
  return merged
})

/** 所有指令关键词列表（响应式） */
export const allKeywords = computed<string[]>(() => Object.keys(allCommands.value))

/**
 * 添加自定义指令
 * @param keyword - 触发词
 * @param actionType - 操作类型
 * @param insertText - 当 actionType 为 'insert' 时要插入的文本
 * @returns 是否添加成功
 */
export function addCustomCommand(keyword: string, actionType: CommandActionType, insertText?: string): boolean {
  const trimmed = keyword.trim()
  if (!trimmed) return false

  // 不允许覆盖内置指令
  if (trimmed in BUILT_IN_COMMANDS) return false

  // 不允许重复
  const exists = customCommands.value.some(c => c.keyword === trimmed)
  if (exists) return false

  const newCmd: CustomCommand = { keyword: trimmed, actionType }
  if (actionType === 'insert' && insertText) {
    newCmd.insertText = insertText
  }

  customCommands.value.push(newCmd)
  saveCustomCommands(customCommands.value)
  return true
}

/**
 * 更新自定义指令
 * @param oldKeyword - 原触发词
 * @param newKeyword - 新触发词
 * @param actionType - 新操作类型
 * @param insertText - 当 actionType 为 'insert' 时要插入的文本
 * @returns 是否更新成功
 */
export function updateCustomCommand(
  oldKeyword: string,
  newKeyword: string,
  actionType: CommandActionType,
  insertText?: string
): boolean {
  const trimmedNew = newKeyword.trim()
  if (!trimmedNew) return false

  // 不允许修改为内置指令关键词
  if (trimmedNew in BUILT_IN_COMMANDS) return false

  // 找到原指令
  const index = customCommands.value.findIndex(c => c.keyword === oldKeyword)
  if (index === -1) return false

  // 如果关键词变了，检查新关键词是否与其他自定义指令冲突
  if (trimmedNew !== oldKeyword) {
    const conflict = customCommands.value.some(c => c.keyword === trimmedNew)
    if (conflict) return false
  }

  const updatedCmd: CustomCommand = { keyword: trimmedNew, actionType }
  if (actionType === 'insert' && insertText) {
    updatedCmd.insertText = insertText
  }

  customCommands.value.splice(index, 1, updatedCmd)
  saveCustomCommands(customCommands.value)
  return true
}

/**
 * 删除自定义指令
 * @param keyword - 要删除的触发词
 * @returns 是否删除成功
 */
export function removeCustomCommand(keyword: string): boolean {
  // 不允许删除内置指令
  if (keyword in BUILT_IN_COMMANDS) return false

  const index = customCommands.value.findIndex(c => c.keyword === keyword)
  if (index === -1) return false

  customCommands.value.splice(index, 1)
  saveCustomCommands(customCommands.value)
  return true
}

/**
 * 获取自定义指令列表
 */
export function getCustomCommands(): CustomCommand[] {
  return customCommands.value
}

// --- 保留向后兼容的导出 ---

/** 指令映射表（向后兼容，使用 allCommands 的当前值） */
export const COMMAND_MAP = BUILT_IN_COMMANDS

/** 所有指令关键词列表（向后兼容） */
export const COMMAND_KEYWORDS = BUILT_IN_KEYWORDS

export interface CommandResult {
  /** 处理后的文本（如果是标点指令则为标点字符，如果是换行则为 \n） */
  processedText: string
  /** 匹配到的指令名称，null 表示无指令 */
  command: string | null
}

/**
 * 处理语音指令
 * 检测识别文本是否为语音指令，如果是则返回对应的操作
 * 现在同时检查内置指令和用户自定义指令
 *
 * @param text - 识别到的文本片段
 * @param currentText - 当前已有的文本内容（用于删除操作）
 * @returns 处理结果，包含处理后的文本和匹配到的指令
 */
export function processCommands(text: string, _currentText: string): CommandResult {
  const trimmedText = text.trim()
  const currentAllCommands = allCommands.value
  const currentKeywords = Object.keys(currentAllCommands)

  // 构建动态正则
  if (currentKeywords.length === 0) {
    return { processedText: text, command: null }
  }

  const commandRegex = new RegExp(
    `^(${currentKeywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$`
  )

  // 先尝试精确匹配
  if (commandRegex.test(trimmedText)) {
    const action = currentAllCommands[trimmedText]

    if (action === DELETE_LAST) {
      return { processedText: '', command: '删除' }
    }

    if (action === CLEAR_ALL) {
      return { processedText: '', command: '清空' }
    }

    return { processedText: action, command: trimmedText }
  }

  // 模糊匹配：文本可能带有标点（如"换行。"、"删除，"）
  const textWithoutPunctuation = trimmedText.replace(/[。，！？、；：.,!?\s]/g, '')
  const matchedKeyword = currentKeywords.find((kw) => textWithoutPunctuation === kw)
  if (matchedKeyword) {
    const action = currentAllCommands[matchedKeyword]

    if (action === DELETE_LAST) {
      return { processedText: '', command: '删除' }
    }

    if (action === CLEAR_ALL) {
      return { processedText: '', command: '清空' }
    }

    return { processedText: action, command: matchedKeyword }
  }

  // 非指令文本，原样返回
  return {
    processedText: text,
    command: null,
  }
}

/**
 * 执行删除操作：删除最后一个片段
 * 片段以换行符、句号、逗号等标点为分隔
 *
 * @param currentText - 当前文本
 * @returns 删除最后片段后的文本
 */
export function deleteLastSegment(currentText: string): string {
  if (!currentText) return ''

  // 去除末尾的标点和空白
  const trimmed = currentText.replace(/[。，！？、；：\s]+$/, '')

  if (!trimmed) return ''

  // 找到最后一个标点的位置
  const segmentPattern = /[。，！？、；：\n][^。，！？、；：\n]*$/
  const match = trimmed.match(segmentPattern)

  if (match && match.index !== undefined) {
    // 保留到最后一个分隔符（含分隔符本身）
    return trimmed.slice(0, match.index + 1)
  }

  // 没有找到分隔符，清空全部文本
  return ''
}

/**
 * useVoiceCommands composable
 * 提供语音指令处理功能
 */
export function useVoiceCommands() {
  return {
    processCommands,
    deleteLastSegment,
    COMMAND_MAP,
    COMMAND_KEYWORDS,
    BUILT_IN_COMMANDS,
    BUILT_IN_KEYWORDS,
    allCommands,
    allKeywords,
    customCommands,
    addCustomCommand,
    updateCustomCommand,
    removeCustomCommand,
    getCustomCommands,
  }
}
