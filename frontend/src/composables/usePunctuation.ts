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
const SENTENCE_PAUSE_THRESHOLD = 800

/** 常见连接词，在其前面断句 */
const CONJUNCTIONS = /(.{4,}?)(然后|但是|所以|因为|接下来|不过|而且|或者|如果|虽然|另外|同时|最后|首先|其次)/g

/** 句尾助词后跟新内容，可断句 */
const CLAUSE_BREAK = /([了的着过])([\u4e00-\u9fa5]{8,})/g

/** 最大无标点长度（兜底） */
const MAX_UNPUNCTUATED_LENGTH = 30

/**
 * 智能断句后处理
 * 对长文本在合理位置插入逗号，避免一整段无标点
 * @param text - 原始识别文本
 * @returns 断句后的文本
 */
export function postProcessText(text: string): string {
  if (!text || text.length < 10) return text

  // 如果已经有标点，不处理
  if (/[。，！？、；：]/.test(text)) return text

  let result = text

  // 策略 1：在连接词前插入逗号
  result = result.replace(CONJUNCTIONS, '$1，$2')

  // 策略 2：助词后跟长内容时断句
  result = result.replace(CLAUSE_BREAK, '$1，$2')

  // 策略 3：兜底 — 如果仍有超长无标点段，强制断句
  const segments = result.split(/[。，！？、；：]/)
  if (segments.some(seg => seg.length > MAX_UNPUNCTUATED_LENGTH)) {
    // 对超长段按每 15-20 字找合适位置断开
    result = breakLongSegments(result)
  }

  return result
}

/**
 * 对超长无标点段强制断句
 */
function breakLongSegments(text: string): string {
  let result = ''
  let count = 0

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    result += char
    count++

    // 遇到已有标点，重置计数
    if (/[。，！？、；：]/.test(char)) {
      count = 0
      continue
    }

    // 超过 25 字时，在"的""了""着""过""是""有"后断开
    if (count >= 25 && /[的了着过是有]/.test(char) && i < text.length - 1) {
      result += '，'
      count = 0
    }
  }

  return result
}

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
    // 先做智能断句后处理，再加末尾标点
    const processed = postProcessText(text)
    const result = processPunctuation(processed, timeSinceLastResult)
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
    postProcessText,
  }
}
