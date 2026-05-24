import { ref, onUnmounted } from 'vue'

export type RecordingStatus = 'idle' | 'recording' | 'processing'

export function useRecorder() {
  const recordingStatus = ref<RecordingStatus>('idle')
  const error = ref<string | null>(null)

  let mediaRecorder: MediaRecorder | null = null
  let mediaStream: MediaStream | null = null
  let audioChunks: Blob[] = []

  /**
   * 请求麦克风权限并开始录音
   */
  async function startRecording(): Promise<void> {
    error.value = null

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          error.value = getMicPermissionGuidance()
        } else if (err.name === 'NotFoundError') {
          error.value = '未检测到麦克风设备，请检查麦克风连接'
        } else {
          error.value = `麦克风访问失败: ${err.message}`
        }
      } else {
        error.value = '麦克风访问失败，请检查设备和权限设置'
      }
      return
    }

    audioChunks = []

    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm'

    mediaRecorder = new MediaRecorder(mediaStream, { mimeType })

    mediaRecorder.ondataavailable = (event: BlobEvent) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data)
      }
    }

    mediaRecorder.onerror = () => {
      error.value = '录音过程中发生错误'
      recordingStatus.value = 'idle'
      releaseStream()
    }

    mediaRecorder.start()
    recordingStatus.value = 'recording'
  }

  /**
   * 停止录音并返回音频 Blob
   */
  function stopRecording(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        reject(new Error('录音未在进行中'))
        return
      }

      recordingStatus.value = 'processing'

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorder!.mimeType
        const audioBlob = new Blob(audioChunks, { type: mimeType })
        // 显式清理 audioChunks 释放内存
        audioChunks.length = 0
        audioChunks = []
        releaseStream()
        recordingStatus.value = 'idle'
        resolve(audioBlob)
      }

      mediaRecorder.stop()
    })
  }

  /**
   * 释放 MediaStream 资源
   */
  function releaseStream(): void {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop())
      mediaStream = null
    }
    mediaRecorder = null
  }

  // 组件卸载时自动清理资源
  onUnmounted(() => {
    if (recordingStatus.value === 'recording' && mediaRecorder) {
      mediaRecorder.stop()
    }
    releaseStream()
    // 清理残留的音频数据
    audioChunks.length = 0
    audioChunks = []
  })

  return {
    startRecording,
    stopRecording,
    recordingStatus,
    error,
  }
}

/**
 * 根据浏览器类型返回麦克风权限设置指引
 */
function getMicPermissionGuidance(): string {
  const ua = navigator.userAgent
  if (ua.includes('Edg/')) {
    return '麦克风权限被拒绝。请点击地址栏左侧的锁形图标 → 网站权限 → 麦克风 → 允许，然后刷新页面'
  } else if (ua.includes('Chrome/')) {
    return '麦克风权限被拒绝。请点击地址栏左侧的锁形图标 → 网站设置 → 麦克风 → 允许，然后刷新页面'
  } else if (ua.includes('Firefox/')) {
    return '麦克风权限被拒绝。请点击地址栏左侧的锁形图标 → 清除此网站的权限，然后刷新页面重新授权'
  } else if (ua.includes('Safari/') && !ua.includes('Chrome')) {
    return '麦克风权限被拒绝。请前往 Safari → 偏好设置 → 网站 → 麦克风，将本站设为"允许"'
  }
  return '麦克风权限被拒绝。请在浏览器设置中允许本站访问麦克风，然后刷新页面'
}
