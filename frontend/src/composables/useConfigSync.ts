/**
 * 配置云同步 composable
 * 登录后从远端拉取配置覆盖本地，配置变更时推送到远端
 * 未登录时降级为本地 localStorage
 */

import { useAuth } from './useAuth'
import { useAppStore } from '../stores/app'
import { useToast } from './useToast'
import {
  getCustomCommands,
  addCustomCommand,
  removeCustomCommand,
  type CustomCommand,
} from './useVoiceCommands'

const API_BASE = 'http://localhost:8080'
const HOTKEY_STORAGE_KEY = 'voice-input-hotkey'

export interface SyncConfig {
  hotkey: string
  customCommands: CustomCommand[]
  engine: 'webSpeech' | 'whisper'
}

/**
 * 从远端 GET 配置
 */
export async function fetchRemoteConfig(): Promise<SyncConfig | null> {
  const { token, isLoggedIn } = useAuth()
  if (!isLoggedIn.value || !token.value) return null

  const res = await fetch(`${API_BASE}/api/user/config`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token.value}`,
      'Content-Type': 'application/json',
    },
  })

  if (!res.ok) {
    throw new Error(`获取远端配置失败: ${res.status}`)
  }

  const data = await res.json()
  return data as SyncConfig
}

/**
 * 向远端 PUT 配置
 */
export async function saveRemoteConfig(config: SyncConfig): Promise<void> {
  const { token, isLoggedIn } = useAuth()
  if (!isLoggedIn.value || !token.value) return

  const res = await fetch(`${API_BASE}/api/user/config`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token.value}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(config),
  })

  if (!res.ok) {
    throw new Error(`保存远端配置失败: ${res.status}`)
  }
}

/**
 * 收集当前本地配置
 */
function gatherLocalConfig(): SyncConfig {
  const appStore = useAppStore()
  const hotkey = localStorage.getItem(HOTKEY_STORAGE_KEY) || 'Space'
  const customCommands = getCustomCommands()
  const engine = appStore.currentEngine

  return { hotkey, customCommands, engine }
}

/**
 * 将远端配置应用到本地状态
 */
function applyConfig(config: SyncConfig): void {
  const appStore = useAppStore()

  // 更新快捷键
  if (config.hotkey) {
    localStorage.setItem(HOTKEY_STORAGE_KEY, config.hotkey)
  }

  // 更新引擎
  if (config.engine === 'webSpeech' || config.engine === 'whisper') {
    appStore.setEngine(config.engine)
  }

  // 更新自定义指令：先清空再重建
  if (Array.isArray(config.customCommands)) {
    const existing = getCustomCommands()
    // 删除所有现有自定义指令
    for (const cmd of [...existing]) {
      removeCustomCommand(cmd.keyword)
    }
    // 添加远端指令
    for (const cmd of config.customCommands) {
      addCustomCommand(cmd.keyword, cmd.actionType, cmd.insertText)
    }
  }
}

/**
 * 登录后同步：拉取远端配置并覆盖本地
 */
export async function syncOnLogin(): Promise<void> {
  const toast = useToast()
  try {
    const remoteConfig = await fetchRemoteConfig()
    if (remoteConfig && (remoteConfig.hotkey || remoteConfig.customCommands || remoteConfig.engine)) {
      applyConfig(remoteConfig)
      toast.success('配置已同步')
    }
  } catch (e) {
    console.warn('配置同步失败:', e)
    toast.warning('配置同步失败，使用本地配置')
  }
}

/**
 * 将当前本地配置推送到远端（后台静默）
 */
export async function syncToRemote(): Promise<void> {
  const { isLoggedIn } = useAuth()
  if (!isLoggedIn.value) return

  const toast = useToast()
  try {
    const config = gatherLocalConfig()
    await saveRemoteConfig(config)
  } catch (e) {
    console.warn('配置上传失败:', e)
    toast.warning('配置上传失败')
  }
}

/**
 * useConfigSync composable 入口
 */
export function useConfigSync() {
  return {
    fetchRemoteConfig,
    saveRemoteConfig,
    syncOnLogin,
    syncToRemote,
  }
}
