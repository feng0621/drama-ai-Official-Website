# Cross-domain H5 Installation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hand iPhone users from the official website to the H5 App and show origin-correct Safari Add to Home Screen instructions.

**Architecture:** The Website owns only the cross-origin handoff URL. The App owns PWA eligibility, standalone detection, handoff-query consumption, and the instruction sheet. Native Capacitor builds explicitly disable the PWA UI.

**Tech Stack:** Vue 3 Composition API, TypeScript, Vue Router hash history, Capacitor 8, Vitest, Web App Manifest.

## Global Constraints

- Official website: `https://dramaverse.juverse.ai/#/`
- H5 App: `https://h5-v1.juverse.ai/#/welcome`
- Safari can only install the current origin.
- Do not show PWA installation UI in IPA or APK builds.
- Do not change signed IPA, TestFlight, Android release, or Capacitor sync scripts.
- Android Website behavior remains the configured APK download.

---

### Task 1: Official website H5 handoff

**Files:**
- Create: `Website/src/utils/h5-install.ts`
- Create: `Website/src/utils/h5-install.test.ts`
- Modify: `Website/src/App.vue`

**Interfaces:**
- Produces: `H5_IOS_INSTALL_URL: string`
- Produces: `openH5IosInstall(): void`

- [ ] **Step 1: Write the failing URL test**

```ts
import { describe, expect, it } from 'vitest'
import { H5_IOS_INSTALL_URL } from './h5-install'

describe('H5_IOS_INSTALL_URL', () => {
  it('opens the H5 welcome route with the install handoff flag', () => {
    expect(H5_IOS_INSTALL_URL).toBe('https://h5-v1.juverse.ai/#/welcome?install=1')
  })
})
```

- [ ] **Step 2: Verify the test fails**

Run: `cd Website && npm test -- src/utils/h5-install.test.ts`

Expected: FAIL because `h5-install.ts` does not exist.

- [ ] **Step 3: Implement the handoff**

```ts
export const H5_IOS_INSTALL_URL = 'https://h5-v1.juverse.ai/#/welcome?install=1'

export function openH5IosInstall(): void {
  window.location.assign(H5_IOS_INSTALL_URL)
}
```

Replace the Website iOS button action with `openH5IosInstall()`. Remove the Website-local iOS instruction sheet because installing that origin would create the wrong Home Screen app.

- [ ] **Step 4: Verify Website**

Run: `cd Website && npm test && npm run build`

Expected: all tests pass and Vite production build exits 0.

### Task 2: H5 PWA eligibility and handoff query

**Files:**
- Create: `App/src/utils/pwaInstall.ts`
- Create: `App/src/utils/pwaInstall.test.ts`

**Interfaces:**
- Produces: `shouldShowIosPwaInstall(input): boolean`
- Produces: `hasInstallHandoff(hash: string): boolean`
- Produces: `removeInstallHandoff(hash: string): string`

- [ ] **Step 1: Write failing utility tests**

```ts
import { describe, expect, it } from 'vitest'
import {
  hasInstallHandoff,
  removeInstallHandoff,
  shouldShowIosPwaInstall,
} from './pwaInstall'

describe('iOS PWA install state', () => {
  it('shows only for iPhone web sessions outside standalone mode', () => {
    expect(shouldShowIosPwaInstall({ userAgent: 'iPhone', standalone: false, native: false })).toBe(true)
    expect(shouldShowIosPwaInstall({ userAgent: 'iPhone', standalone: true, native: false })).toBe(false)
    expect(shouldShowIosPwaInstall({ userAgent: 'iPhone', standalone: false, native: true })).toBe(false)
    expect(shouldShowIosPwaInstall({ userAgent: 'Android', standalone: false, native: false })).toBe(false)
  })

  it('consumes install=1 without changing the route', () => {
    expect(hasInstallHandoff('#/welcome?install=1')).toBe(true)
    expect(removeInstallHandoff('#/welcome?install=1')).toBe('#/welcome')
  })
})
```

- [ ] **Step 2: Verify tests fail**

Run: `cd App && npm test -- src/utils/pwaInstall.test.ts`

Expected: FAIL because `pwaInstall.ts` does not exist.

- [ ] **Step 3: Implement pure state helpers**

Implement exact iPhone, standalone, native-platform, and hash-query checks. Query removal must preserve unrelated hash query parameters.

- [ ] **Step 4: Verify tests pass**

Run: `cd App && npm test -- src/utils/pwaInstall.test.ts`

Expected: PASS.

### Task 3: App-owned iOS install prompt

**Files:**
- Create: `App/src/components/IosPwaInstallPrompt.vue`
- Modify: `App/src/App.vue`

**Interfaces:**
- Consumes: `shouldShowIosPwaInstall`, `hasInstallHandoff`, and `removeInstallHandoff`
- Consumes: `Capacitor.isNativePlatform(): boolean`

- [ ] **Step 1: Build the component**

The component must:

```ts
const eligible = shouldShowIosPwaInstall({
  userAgent: navigator.userAgent,
  standalone:
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true,
  native: Capacitor.isNativePlatform(),
})
```

It renders a fixed “安装到 iPhone” button only when eligible. On mount, `#/welcome?install=1` opens the sheet and is replaced with the same hash without `install=1`. The sheet says:

1. 请使用 Safari 打开此页面
2. 点击 Safari 底部“分享”
3. 选择“添加到主屏幕”，再点击“添加”

- [ ] **Step 2: Mount globally**

Add `<IosPwaInstallPrompt />` to `App/src/App.vue` after the router view gates so it remains available on `/welcome` without changing route components.

- [ ] **Step 3: Verify native isolation**

Run: `cd App && npm run typecheck && npm test`

Expected: typecheck passes; all tests pass; native mode returns false in the utility test.

### Task 4: H5 Manifest identity and release verification

**Files:**
- Modify: `App/public/manifest.webmanifest`
- Verify: `App/index.html`

- [ ] **Step 1: Anchor the Manifest to the H5 App**

Use:

```json
{
  "id": "/",
  "start_url": "/#/welcome",
  "scope": "/",
  "display": "standalone"
}
```

Keep the existing App-owned branding and Apple metadata.

- [ ] **Step 2: Verify all release paths**

Run:

```bash
cd App
npm run build
npm run h5:release
npm run cap:sync
```

Expected:
- Production build exits 0.
- H5 ZIP contains `manifest.webmanifest` and the icon.
- Capacitor sync exits 0, proving IPA/APK web assets remain valid.

- [ ] **Step 3: Verify both projects are clean**

Run:

```bash
cd Website && npm test && npm run build
cd ../App && npm test && npm run build
```

Expected: all tests and both production builds pass.

### Task 5: Hide App content from browser sessions

**Files:**
- Create: `App/src/components/BrowserInstallGate.vue`
- Delete: `App/src/components/IosPwaInstallPrompt.vue`
- Modify: `App/src/App.vue`
- Modify: `App/src/utils/pwaInstall.ts`
- Test: `App/src/utils/pwaInstall.test.ts`

**Interfaces:**
- Produces: `resolveAppLaunchMode(input): 'app' | 'ios-install' | 'blocked'`

- [ ] **Step 1: Test all launch modes**

Verify native IPA/APK and standalone PWA sessions return `app`, ordinary iPhone browsers return `ios-install`, and Android/iPad/desktop browsers return `blocked`.

- [ ] **Step 2: Gate the root router**

Render the existing App root only for `app`. Render `BrowserInstallGate` otherwise, so changing the hash route cannot expose App content.

- [ ] **Step 3: Render browser-only screens**

For `ios-install`, render only branded Safari Add to Home Screen instructions. For `blocked`, render only an iPhone-required message.

- [ ] **Step 4: Verify**

Run: `cd App && npm test && NODE_ENV=production npm run build:only && npm run cap:sync`

Expected: all tests pass, H5 builds, and native sync succeeds.
