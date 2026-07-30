<script setup lang="ts">
import { onMounted } from 'vue'
import { detectMobilePlatform, isPhoneDevice } from '@/utils/phone-device'
import {
  ANDROID_APK_PATH,
  openH5IosInstall,
  resolveInstallDestination,
} from '@/utils/h5-install'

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
const androidApkUrl = new URL(ANDROID_APK_PATH, window.location.origin).href
const isInstallLanding = /^#\/install(?:[/?]|$)/.test(window.location.hash)
const installDestination = isInstallLanding
  ? resolveInstallDestination(mobilePlatform, window.location.origin)
  : null
const currentUrl = window.location.href

onMounted(() => {
  if (installDestination) window.location.replace(installDestination)
})
</script>

<template>
  <main
    v-if="isInstallLanding && installDestination"
    class="install-redirect"
    aria-labelledby="install-redirect-title"
  >
    <div class="install-redirect__spinner" aria-hidden="true"></div>
    <h1 id="install-redirect-title">正在准备安装</h1>
    <p>{{ mobilePlatform === 'android' ? '正在下载 Android APK…' : '正在打开 iPhone 安装教程…' }}</p>
  </main>

  <div
    v-else-if="isPhone"
    class="phone-app-shell"
    :class="{ 'phone-app-shell--with-install': showInstallAction }"
  >
    <router-view />

    <aside v-if="showInstallAction" class="install-action" aria-label="安装剧元宇宙">
      <button
        v-if="mobilePlatform === 'ios'"
        type="button"
        class="install-action__button"
        @click="openH5IosInstall"
      >
        下载剧元宇宙APP
      </button>

      <a v-else class="install-action__button" :href="androidApkUrl" download>
        下载剧元宇宙APP
      </a>
    </aside>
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
.install-redirect {
  min-height: 100svh;
  display: grid;
  align-content: center;
  justify-items: center;
  padding: 32px;
  color: #f4f1ff;
  text-align: center;
  background:
    radial-gradient(circle at 50% 20%, rgba(125, 74, 255, 0.28), transparent 42%),
    #07050d;
}

.install-redirect__spinner {
  width: 44px;
  height: 44px;
  margin-bottom: 20px;
  border: 3px solid rgba(255, 255, 255, 0.16);
  border-top-color: #9c6cff;
  border-radius: 50%;
  animation: install-spin 0.8s linear infinite;
}

.install-redirect h1 {
  margin: 0;
  font-size: 25px;
}

.install-redirect p {
  margin: 10px 0 0;
  color: #aaa5b7;
  font-size: 14px;
}

@keyframes install-spin {
  to {
    transform: rotate(360deg);
  }
}

.phone-app-shell {
  min-height: 100svh;
}

/* Reserve space so poster footer / QR can scroll above the fixed CTA */
.phone-app-shell--with-install {
  --install-cta-height: 52px;
  --install-cta-gap: 16px;
  padding-bottom: calc(
    var(--install-cta-height) + var(--install-cta-gap) * 2 + env(safe-area-inset-bottom)
  );
}

.install-action {
  position: fixed;
  z-index: 80;
  right: 16px;
  bottom: calc(var(--install-cta-gap, 16px) + env(safe-area-inset-bottom));
  left: 16px;
  pointer-events: none;
}

.install-action__button {
  width: min(100%, 460px);
  min-height: var(--install-cta-height, 52px);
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
