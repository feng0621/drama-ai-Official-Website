<script setup lang="ts">
import posterFull from '@/assets/icons/poster-full.jpg'
</script>

<template>
  <div class="viewport">
    <nav class="mode-switch">
      <RouterLink class="mode-switch__link" to="/">图层拼装</RouterLink>
      <RouterLink class="mode-switch__link" to="/full">全图合成</RouterLink>
    </nav>

    <main class="poster">
      <h1 class="sr-only">剧元宇宙 DramaVerse — 快手APP官方支持</h1>
      <img
        class="poster__img"
        :src="posterFull"
        width="1080"
        height="3681"
        alt="剧元宇宙落地页：刷短剧赚现金，最高可领1000元。立即下载剧元宇宙APP。"
        decoding="async"
        fetchpriority="high"
      />
    </main>
  </div>
</template>

<style scoped>
.viewport {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  background: #05010f;
}

.poster {
  width: 100%;
  line-height: 0;
}

.poster__img {
  display: block;
  width: 100%;
  height: auto;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.mode-switch {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  gap: 8px;
  justify-content: center;
  padding: 10px 12px;
  background: rgba(5, 1, 15, 0.82);
  backdrop-filter: blur(10px);
}

.mode-switch__link {
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  border: 1px solid rgba(168, 85, 247, 0.35);
}

.mode-switch__link.router-link-active {
  color: #fff;
  background: rgba(168, 85, 247, 0.35);
  border-color: rgba(192, 132, 252, 0.7);
}
</style>
