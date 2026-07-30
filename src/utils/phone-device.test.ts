import { describe, expect, it } from 'vitest'
import { detectMobilePlatform, isPhoneDevice } from './phone-device'

describe('isPhoneDevice', () => {
  it('accepts iPhone', () => {
    expect(
      isPhoneDevice({
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
        userAgentDataMobile: undefined,
        coarsePointer: true,
        screenWidth: 390,
        screenHeight: 844,
      }),
    ).toBe(true)
  })

  it('accepts Android phones', () => {
    expect(
      isPhoneDevice({
        userAgent:
          'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
        userAgentDataMobile: true,
        coarsePointer: true,
        screenWidth: 412,
        screenHeight: 915,
      }),
    ).toBe(true)
  })

  it('rejects desktop browsers even when the window is narrow', () => {
    expect(
      isPhoneDevice({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
        userAgentDataMobile: false,
        coarsePointer: false,
        screenWidth: 1440,
        screenHeight: 900,
      }),
    ).toBe(false)
  })

  it('rejects iPad and Android tablets', () => {
    const common = {
      userAgentDataMobile: false,
      coarsePointer: true,
      screenWidth: 820,
      screenHeight: 1180,
    }

    expect(
      isPhoneDevice({
        ...common,
        userAgent:
          'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      }),
    ).toBe(false)

    expect(
      isPhoneDevice({
        ...common,
        userAgent:
          'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
      }),
    ).toBe(false)
  })

  it('accepts a small coarse-pointer device as a fallback', () => {
    expect(
      isPhoneDevice({
        userAgent: 'Unknown mobile browser',
        userAgentDataMobile: undefined,
        coarsePointer: true,
        screenWidth: 430,
        screenHeight: 932,
      }),
    ).toBe(true)
  })
})

describe('detectMobilePlatform', () => {
  it('distinguishes iOS and Android phones', () => {
    expect(
      detectMobilePlatform({
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
        userAgentDataMobile: undefined,
        coarsePointer: true,
        screenWidth: 390,
        screenHeight: 844,
      }),
    ).toBe('ios')

    expect(
      detectMobilePlatform({
        userAgent:
          'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
        userAgentDataMobile: true,
        coarsePointer: true,
        screenWidth: 412,
        screenHeight: 915,
      }),
    ).toBe('android')
  })

  it('returns unsupported for desktop and tablets', () => {
    expect(
      detectMobilePlatform({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
        userAgentDataMobile: false,
        coarsePointer: false,
        screenWidth: 1440,
        screenHeight: 900,
      }),
    ).toBe('unsupported')

    expect(
      detectMobilePlatform({
        userAgent:
          'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
        userAgentDataMobile: false,
        coarsePointer: true,
        screenWidth: 820,
        screenHeight: 1180,
      }),
    ).toBe('unsupported')
  })
})
