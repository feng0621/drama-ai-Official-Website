export type PhoneDeviceSignals = {
  userAgent: string
  userAgentDataMobile: boolean | undefined
  coarsePointer: boolean
  screenWidth: number
  screenHeight: number
}

export type MobilePlatform = 'ios' | 'android' | 'unsupported'

const TABLET_UA =
  /iPad|Tablet|PlayBook|Silk|Kindle|Nexus 7|Nexus 9|Nexus 10|Android(?!.*Mobile)/i
const PHONE_UA =
  /iPhone|iPod|Windows Phone|IEMobile|Opera Mini|Android.*Mobile|Mobile.*Firefox/i

export function isPhoneDevice(signals: PhoneDeviceSignals): boolean {
  if (TABLET_UA.test(signals.userAgent)) return false
  if (signals.userAgentDataMobile === true) return true
  if (PHONE_UA.test(signals.userAgent)) return true

  const shortSide = Math.min(signals.screenWidth, signals.screenHeight)
  const longSide = Math.max(signals.screenWidth, signals.screenHeight)
  return signals.coarsePointer && shortSide <= 600 && longSide <= 1_000
}

export function detectMobilePlatform(signals: PhoneDeviceSignals): MobilePlatform {
  if (!isPhoneDevice(signals)) return 'unsupported'
  if (/iPhone|iPod/i.test(signals.userAgent)) return 'ios'
  if (/Android/i.test(signals.userAgent)) return 'android'
  return 'unsupported'
}
