import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
const svg = await fs.readFile(new URL('../public/icon.svg', import.meta.url))
for (const [file,size] of [['icon-192.png',192],['icon-512.png',512],['apple-touch-icon.png',180]]) {
  await sharp(svg).resize(size,size).png().toFile(fileURLToPath(new URL('../public/' + file, import.meta.url)))
}
const maskSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#214d40"/><g transform="translate(100 100) scale(.61)">${svg.toString().replace(/<svg[^>]*>/,'').replace('</svg>','')}</g></svg>`)
await sharp(maskSvg).png().toFile(fileURLToPath(new URL('../public/icon-maskable.png', import.meta.url)))
