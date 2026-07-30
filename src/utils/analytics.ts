export type DeviceView = 'mobile' | 'desktop'

export type AnalyticsParams = Record<string, string | number | boolean | undefined>

declare global {
  interface Window {
    dataLayer: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

const MEASUREMENT_ID = 'G-J88Z111MJ6'
const MOBILE_MAX_WIDTH = 768

let initialized = false
let lastDeviceView: DeviceView | null = null
let debugMode = false

const firedScrollThresholds = new Set<number>()
const firedSections = new Set<string>()

export function getDeviceView(width: number): DeviceView {
  return width <= MOBILE_MAX_WIDTH ? 'mobile' : 'desktop'
}

export function isAnalyticsEnabled() {
  return Boolean(MEASUREMENT_ID)
}

function isPrivateHostname(hostname: string) {
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') return true
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true
  return false
}

/** DebugView: Vite DEV, LAN IP, or ?ga_debug=1 */
function resolveDebugMode() {
  if (typeof window === 'undefined') return Boolean(import.meta.env.DEV)
  const params = new URLSearchParams(window.location.search)
  if (params.get('ga_debug') === '1' || params.get('debug_mode') === 'true') return true
  if (import.meta.env.DEV) return true
  return isPrivateHostname(window.location.hostname)
}

function baseParams(extra?: AnalyticsParams): AnalyticsParams {
  const width =
    typeof window !== 'undefined'
      ? Math.min(
          window.visualViewport?.width || Number.POSITIVE_INFINITY,
          document.documentElement.clientWidth || window.innerWidth,
        )
      : undefined

  return {
    viewport_width: width != null && Number.isFinite(width) ? Math.round(width) : undefined,
    // Per-event debug_mode is more reliable for mobile DebugView than config alone.
    ...(debugMode ? { debug_mode: true } : {}),
    ...extra,
  }
}

/** Load gtag.js and configure GA4. */
export function initAnalytics() {
  if (initialized || typeof window === 'undefined' || !MEASUREMENT_ID) return
  initialized = true
  debugMode = resolveDebugMode()

  window.dataLayer = window.dataLayer || []
  // Must push `arguments` (not a rest-array) — same as Google's official snippet.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments)
  }

  window.gtag('js', new Date())
  window.gtag('config', MEASUREMENT_ID, {
    send_page_view: false,
    anonymize_ip: true,
    debug_mode: debugMode,
  })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
  script.onerror = () => {
    console.warn(
      '[GA] failed to load gtag.js — blocked by network/adblock/DNS? Events will not reach Google.',
    )
  }
  document.head.appendChild(script)

  if (import.meta.env.DEV) {
    console.info(
      '[GA] enabled',
      MEASUREMENT_ID,
      `| debug=${debugMode}`,
      `| host=${window.location.hostname}`,
      debugMode ? '| open GA DebugView and select this device from the dropdown' : '',
    )
  }
}

export function trackEvent(name: string, params?: AnalyticsParams) {
  if (!MEASUREMENT_ID || typeof window === 'undefined' || !window.gtag) return
  window.gtag('event', name, baseParams(params))
}

/** Landing / session entry. */
export function trackUserVisit(path = '/', title?: string) {
  trackEvent('user_visit', {
    page_path: path,
    page_title: title || document.title,
    page_location: window.location.href,
  })
}

/** Fire once as `mobile_view` or `desktop_view`. */
export function trackDeviceView(width: number) {
  const device = getDeviceView(width)
  if (device === lastDeviceView) return
  lastDeviceView = device
  trackEvent(device === 'mobile' ? 'mobile_view' : 'desktop_view', {
    viewport_width: Math.round(width),
  })
}

const SCROLL_THRESHOLDS = [25, 50, 75, 90, 100] as const

/**
 * Fires `scroll_25`, `scroll_50`, … once each.
 * GA4 event names cannot contain hyphens, so underscores are used.
 */
export function trackScrollDepth(percent: number) {
  const clamped = Math.max(0, Math.min(100, Math.floor(percent)))
  for (const threshold of SCROLL_THRESHOLDS) {
    if (clamped >= threshold && !firedScrollThresholds.has(threshold)) {
      firedScrollThresholds.add(threshold)
      trackEvent(`scroll_${threshold}`)
    }
  }
}

/** Fires the section id itself as the event name (e.g. `red_packet`, `benefits`). */
export function trackSectionView(sectionId: string) {
  if (firedSections.has(sectionId)) return
  firedSections.add(sectionId)
  trackEvent(sectionId)
}

let pageLoadOutcomeSent = false

/** Poster / page assets finished loading successfully. Fires once. */
export function trackPageLoadSuccess(params?: AnalyticsParams) {
  if (pageLoadOutcomeSent) return
  pageLoadOutcomeSent = true
  trackEvent('page_load_success', params)
}

/** Poster / page failed to load. Fires once (wins over success). */
export function trackPageLoadError(description: string) {
  if (pageLoadOutcomeSent) return
  pageLoadOutcomeSent = true
  trackEvent('page_load_error', { description })
}

let pageSlowLoadSent = false

/** Fired once if the page takes longer than 5s to become display-ready. */
export function trackPageSlowLoad(durationMs: number) {
  if (pageSlowLoadSent) return
  pageSlowLoadSent = true
  trackEvent('page_slow_load', { duration_ms: Math.round(durationMs) })
}

export function trackException(description: string, fatal = false) {
  trackEvent('exception', { description, fatal })
}
