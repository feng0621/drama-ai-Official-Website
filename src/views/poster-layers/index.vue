<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import manifest from '@/assets/layers/manifest.json'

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

const scale = ref(1)
const viewport = ref<HTMLElement | null>(null)

function updateScale() {
  const w = viewport.value?.clientWidth || window.innerWidth
  scale.value = Math.min(1, w / DESIGN_W)
}

let ro: ResizeObserver | null = null
onMounted(() => {
  updateScale()
  ro = new ResizeObserver(updateScale)
  if (viewport.value) ro.observe(viewport.value)
  window.addEventListener('resize', updateScale)
})
onUnmounted(() => {
  ro?.disconnect()
  window.removeEventListener('resize', updateScale)
})

const stageStyle = computed(() => ({
  width: `${DESIGN_W}px`,
  height: `${DESIGN_H}px`,
  transform: `translateX(-50%) scale(${scale.value})`,
}))

const shellStyle = computed(() => ({
  height: `${DESIGN_H * scale.value}px`,
}))

function layerBox(layer: ManifestLayer, opts?: { looseHeight?: boolean }) {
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
    mixBlendMode: (layer.blendMode as any) || undefined,
    WebkitMaskImage: mask || undefined,
    maskImage: mask || undefined,
  }
}

function textStyle(layer: ManifestLayer) {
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
    textAlign: (s.textAlign as 'left' | 'center' | 'right') || 'left',
    color: s.color || '#fff',
    letterSpacing: s.letterSpacing,
    textShadow: s.textShadow,
    lineHeight: s.lineHeight,
    whiteSpace: nowrap ? 'nowrap' : ((s.whiteSpace as any) || 'pre-wrap'),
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
    <nav class="mode-switch">
      <RouterLink class="mode-switch__link" to="/">图层拼装</RouterLink>
      <RouterLink class="mode-switch__link" to="/full">全图合成</RouterLink>
    </nav>

    <div class="shell" :style="shellStyle">
      <div class="stage" :style="stageStyle">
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
}

.shell {
  position: relative;
  width: 100%;
  overflow: hidden;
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
