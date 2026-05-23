import { ref, onUnmounted } from 'vue'

/**
 * Web Speech API 封装 composable
 * 提供浏览器原生语音识别能力，支持实时流式转写
 */
export function useWebSpeech() {
  const finalText = ref<string>('')
  const interimText = ref<string>('')
  const isListening = ref<boolean>(false)
  const isSupported = ref<boolean>(false)
  const error = ref<string | null>(null)

  let recognition: SpeechRecognition | null = null

  // 浏览器兼容性检测
  const SpeechRecognitionAPI =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

  if (SpeechRecognitionAPI) {
    isSupported.value = true
  } else {
    isSupported.value = false
  }

  /**
   * 初始化 SpeechRecognition 实例并配置参数
   */
  function createRecognition(): SpeechRecognition | null {
    if (!SpeechRecognitionAPI) {
      error.value = '当前浏览器不支持 Web Speech API，请使用 Chrome 或 Edge 等支持此功能的浏览器'
      return null
    }

    const instance: SpeechRecognition = new SpeechRecognitionAPI()

    // 配置识别参数
    instance.continuous = true
    instance.interimResults = true
    instance.lang = 'zh-CN'

    // 处理识别结果
    instance.onresult = (event: SpeechRecognitionEvent) => {
      let interim = ''
      let final = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          final += transcript
        } else {
          interim += transcript
        }
      }

      // 累加最终结果
      if (final) {
        finalText.value += final
      }

      // 更新临时结果
      interimText.value = interim
    }

    // 处理错误事件
    instance.onerror = (event: SpeechRecognitionErrorEvent) => {
      switch (event.error) {
        case 'no-speech':
          error.value = '未检测到语音输入，请对着麦克风说话'
          break
        case 'audio-capture':
          error.value = '无法捕获音频，请检查麦克风设备'
          break
        case 'not-allowed':
          error.value = '麦克风权限被拒绝，请在浏览器设置中允许麦克风访问'
          break
        case 'network':
          error.value = '网络错误，语音识别服务不可用'
          break
        case 'aborted':
          // 用户主动停止，不视为错误
          break
        default:
          error.value = `语音识别错误: ${event.error}`
      }

      isListening.value = false
    }

    // 处理识别结束事件
    instance.onend = () => {
      // 如果仍处于监听状态（非用户主动停止），尝试重新启动
      // 这处理了 Web Speech API 自动停止的情况
      if (isListening.value) {
        try {
          instance.start()
        } catch {
          isListening.value = false
        }
      }
    }

    return instance
  }

  /**
   * 开始语音识别
   */
  function startRecognition(): void {
    if (!isSupported.value) {
      error.value = '当前浏览器不支持 Web Speech API，请使用 Chrome 或 Edge 等支持此功能的浏览器'
      return
    }

    error.value = null
    interimText.value = ''

    // 如果已有实例在运行，先停止
    if (recognition) {
      try {
        recognition.stop()
      } catch {
        // 忽略停止时的错误
      }
    }

    recognition = createRecognition()
    if (!recognition) return

    try {
      recognition.start()
      isListening.value = true
    } catch (err) {
      error.value = '启动语音识别失败，请重试'
      isListening.value = false
    }
  }

  /**
   * 停止语音识别
   */
  function stopRecognition(): void {
    isListening.value = false
    interimText.value = ''

    if (recognition) {
      try {
        recognition.stop()
      } catch {
        // 忽略停止时的错误
      }
      recognition = null
    }
  }

  // 组件卸载时自动清理
  onUnmounted(() => {
    stopRecognition()
  })

  return {
    startRecognition,
    stopRecognition,
    finalText,
    interimText,
    isListening,
    isSupported,
    error,
  }
}
