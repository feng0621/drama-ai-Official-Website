import { describe, expect, it } from 'vitest'
import {
    ANDROID_APK_PATH,
    H5_IOS_INSTALL_URL,
    INSTALL_LANDING_URL,
    resolveInstallDestination,
} from './h5-install'

describe('H5_IOS_INSTALL_URL', () => {
  it('opens the H5 welcome route with the install handoff flag', () => {
    expect(H5_IOS_INSTALL_URL).toBe('https://h5-v1.juverse.ai/#/welcome?install=1')
  })
})

describe('install landing', () => {
  it('uses the official website as the shared QR destination', () => {
    expect(INSTALL_LANDING_URL).toBe('https://dramaverse.juverse.ai/#/install')
  })

  it('routes Android to the public APK and iPhone to H5 installation', () => {
    expect(resolveInstallDestination('android', 'https://dramaverse.juverse.ai')).toBe(
      new URL(ANDROID_APK_PATH, 'https://dramaverse.juverse.ai').href,
    )
    expect(resolveInstallDestination('ios', 'https://dramaverse.juverse.ai')).toBe(
      H5_IOS_INSTALL_URL,
    )
    expect(resolveInstallDestination('unsupported', 'https://dramaverse.juverse.ai')).toBeNull()
  })
})
