<script setup lang="ts">
</script>

<template>
  <div id="app">
    <header class="app-header">
      <h1>语音输入法</h1>
      <p>支持 Web Speech API 和 Whisper 双引擎的在线语音转文字工具</p>
    </header>
    <main class="app-main">
      <p>应用加载成功，等待功能模块实现...</p>
    </main>
  </div>
</template>

<style scoped>
.app-header {
  text-align: center;
  padding: 2rem 1rem;
}

.app-header h1 {
  font-size: 1.8rem;
  color: #1a56db;
  margin-bottom: 0.5rem;
}

.app-header p {
  color: #6b7280;
  font-size: 0.95rem;
}

.app-main {
  max-width: 800px;
  margin: 0 auto;
  padding: 1rem;
}
</style>
