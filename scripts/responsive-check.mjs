/**
 * One-off responsive check via Chrome CDP (Node 22 WebSocket).
 * Usage: node scripts/responsive-check.mjs
 */
import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const OUT = path.join(ROOT, '.responsive-check')
const CHROME =
  process.env.CHROME ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PAGE_URL = process.env.URL || 'http://localhost:5173/#/'
const DESIGN_W = 1080
const DESIGN_H = 3681

const SIZES = [
  { name: 'iphone-se', width: 320, height: 568, mobile: true },
  { name: 'iphone-375', width: 375, height: 812, mobile: true },
  { name: 'iphone-390', width: 390, height: 844, mobile: true },
  { name: 'ipad-768', width: 768, height: 1024, mobile: true },
  { name: 'desktop-1080', width: 1080, height: 900, mobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, mobile: false },
]

function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer()
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => resolve(port))
    })
    s.on('error', reject)
  })
}

async function waitJson(url, tries = 50) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url)
      if (res.ok) return res.json()
    } catch {}
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`CDP not ready: ${url}`)
}

class Cdp {
  constructor(ws) {
    this.ws = ws
    this.id = 0
    this.pending = new Map()
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString())
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(JSON.stringify(msg.error)))
        else resolve(msg.result)
      }
    })
  }
  send(method, params = {}) {
    const id = ++this.id
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }
}

async function connectPage(port) {
  const list = await waitJson(`http://127.0.0.1:${port}/json/list`)
  const page = list.find((p) => p.type === 'page' && p.webSocketDebuggerUrl)
  if (!page) throw new Error('no page target')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve)
    ws.addEventListener('error', reject)
  })
  return new Cdp(ws)
}

async function main() {
  await rm(OUT, { recursive: true, force: true })
  await mkdir(OUT, { recursive: true })
  const port = await freePort()
  const userData = path.join(OUT, `chrome-profile-${port}`)
  const chrome = spawn(
    CHROME,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userData}`,
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )

  try {
    await waitJson(`http://127.0.0.1:${port}/json/version`)
    const cdp = await connectPage(port)
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')

    const report = []

    for (const size of SIZES) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: size.width,
        height: size.height,
        deviceScaleFactor: 2,
        mobile: size.mobile,
      })
      await cdp.send('Page.navigate', { url: PAGE_URL })
      await new Promise((r) => setTimeout(r, 1800))
      await cdp.send('Runtime.evaluate', {
        expression: 'window.dispatchEvent(new Event("resize"))',
      })
      await new Promise((r) => setTimeout(r, 400))

      const evalResult = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const DESIGN_W = ${DESIGN_W}, DESIGN_H = ${DESIGN_H};
          const vp = document.querySelector('.viewport');
          const shell = document.querySelector('.shell');
          const stage = document.querySelector('.stage');
          const tf = stage ? getComputedStyle(stage).transform : '';
          const m = tf && tf.match(/matrix\\(([^)]+)\\)/);
          const scaleX = m ? +m[1].split(',')[0] : 1;
          const expected = Math.min(1, (vp?.clientWidth || window.innerWidth) / DESIGN_W);
          const br = stage?.getBoundingClientRect();
          const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          let maxBleed = 0;
          document.querySelectorAll('.layer').forEach(el => {
            const b = el.getBoundingClientRect();
            if (b.width === 0 && b.height === 0) return;
            maxBleed = Math.max(maxBleed, -b.left, b.right - document.documentElement.clientWidth);
          });
          return {
            innerWidth: window.innerWidth,
            viewportW: vp?.clientWidth ?? null,
            scaleX,
            expectedScale: expected,
            scaleOk: Math.abs(scaleX - expected) < 0.015,
            shellH: shell?.clientHeight ?? null,
            expectedShellH: Math.round(DESIGN_H * scaleX),
            shellOk: shell ? Math.abs(shell.clientHeight - Math.round(DESIGN_H * scaleX)) <= 2 : false,
            stageL: br ? +br.left.toFixed(1) : null,
            stageR: br ? +br.right.toFixed(1) : null,
            stageW: br ? +br.width.toFixed(1) : null,
            stageFits: br ? br.left >= -1 && br.right <= document.documentElement.clientWidth + 1 : false,
            overflowX,
            noPageOverflow: overflowX <= 0,
            maxBleed: +maxBleed.toFixed(1),
            layerCount: document.querySelectorAll('.layer').length,
            hasModeSwitch: !!document.querySelector('.mode-switch'),
          };
        })()`,
        returnByValue: true,
      })

      const metrics = evalResult.result.value
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
      })
      const shotPath = path.join(OUT, `${size.name}.png`)
      await writeFile(shotPath, Buffer.from(shot.data, 'base64'))

      const pass =
        metrics.scaleOk &&
        metrics.shellOk &&
        metrics.noPageOverflow &&
        metrics.stageFits &&
        !metrics.hasModeSwitch &&
        metrics.layerCount > 0

      report.push({ name: size.name, width: size.width, pass, metrics, shot: shotPath })
      console.log(
        `${pass ? 'PASS' : 'FAIL'} ${size.name} w=${size.width} scale=${Number(metrics.scaleX).toFixed(4)} ` +
          `overflowX=${metrics.overflowX} stageFits=${metrics.stageFits} layers=${metrics.layerCount} bleed=${metrics.maxBleed}`,
      )
      if (!pass) console.log('  details:', JSON.stringify(metrics))
    }

    const summaryPath = path.join(OUT, 'report.json')
    await writeFile(summaryPath, JSON.stringify(report, null, 2))
    const failed = report.filter((r) => !r.pass)
    console.log(`\nSummary: ${report.length - failed.length}/${report.length} passed`)
    console.log(`Report: ${summaryPath}`)
    if (failed.length) process.exitCode = 1
  } finally {
    chrome.kill()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
