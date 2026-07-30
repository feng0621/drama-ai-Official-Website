<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, type CSSProperties } from 'vue'
import manifest from '@/assets/layers/manifest.json'
import {
  trackDeviceView,
  trackPageLoadError,
  trackPageLoadSuccess,
  trackPageSlowLoad,
  trackScrollDepth,
  trackSectionView,
} from '@/utils/analytics'

type LayerStyle = {
  fontSize?: number
  fontWeight?: number | string
  fontFamily?: string
  textAlign?: string
  color?: string
  letterSpacing?: string
  textShadow?: string
  lineHeight?: number
  rich?: string
  whiteSpace?: string
  goldColor?: string
}

type ManifestLayer = {
  id: string
  name: string
  left: number
  top: number
  width: number
  height: number
  opacity: number
  kind: 'image' | 'text'
  file: string | null
  text: string | null
  style: LayerStyle | null
  paintOrder: number
  hidden?: boolean
  /** If set, clip image from top to this height (keep original asset, crop visually) */
  clipHeight?: number
  /** CSS mix-blend-mode for PSD-like fusion */
  blendMode?: string
  /** CSS mask-image for vertical fade (e.g. rect5 soft top / solid bottom) */
  maskGradient?: string
}

type TrackSection = {
  id: string
  top: number
  height: number
}

/** Invisible markers — each `id` is fired as its own GA4 event name when visible. */
const TRACK_SECTIONS: TrackSection[] = [
  { id: 'introduction', top: 0, height: 850 },
  { id: 'features', top: 868, height: 220 },
  { id: 'qr_app', top: 1914, height: 309 },
  { id: 'qr_scan', top: 2262, height: 140 },
  { id: 'red_packet', top: 2488, height: 324 },
  { id: 'benefits', top: 2829, height: 364 },
  { id: 'qr_customer_service', top: 3351, height: 280 },
]

const DESIGN_W = manifest.width
const DESIGN_H = manifest.height

const layerImages = import.meta.glob('@/assets/layers/*.png', {
  eager: true,
  import: 'default',
}) as Record<string, string>

function resolveSrc(file: string | null) {
  if (!file) return ''
  const hit = Object.entries(layerImages).find(([k]) => k.replace(/\\/g, '/').endsWith(`/${file}`))
  return hit?.[1] ?? ''
}

const layers = (manifest.layers as ManifestLayer[]).filter((l) => !l.hidden)

const viewport = ref<HTMLElement | null>(null)

function readViewportWidth() {
  const vv = window.visualViewport?.width
  const docW = document.documentElement.clientWidth || window.innerWidth
  const elW = viewport.value?.clientWidth ?? 0
  // Prefer the tighter width so the stage never overflows the visible screen.
  const candidates = [docW, vv, elW].filter((n): n is number => typeof n === 'number' && n > 0)
  return candidates.length ? Math.min(...candidates) : DESIGN_W
}

function calcScale(width: number) {
  if (width <= 0) return 1
  return Math.min(1, width / DESIGN_W)
}

const scale = ref(typeof window !== 'undefined' ? calcScale(window.innerWidth) : 1)

function updateScale() {
  const width = readViewportWidth()
  scale.value = calcScale(width)
  trackDeviceView(width)
}

function getScrollPercent() {
  const el = document.documentElement
  const scrollTop = window.scrollY || el.scrollTop
  const max = el.scrollHeight - el.clientHeight
  if (max <= 0) return 100
  return Math.min(100, (scrollTop / max) * 100)
}

function onScroll() {
  trackScrollDepth(getScrollPercent())
}

let ro: ResizeObserver | null = null
let sectionObserver: IntersectionObserver | null = null

const PAGE_LOAD_TIMEOUT_MS = 30_000
const PAGE_SLOW_LOAD_MS = 5_000

function waitForImage(img: HTMLImageElement) {
  if (img.complete && img.naturalWidth > 0) return Promise.resolve()
  if (img.complete && img.naturalWidth === 0) {
    return Promise.reject(new Error(img.currentSrc || img.src || 'image_decode_failed'))
  }
  return new Promise<void>((resolve, reject) => {
    const onLoad = () => {
      cleanup()
      resolve()
    }
    const onError = () => {
      cleanup()
      reject(new Error(img.currentSrc || img.src || 'image_load_failed'))
    }
    const cleanup = () => {
      img.removeEventListener('load', onLoad)
      img.removeEventListener('error', onError)
    }
    img.addEventListener('load', onLoad)
    img.addEventListener('error', onError)
  })
}

async function reportPageLoadOutcome() {
  await nextTick()
  const startedAt = performance.now()

  const missingFiles = layers
    .filter((l) => l.kind === 'image' && l.file && !resolveSrc(l.file))
    .map((l) => l.file as string)

  if (missingFiles.length) {
    trackPageLoadError(`missing_assets:${missingFiles.slice(0, 5).join(',')}`)
    return
  }

  const images = Array.from(viewport.value?.querySelectorAll('img') ?? [])
  if (!images.length) {
    trackPageLoadError('no_images_in_dom')
    return
  }

  const slowTimerId = window.setTimeout(() => {
    trackPageSlowLoad(PAGE_SLOW_LOAD_MS)
  }, PAGE_SLOW_LOAD_MS)

  let timedOut = false
  const timeoutId = window.setTimeout(() => {
    timedOut = true
    trackPageLoadError('load_timeout')
  }, PAGE_LOAD_TIMEOUT_MS)

  try {
    await Promise.all(images.map(waitForImage))
    if (!timedOut) {
      const elapsed = performance.now() - startedAt
      trackPageLoadSuccess({ image_count: images.length, duration_ms: Math.round(elapsed) })
      if (elapsed >= PAGE_SLOW_LOAD_MS) trackPageSlowLoad(elapsed)
    }
  } catch (err) {
    if (!timedOut) {
      const description = err instanceof Error ? err.message : 'image_load_failed'
      trackPageLoadError(description.slice(0, 100))
    }
  } finally {
    window.clearTimeout(slowTimerId)
    window.clearTimeout(timeoutId)
  }
}

onMounted(() => {
  updateScale()
  onScroll()
  ro = new ResizeObserver(updateScale)
  if (viewport.value) ro.observe(viewport.value)
  window.addEventListener('resize', updateScale)
  window.visualViewport?.addEventListener('resize', updateScale)
  window.addEventListener('scroll', onScroll, { passive: true })

  sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.35) continue
        const sectionId = (entry.target as HTMLElement).dataset.sectionId
        if (sectionId) trackSectionView(sectionId)
      }
    },
    { threshold: [0.35, 0.5] },
  )

  viewport.value
    ?.querySelectorAll<HTMLElement>('[data-section-id]')
    .forEach((el) => sectionObserver?.observe(el))

  void reportPageLoadOutcome()
})
onUnmounted(() => {
  ro?.disconnect()
  sectionObserver?.disconnect()
  window.removeEventListener('resize', updateScale)
  window.visualViewport?.removeEventListener('resize', updateScale)
  window.removeEventListener('scroll', onScroll)
})

const stageStyle = computed(() => ({
  width: `${DESIGN_W}px`,
  height: `${DESIGN_H}px`,
  transform: `translateX(-50%) scale(${scale.value})`,
}))

const shellStyle = computed(() => ({
  height: `${DESIGN_H * scale.value}px`,
}))

function sectionMarkerStyle(section: TrackSection): CSSProperties {
  return {
    position: 'absolute',
    left: 0,
    top: `${section.top}px`,
    width: '100%',
    height: `${section.height}px`,
    pointerEvents: 'none',
    opacity: 0,
  }
}

function layerBox(layer: ManifestLayer, opts?: { looseHeight?: boolean }): CSSProperties {
  const clipH = layer.clipHeight
  const mask = layer.maskGradient
  return {
    left: `${layer.left}px`,
    top: `${layer.top}px`,
    width: `${layer.width}px`,
    height: opts?.looseHeight ? 'auto' : `${clipH ?? layer.height}px`,
    minHeight: opts?.looseHeight ? `${layer.height}px` : undefined,
    opacity: layer.opacity,
    zIndex: layer.paintOrder + 1,
    overflow: clipH ? 'hidden' : undefined,
    mixBlendMode: (layer.blendMode as CSSProperties['mixBlendMode']) || undefined,
    WebkitMaskImage: mask || undefined,
    maskImage: mask || undefined,
  }
}

function textStyle(layer: ManifestLayer): CSSProperties {
  const s = layer.style || {}
  const nowrap = s.whiteSpace === 'nowrap'
  const centered = s.textAlign === 'center'
  const box = layerBox(layer, { looseHeight: true })
  return {
    ...box,
    width: nowrap ? 'max-content' : box.width,
    maxWidth: nowrap ? 'none' : undefined,
    left: centered && nowrap ? '50%' : box.left,
    transform: centered && nowrap ? 'translateX(-50%)' : undefined,
    fontSize: s.fontSize ? `${s.fontSize}px` : undefined,
    fontWeight: s.fontWeight,
    fontFamily: s.fontFamily,
    textAlign: (s.textAlign as CSSProperties['textAlign']) || 'left',
    color: s.color || '#fff',
    letterSpacing: s.letterSpacing,
    textShadow: s.textShadow,
    lineHeight: s.lineHeight,
    whiteSpace: nowrap ? 'nowrap' : ((s.whiteSpace as CSSProperties['whiteSpace']) || 'pre-wrap'),
    wordBreak: nowrap ? 'keep-all' : 'normal',
    overflowWrap: nowrap ? 'normal' : undefined,
    flexShrink: 0,
    justifyContent: centered ? 'center' : 'flex-start',
    alignItems: centered ? 'center' : 'stretch',
  }
}

function richHtml(layer: ManifestLayer) {
  const raw = (layer.text || '').replace(/\n/g, '<br>')
  const rich = layer.style?.rich
  const gold = layer.style?.goldColor || '#e8c86a'
  if (rich === 'register') {
    return raw.replace(
      /1000元/g,
      `<span class="gold" style="color:${gold};text-shadow:0 0 8px rgba(232,200,106,0.28)">1000元</span>`,
    )
  }
  if (rich === 'threshold') {
    return raw.replace(
      /^0\s*门槛/,
      `<span class="gold" style="color:${gold};text-shadow:0 0 8px rgba(232,200,106,0.28)">0 门槛</span>`,
    )
  }
  return raw
}
</script>

<template>
  <div ref="viewport" class="viewport">
    <div class="shell" :style="shellStyle">
      <div class="stage" :style="stageStyle">
        <div
          v-for="section in TRACK_SECTIONS"
          :key="section.id"
          class="track-section"
          :data-section-id="section.id"
          :style="sectionMarkerStyle(section)"
          aria-hidden="true"
        />
        <template v-for="layer in layers" :key="layer.id">
          <div
            v-if="layer.kind === 'image' && layer.file && layer.clipHeight"
            class="layer layer--clip"
            :style="layerBox(layer)"
          >
            <img
              class="layer__clip-img"
              :src="resolveSrc(layer.file)"
              :alt="layer.name"
              :style="{ width: `${layer.width}px`, height: `${layer.height}px` }"
              draggable="false"
            />
          </div>
          <img
            v-else-if="layer.kind === 'image' && layer.file"
            class="layer layer--image"
            :src="resolveSrc(layer.file)"
            :alt="layer.name"
            :style="layerBox(layer)"
            draggable="false"
          />
          <div
            v-else-if="layer.kind === 'text' && layer.text"
            class="layer layer--text"
            :class="{ 'layer--nowrap': layer.style?.whiteSpace === 'nowrap' }"
            :style="textStyle(layer)"
            v-html="richHtml(layer)"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.viewport {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  background: #05010f;
  overflow: hidden;
  position: relative;
  /* Avoid iOS rubber-band revealing sideways bleed */
  overscroll-behavior-x: none;
}

.shell {
  position: relative;
  width: 100%;
  overflow: hidden;
  /* Reserve scaled height so layout matches visual transform */
  will-change: height;
}

.stage {
  position: absolute;
  left: 50%;
  top: 0;
  transform-origin: top center;
  background: #05010f;
  font-family:
    'PingFang SC',
    'Noto Sans SC',
    'Microsoft YaHei',
    'Hiragino Sans GB',
    sans-serif;
  /* Layer assets are design-sized; never let global img rules shrink them */
  max-width: none;
}

.track-section {
  z-index: 0;
}

.layer {
  position: absolute;
  box-sizing: border-box;
  pointer-events: none;
  user-select: none;
}

.layer--image {
  display: block;
  object-fit: fill;
  max-width: none;
}

.layer--clip {
  pointer-events: none;
}

.layer__clip-img {
  display: block;
  max-width: none;
  object-fit: fill;
}

.layer--text {
  display: block;
}

.layer--nowrap {
  display: block !important;
  white-space: nowrap !important;
  width: max-content !important;
  max-width: none !important;
  word-break: keep-all !important;
  overflow-wrap: normal !important;
  flex-wrap: nowrap !important;
}

.layer--text :deep(.gold) {
  color: #e8c86a;
  text-shadow: 0 0 8px rgba(232, 200, 106, 0.28);
  white-space: nowrap;
}
</style>
