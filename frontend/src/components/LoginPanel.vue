<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuth } from '../composables/useAuth'
import { useToast } from '../composables/useToast'
import { syncOnLogin } from '../composables/useConfigSync'

const { isLoggedIn, currentUser, login, register, logout } = useAuth()
const toast = useToast()

const isOpen = ref(false)
const activeTab = ref<'login' | 'register'>('login')
const loading = ref(false)
const errorMsg = ref('')

// Form fields
const username = ref('')
const password = ref('')
const confirmPassword = ref('')

// Validation
const usernameError = computed(() => {
  if (!username.value) return ''
  return username.value.length < 3 ? '用户名至少 3 个字符' : ''
})

const passwordError = computed(() => {
  if (!password.value) return ''
  return password.value.length < 6 ? '密码至少 6 个字符' : ''
})

const confirmError = computed(() => {
  if (!confirmPassword.value) return ''
  return confirmPassword.value !== password.value ? '两次密码不一致' : ''
})

const isLoginValid = computed(() =>
  username.value.length >= 3 && password.value.length >= 6
)

const isRegisterValid = computed(() =>
  username.value.length >= 3 &&
  password.value.length >= 6 &&
  confirmPassword.value === password.value &&
  confirmPassword.value.length > 0
)

function resetForm() {
  username.value = ''
  password.value = ''
  confirmPassword.value = ''
  errorMsg.value = ''
}

function togglePanel() {
  isOpen.value = !isOpen.value
  if (!isOpen.value) resetForm()
}

async function handleLogin() {
  if (!isLoginValid.value || loading.value) return
  loading.value = true
  errorMsg.value = ''
  try {
    await login(username.value, password.value)
    toast.success('登录成功')
    resetForm()
    isOpen.value = false
    // 登录后拉取远端配置
    await syncOnLogin()
  } catch (e: unknown) {
    errorMsg.value = e instanceof Error ? e.message : '登录失败'
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  if (!isRegisterValid.value || loading.value) return
  loading.value = true
  errorMsg.value = ''
  try {
    await register(username.value, password.value)
    toast.success('注册成功，请登录')
    activeTab.value = 'login'
    confirmPassword.value = ''
    errorMsg.value = ''
  } catch (e: unknown) {
    errorMsg.value = e instanceof Error ? e.message : '注册失败'
  } finally {
    loading.value = false
  }
}

function handleLogout() {
  logout()
  // 退出登录时重置本地配置为默认值
  localStorage.setItem('voice-input-hotkey', 'Space')
  localStorage.removeItem('voice-input-custom-commands')
  toast.info('已退出登录，配置已重置为默认')
  // 刷新页面让所有组件重新初始化
  setTimeout(() => window.location.reload(), 500)
}
</script>

<template>
  <div class="login-panel">
    <!-- Header / Toggle -->
    <button class="login-panel__header" @click="togglePanel" :aria-expanded="isOpen">
      <span class="login-panel__icon">👤</span>
      <span v-if="isLoggedIn" class="login-panel__user">{{ currentUser }}</span>
      <span v-else class="login-panel__label">登录 / 注册</span>
      <span class="login-panel__arrow" :class="{ 'login-panel__arrow--open': isOpen }">▸</span>
    </button>

    <!-- Expanded content -->
    <div v-if="isOpen" class="login-panel__body">
      <!-- Logged in state -->
      <div v-if="isLoggedIn" class="login-panel__logged-in">
        <p class="login-panel__welcome">欢迎, <strong>{{ currentUser }}</strong></p>
        <button class="login-panel__logout-btn" @click="handleLogout">退出登录</button>
      </div>

      <!-- Not logged in: tabs -->
      <div v-else>
        <div class="login-panel__tabs">
          <button
            class="login-panel__tab"
            :class="{ 'login-panel__tab--active': activeTab === 'login' }"
            @click="activeTab = 'login'; errorMsg = ''"
          >登录</button>
          <button
            class="login-panel__tab"
            :class="{ 'login-panel__tab--active': activeTab === 'register' }"
            @click="activeTab = 'register'; errorMsg = ''"
          >注册</button>
        </div>

        <!-- Login form -->
        <form v-if="activeTab === 'login'" class="login-panel__form" @submit.prevent="handleLogin">
          <div class="login-panel__field">
            <input
              v-model="username"
              type="text"
              placeholder="用户名"
              autocomplete="username"
              class="login-panel__input"
            />
            <span v-if="usernameError" class="login-panel__field-error">{{ usernameError }}</span>
          </div>
          <div class="login-panel__field">
            <input
              v-model="password"
              type="password"
              placeholder="密码"
              autocomplete="current-password"
              class="login-panel__input"
            />
            <span v-if="passwordError" class="login-panel__field-error">{{ passwordError }}</span>
          </div>
          <p v-if="errorMsg" class="login-panel__error">{{ errorMsg }}</p>
          <button
            type="submit"
            class="login-panel__submit"
            :disabled="!isLoginValid || loading"
          >
            {{ loading ? '登录中...' : '登录' }}
          </button>
        </form>

        <!-- Register form -->
        <form v-if="activeTab === 'register'" class="login-panel__form" @submit.prevent="handleRegister">
          <div class="login-panel__field">
            <input
              v-model="username"
              type="text"
              placeholder="用户名"
              autocomplete="username"
              class="login-panel__input"
            />
            <span v-if="usernameError" class="login-panel__field-error">{{ usernameError }}</span>
          </div>
          <div class="login-panel__field">
            <input
              v-model="password"
              type="password"
              placeholder="密码"
              autocomplete="new-password"
              class="login-panel__input"
            />
            <span v-if="passwordError" class="login-panel__field-error">{{ passwordError }}</span>
          </div>
          <div class="login-panel__field">
            <input
              v-model="confirmPassword"
              type="password"
              placeholder="确认密码"
              autocomplete="new-password"
              class="login-panel__input"
            />
            <span v-if="confirmError" class="login-panel__field-error">{{ confirmError }}</span>
          </div>
          <p v-if="errorMsg" class="login-panel__error">{{ errorMsg }}</p>
          <button
            type="submit"
            class="login-panel__submit"
            :disabled="!isRegisterValid || loading"
          >
            {{ loading ? '注册中...' : '注册' }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-panel {
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: var(--radius-lg, 12px);
  background-color: var(--bg-secondary, #f9fafb);
  box-shadow: var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.05));
  overflow: hidden;
}

.login-panel__header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.75rem 1rem;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 0.9rem;
  color: var(--text-color, #1f2937);
  transition: background-color var(--transition-fast, 0.15s ease);
}

.login-panel__header:hover {
  background-color: var(--bg-tertiary, #f3f4f6);
}

.login-panel__icon {
  font-size: 1.1rem;
}

.login-panel__user {
  font-weight: 600;
  color: var(--primary-color, #1a56db);
}

.login-panel__label {
  color: var(--text-secondary, #6b7280);
}

.login-panel__arrow {
  margin-left: auto;
  font-size: 0.8rem;
  color: var(--text-muted, #9ca3af);
  transition: transform var(--transition-fast, 0.15s ease);
}

.login-panel__arrow--open {
  transform: rotate(90deg);
}

.login-panel__body {
  padding: 0 1rem 1rem;
}

.login-panel__logged-in {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 0;
}

.login-panel__welcome {
  font-size: 0.9rem;
  color: var(--text-color, #1f2937);
}

.login-panel__logout-btn {
  padding: 0.35rem 0.75rem;
  font-size: 0.8rem;
  border: 1px solid var(--danger-color, #dc2626);
  background-color: var(--danger-light, #fef2f2);
  color: var(--danger-color, #dc2626);
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  transition: background-color var(--transition-fast, 0.15s ease);
}

.login-panel__logout-btn:hover {
  background-color: var(--danger-color, #dc2626);
  color: #fff;
}

.login-panel__tabs {
  display: flex;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
  margin-bottom: 0.75rem;
}

.login-panel__tab {
  flex: 1;
  padding: 0.5rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  font-size: 0.85rem;
  color: var(--text-secondary, #6b7280);
  transition: all var(--transition-fast, 0.15s ease);
}

.login-panel__tab--active {
  color: var(--primary-color, #1a56db);
  border-bottom-color: var(--primary-color, #1a56db);
  font-weight: 600;
}

.login-panel__form {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.login-panel__field {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.login-panel__input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: var(--radius-sm, 6px);
  font-size: 0.85rem;
  outline: none;
  transition: border-color var(--transition-fast, 0.15s ease);
}

.login-panel__input:focus {
  border-color: var(--primary-color, #1a56db);
  box-shadow: 0 0 0 2px rgba(26, 86, 219, 0.1);
}

.login-panel__field-error {
  font-size: 0.75rem;
  color: var(--danger-color, #dc2626);
}

.login-panel__error {
  font-size: 0.8rem;
  color: var(--danger-color, #dc2626);
  text-align: center;
  padding: 0.25rem 0;
}

.login-panel__submit {
  padding: 0.6rem;
  background-color: var(--primary-color, #1a56db);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm, 6px);
  font-size: 0.85rem;
  cursor: pointer;
  transition: background-color var(--transition-fast, 0.15s ease);
}

.login-panel__submit:hover:not(:disabled) {
  background-color: var(--primary-hover, #1e40af);
}

.login-panel__submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
