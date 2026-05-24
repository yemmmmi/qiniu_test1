/**
 * 语音指令处理 composable
 * 在文本追加到 TextDisplay 之前拦截并处理语音指令
 *
 * 支持的指令：
 * - "换行" → 插入换行符 \n
 * - "删除" → 删除最后一个片段
 * - "句号" → 插入 。
 * - "逗号" → 插入 ，
 * - "问号" → 插入 ？
 * - "感叹号" → 插入 ！
 */

/** 特殊操作标识 */
export const DELETE_LAST = 'DELETE_LAST' as const

/** 指令映射表 */
export const COMMAND_MAP: Record<string, string> = {
  '换行': '\n',
  '删除': DELETE_LAST,
  '句号': '。',
  '逗号': '，',
  '问号': '？',
  '感叹号': '！',
}

/** 所有指令关键词列表 */
export const COMMAND_KEYWORDS = Object.keys(COMMAND_MAP)

/** 指令匹配正则：匹配文本中的指令关键词（完整匹配） */
const COMMAND_REGEX = new RegExp(
  `^(${COMMAND_KEYWORDS.join('|')})$`
)

export interface CommandResult {
  /** 处理后的文本（如果是标点指令则为标点字符，如果是换行则为 \n） */
  processedText: string
  /** 匹配到的指令名称，null 表示无指令 */
  command: string | null
}

/**
 * 处理语音指令
 * 检测识别文本是否为语音指令，如果是则返回对应的操作
 *
 * @param text - 识别到的文本片段
 * @param currentText - 当前已有的文本内容（用于删除操作）
 * @returns 处理结果，包含处理后的文本和匹配到的指令
 */
export function processCommands(text: string, _currentText: string): CommandResult {
  const trimmedText = text.trim()

  // 先尝试精确匹配
  if (COMMAND_REGEX.test(trimmedText)) {
    const action = COMMAND_MAP[trimmedText]

    if (action === DELETE_LAST) {
      return { processedText: '', command: '删除' }
    }

    return { processedText: action, command: trimmedText }
  }

  // 模糊匹配：文本可能带有标点（如"换行。"、"删除，"）
  // 仅当去除标点后的文本长度等于指令关键词长度时才触发，避免误匹配长句
  const textWithoutPunctuation = trimmedText.replace(/[。，！？、；：.,!?\s]/g, '')
  const matchedKeyword = COMMAND_KEYWORDS.find((kw) => textWithoutPunctuation === kw)
  if (matchedKeyword) {
    const action = COMMAND_MAP[matchedKeyword]

    if (action === DELETE_LAST) {
      return { processedText: '', command: '删除' }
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
  }
}
