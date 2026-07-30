<script setup lang="ts">
import { ref } from 'vue'
import { detectMobilePlatform, isPhoneDevice } from '@/utils/phone-device'

type NavigatorWithUserAgentData = Navigator & {
  userAgentData?: {
    mobile?: boolean
  }
  standalone?: boolean
}

const browserNavigator = navigator as NavigatorWithUserAgentData
const deviceSignals = {
  userAgent: browserNavigator.userAgent,
  userAgentDataMobile: browserNavigator.userAgentData?.mobile,
  coarsePointer: window.matchMedia('(pointer: coarse)').matches,
  screenWidth: window.screen.width,
  screenHeight: window.screen.height,
}
const isPhone = isPhoneDevice(deviceSignals)
const mobilePlatform = detectMobilePlatform(deviceSignals)
const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches || browserNavigator.standalone === true
const showInstallAction = isPhone && !isStandalone && mobilePlatform !== 'unsupported'
const androidApkUrl = (import.meta.env.VITE_ANDROID_APK_URL as string | undefined)?.trim() ?? ''
const installPromptOpen = ref(false)
const currentUrl = window.location.href
</script>

<template>
  <div v-if="isPhone" class="phone-app-shell">
    <router-view />

    <aside v-if="showInstallAction" class="install-action" aria-label="安装剧元宇宙">
      <button
        v-if="mobilePlatform === 'ios'"
        type="button"
        class="install-action__button"
        @click="installPromptOpen = true"
      >
        安装到 iPhone
      </button>

      <a
        v-else-if="androidApkUrl"
        class="install-action__button"
        :href="androidApkUrl"
        download
      >
        下载 Android APK
      </a>

      <button v-else type="button" class="install-action__button is-disabled" disabled>
        Android APK 暂未开放
      </button>
    </aside>

    <Teleport to="body">
      <div
        v-if="installPromptOpen"
        class="install-sheet"
        role="presentation"
        @click.self="installPromptOpen = false"
      >
        <section
          class="install-sheet__panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-sheet-title"
        >
          <div class="install-sheet__handle" aria-hidden="true"></div>
          <img class="install-sheet__icon" src="/app-icon.png" alt="" />
          <h2 id="install-sheet-title">安装剧元宇宙到 iPhone</h2>
          <ol>
            <li>请使用 Safari 打开此页面</li>
            <li>点击浏览器底部的“分享”按钮</li>
            <li>选择“添加到主屏幕”，再点击“添加”</li>
          </ol>
          <button
            type="button"
            class="install-sheet__close"
            @click="installPromptOpen = false"
          >
            我知道了
          </button>
        </section>
      </div>
    </Teleport>
  </div>

  <main v-else class="phone-gate" aria-labelledby="phone-gate-title">
    <section class="phone-gate__panel">
      <div class="phone-gate__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
          <path d="M10 5h4M11 18.5h2" />
        </svg>
      </div>

      <p class="phone-gate__eyebrow">剧元宇宙</p>
      <h1 id="phone-gate-title">请使用手机打开</h1>
      <p class="phone-gate__description">
        此页面仅支持手机访问。请在 iPhone 或 Android 手机浏览器中打开以下网址。
      </p>
      <div class="phone-gate__url" :title="currentUrl">{{ currentUrl }}</div>
    </section>
  </main>
</template>

<style scoped>
.phone-app-shell {
  min-height: 100svh;
}

.install-action {
  position: fixed;
  z-index: 80;
  right: 16px;
  bottom: calc(16px + env(safe-area-inset-bottom));
  left: 16px;
  pointer-events: none;
}

.install-action__button {
  width: min(100%, 460px);
  min-height: 52px;
  display: grid;
  place-items: center;
  margin: 0 auto;
  padding: 12px 20px;
  color: #fff;
  font: inherit;
  font-size: 16px;
  font-weight: 800;
  text-align: center;
  text-decoration: none;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 16px;
  background: linear-gradient(135deg, #9c36ff, #5848ff);
  box-shadow: 0 14px 38px rgba(45, 20, 104, 0.48);
  pointer-events: auto;
  cursor: pointer;
}

.install-action__button.is-disabled {
  color: rgba(255, 255, 255, 0.65);
  background: rgba(35, 29, 50, 0.92);
  cursor: not-allowed;
}

.install-sheet {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  align-items: flex-end;
  padding: 16px;
  color: #f8f6ff;
  background: rgba(3, 1, 8, 0.72);
  backdrop-filter: blur(8px);
}

.install-sheet__panel {
  width: min(100%, 480px);
  margin: 0 auto;
  padding: 12px 22px calc(22px + env(safe-area-inset-bottom));
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 24px;
  background: #14101f;
  box-shadow: 0 -20px 60px rgba(0, 0, 0, 0.4);
}

.install-sheet__handle {
  width: 42px;
  height: 4px;
  margin: 0 auto 20px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.24);
}

.install-sheet__icon {
  width: 72px;
  height: 72px;
  display: block;
  margin: 0 auto;
  border-radius: 16px;
}

.install-sheet h2 {
  margin: 14px 0 0;
  font-size: 21px;
  text-align: center;
}

.install-sheet ol {
  display: grid;
  gap: 12px;
  margin: 22px 0;
  padding-left: 24px;
  color: #d4cee1;
  font-size: 15px;
  line-height: 1.6;
}

.install-sheet__close {
  width: 100%;
  min-height: 48px;
  color: #fff;
  font: inherit;
  font-weight: 800;
  border: 0;
  border-radius: 14px;
  background: #7555ff;
  cursor: pointer;
}

.phone-gate {
  min-height: 100svh;
  display: grid;
  place-items: center;
  padding: 32px;
  color: #f4f1ff;
  background:
    radial-gradient(circle at 50% 0%, rgba(91, 71, 180, 0.22), transparent 42%),
    #07050d;
}

.phone-gate__panel {
  width: min(100%, 440px);
  text-align: center;
}

.phone-gate__icon {
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  margin: 0 auto 24px;
  color: #b9a7ff;
  border: 1px solid rgba(185, 167, 255, 0.28);
  border-radius: 18px;
  background: rgba(185, 167, 255, 0.08);
}

.phone-gate__icon svg {
  width: 34px;
  height: 34px;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
}

.phone-gate__eyebrow {
  margin: 0 0 10px;
  color: #a99dd2;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.18em;
}

.phone-gate h1 {
  margin: 0;
  font-size: clamp(28px, 4vw, 38px);
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.phone-gate__description {
  margin: 16px auto 0;
  color: #aaa5b7;
  font-size: 15px;
  line-height: 1.7;
}

.phone-gate__url {
  margin-top: 24px;
  padding: 12px 14px;
  overflow: hidden;
  color: #d8d1f2;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
}
</style>
