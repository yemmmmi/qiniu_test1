/**
 * 智能标点插入 composable
 * 为 Web Speech API 的识别结果自动添加中文标点符号
 *
 * 策略：
 * - 句末停顿 > 1.5s → 插入句号（。）
 * - 语气词检测（吗、呢、吧）→ 插入问号（？）
 * - 短句结尾无明确标点时 → 插入逗号（，）
 *
 * 注意：Whisper API 自带标点，无需额外处理
 */

/** 中文标点符号集合，用于检测文本是否已有标点 */
const CHINESE_PUNCTUATION = /[。，！？、；：""''（）《》【】…—·\.\,\!\?\;\:]$/

/** 语气词正则，匹配句末的疑问语气词 */
const QUESTION_TONE_WORDS = /[吗呢吧]$/

/** 停顿阈值（毫秒）：超过此值视为句子结束 */
const SENTENCE_PAUSE_THRESHOLD = 1500

/**
 * 处理标点插入
 * @param text - 识别到的文本片段
 * @param timeSinceLastResult - 距离上一次识别结果的时间间隔（毫秒）
 * @returns 添加标点后的文本
 */
export function processPunctuation(text: string, timeSinceLastResult: number): string {
  if (!text || text.trim().length === 0) {
    return text
  }

  const trimmedText = text.trimEnd()

  // 如果文本已经有标点，直接返回
  if (CHINESE_PUNCTUATION.test(trimmedText)) {
    return text
  }

  // 优先级 1：检测语气词 → 插入问号
  if (QUESTION_TONE_WORDS.test(trimmedText)) {
    return trimmedText + '？'
  }

  // 优先级 2：长停顿 → 插入句号
  if (timeSinceLastResult >= SENTENCE_PAUSE_THRESHOLD) {
    return trimmedText + '。'
  }

  // 优先级 3：短句结尾无标点 → 插入逗号
  // 仅对长度 >= 2 的文本添加逗号，避免单字后加逗号
  if (trimmedText.length >= 2) {
    return trimmedText + '，'
  }

  return text
}

/**
 * usePunctuation composable
 * 提供标点处理函数和上次结果时间追踪
 */
export function usePunctuation() {
  let lastResultTime: number = 0

  /**
   * 记录当前时间为最后一次结果时间
   */
  function markResultTime(): void {
    lastResultTime = Date.now()
  }

  /**
   * 获取距离上次结果的时间间隔
   */
  function getTimeSinceLastResult(): number {
    if (lastResultTime === 0) {
      return 0
    }
    return Date.now() - lastResultTime
  }

  /**
   * 处理文本并自动添加标点
   * @param text - 识别到的文本
   * @returns 添加标点后的文本
   */
  function addPunctuation(text: string): string {
    const timeSinceLastResult = getTimeSinceLastResult()
    const result = processPunctuation(text, timeSinceLastResult)
    markResultTime()
    return result
  }

  /**
   * 重置时间追踪（新会话开始时调用）
   */
  function reset(): void {
    lastResultTime = 0
  }

  return {
    addPunctuation,
    markResultTime,
    getTimeSinceLastResult,
    reset,
    processPunctuation,
  }
}
