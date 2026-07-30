import type { MobilePlatform } from './phone-device'

export const H5_IOS_INSTALL_URL = 'https://h5-v1.juverse.ai/#/welcome?install=1'
export const INSTALL_LANDING_URL = 'https://dramaverse.juverse.ai/#/install'
export const ANDROID_APK_PATH = '/剧元宇宙-release.apk'

export function openH5IosInstall(): void {
  window.location.assign(H5_IOS_INSTALL_URL)
}

export function resolveInstallDestination(
  platform: MobilePlatform,
  websiteOrigin: string,
): string | null {
  if (platform === 'ios') return H5_IOS_INSTALL_URL
  if (platform === 'android') return new URL(ANDROID_APK_PATH, websiteOrigin).href
  return null
}
