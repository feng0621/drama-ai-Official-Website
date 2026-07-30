import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'

const installUrl =
  process.env.INSTALL_LANDING_URL || 'https://dramaverse.juverse.ai/#/install'
const assetsDirectory = fileURLToPath(new URL('../src/assets/layers/', import.meta.url))

const options = {
  errorCorrectionLevel: 'H',
  margin: 1,
  color: {
    dark: '#000000',
    light: '#ffffff',
  },
}

await Promise.all([
  QRCode.toFile(`${assetsDirectory}/qr-main.png`, installUrl, {
    ...options,
    width: 299,
  }),
  QRCode.toFile(`${assetsDirectory}/qr-footer.png`, installUrl, {
    ...options,
    width: 211,
  }),
])

console.log(`Generated install QR codes for ${installUrl}`)
