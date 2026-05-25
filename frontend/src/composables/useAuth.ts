import { ref, computed } from 'vue'

const AUTH_TOKEN_KEY = 'voice-input-token'
const AUTH_USER_KEY = 'voice-input-user'
const API_BASE = 'http://localhost:8080'

const token = ref<string | null>(localStorage.getItem(AUTH_TOKEN_KEY))
const currentUser = ref<string | null>(localStorage.getItem(AUTH_USER_KEY))

/**
 * 解码 JWT payload（不做签名验证，仅用于读取过期时间）
 */
function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  try {
    const parts = jwt.split('.')
    if (parts.length !== 3) return null
    const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(payload)
  } catch {
    return null
  }
}

/**
 * 检查 token 是否已过期
 */
function isTokenExpired(jwt: string): boolean {
  const payload = decodeJwtPayload(jwt)
  if (!payload || typeof payload.exp !== 'number') return true
  // exp 是秒级时间戳
  return Date.now() >= payload.exp * 1000
}

// 初始化时检查 token 有效性
if (token.value && isTokenExpired(token.value)) {
  token.value = null
  currentUser.value = null
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
}

export function useAuth() {
  const isLoggedIn = computed(() => !!token.value && !isTokenExpired(token.value!))

  async function login(username: string, password: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: '登录失败' }))
      throw new Error(data.error || data.message || '登录失败')
    }

    const data = await res.json()
    token.value = data.token
    currentUser.value = username
    localStorage.setItem(AUTH_TOKEN_KEY, data.token)
    localStorage.setItem(AUTH_USER_KEY, username)
  }

  async function register(username: string, password: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: '注册失败' }))
      throw new Error(data.error || data.message || '注册失败')
    }
  }

  function logout() {
    token.value = null
    currentUser.value = null
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
  }

  return {
    token,
    currentUser,
    isLoggedIn,
    login,
    register,
    logout,
  }
}
