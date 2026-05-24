import { ref, onMounted, onUnmounted } from 'vue'

const HOTKEY_STORAGE_KEY = 'voice-input-hotkey'
const DEFAULT_HOTKEY = 'Space'
const DEBOUNCE_MS = 150

/**
 * 判断当前焦点元素是否为输入框（input/textarea/contenteditable）
 */
function isInputFocused(): boolean {
  const el = document.activeElement
  if (!el) return false
  const tag = el.tagName.toLowerCase()
  if (tag === 'input' || tag === 'textarea') return true
  if ((el as HTMLElement).isContentEditable) return true
  return false
}

/**
 * 获取按键的显示名称
 */
export function getKeyDisplayName(code: string): string {
  const keyMap: Record<string, string> = {
    Space: '空格键',
    Enter: '回车键',
    ShiftLeft: '左Shift',
    ShiftRight: '右Shift',
    ControlLeft: '左Ctrl',
    ControlRight: '右Ctrl',
    AltLeft: '左Alt',
    AltRight: '右Alt',
    Backquote: '`',
    Tab: 'Tab',
    CapsLock: 'CapsLock',
    Escape: 'Esc',
  }

  if (keyMap[code]) return keyMap[code]

  // 功能键 F1-F12
  if (code.startsWith('F') && /^F\d+$/.test(code)) return code

  // 字母键 KeyA -> A
  if (code.startsWith('Key')) return code.slice(3)

  // 数字键 Digit0 -> 0
  if (code.startsWith('Digit')) return code.slice(5)

  // Numpad
  if (code.startsWith('Numpad')) return `小键盘${code.slice(6)}`

  return code
}

/**
 * 从 localStorage 读取保存的快捷键
 */
function loadHotkey(): string {
  try {
    const saved = localStorage.getItem(HOTKEY_STORAGE_KEY)
    return saved || DEFAULT_HOTKEY
  } catch {
    return DEFAULT_HOTKEY
  }
}

/**
 * 保存快捷键到 localStorage
 */
function saveHotkey(code: string): void {
  try {
    localStorage.setItem(HOTKEY_STORAGE_KEY, code)
  } catch {
    // localStorage 不可用时静默失败
  }
}

export interface UseHotkeyOptions {
  onStart: () => void
  onStop: () => void
}

// 全局标志：当 HotkeySettings 处于监听模式时，禁用快捷键触发
let hotkeyListeningDisabled = false

export function setHotkeyListeningDisabled(disabled: boolean): void {
  hotkeyListeningDisabled = disabled
}

export function useHotkey(options: UseHotkeyOptions) {
  const currentHotkey = ref<string>(loadHotkey())
  const isHotkeyActive = ref(false)

  let isKeyDown = false
  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  function setHotkey(keyCode: string): void {
    currentHotkey.value = keyCode
    saveHotkey(keyCode)
  }

  function handleKeyDown(event: KeyboardEvent): void {
    // 只响应配置的快捷键
    if (event.code !== currentHotkey.value) return

    // 快捷键设置模式中不触发
    if (hotkeyListeningDisabled) return

    // 输入框内不触发
    if (isInputFocused()) return

    // 防止默认行为（如空格滚动页面）
    event.preventDefault()

    // 防抖：如果已经按下，忽略重复的 keydown 事件（长按时浏览器会重复触发）
    if (isKeyDown) return

    // 防抖逻辑：避免快速按键重复触发
    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }

    isKeyDown = true
    isHotkeyActive.value = true
    options.onStart()
  }

  function handleKeyUp(event: KeyboardEvent): void {
    if (event.code !== currentHotkey.value) return

    if (!isKeyDown) return

    isKeyDown = false
    isHotkeyActive.value = false

    // 使用防抖延迟，避免快速按键重复触发
    debounceTimer = setTimeout(() => {
      debounceTimer = null
    }, DEBOUNCE_MS)

    options.onStop()
  }

  // 处理窗口失焦时的清理（防止按键卡住）
  function handleBlur(): void {
    if (isKeyDown) {
      isKeyDown = false
      isHotkeyActive.value = false
      options.onStop()
    }
  }

  onMounted(() => {
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeyDown)
    document.removeEventListener('keyup', handleKeyUp)
    window.removeEventListener('blur', handleBlur)
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }
  })

  return {
    currentHotkey,
    isHotkeyActive,
    setHotkey,
  }
}
