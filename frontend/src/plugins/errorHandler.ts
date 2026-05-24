import type { App } from 'vue'
import { useToast } from '../composables/useToast'

/**
 * Vue 全局错误处理插件
 * - 捕获 Vue 组件内未处理的错误
 * - 捕获未处理的 Promise rejection
 * - 记录完整堆栈到 console，向用户显示友好 toast
 */
export function setupErrorHandler(app: App): void {
  const toast = useToast()

  // Vue 组件内未捕获错误
  app.config.errorHandler = (err, instance, info) => {
    console.error('[全局错误]', err)
    console.error('组件信息:', info)
    if (instance) {
      console.error('组件实例:', instance)
    }

    const message = err instanceof Error ? err.message : String(err)
    toast.error(`应用发生错误: ${message}`)
  }

  // 未处理的 Promise rejection
  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    console.error('[未处理的 Promise 错误]', event.reason)

    const message =
      event.reason instanceof Error ? event.reason.message : String(event.reason)
    toast.error(`异步操作失败: ${message}`)

    // 阻止默认行为（控制台报错），因为我们已经处理了
    event.preventDefault()
  })
}
