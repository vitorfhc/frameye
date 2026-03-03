import sharp from 'sharp'
import { mkdirSync } from 'fs'

const sizes = [16, 48, 128]

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="24" fill="#374151"/>
  <g transform="translate(64, 64)">
    <ellipse rx="36" ry="22" fill="none" stroke="white" stroke-width="6"/>
    <circle r="11" fill="white"/>
    <g stroke="white" stroke-width="4" fill="none" opacity="0.4">
      <path d="M-44,-30 L-44,-18"/>
      <path d="M-44,-30 L-32,-30"/>
      <path d="M44,-30 L44,-18"/>
      <path d="M44,-30 L32,-30"/>
      <path d="M-44,30 L-44,18"/>
      <path d="M-44,30 L-32,30"/>
      <path d="M44,30 L44,18"/>
      <path d="M44,30 L32,30"/>
    </g>
  </g>
</svg>`

mkdirSync('public/icons', { recursive: true })

for (const size of sizes) {
  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png()
    .toFile(`public/icons/icon${size}.png`)
  console.log(`Generated icon${size}.png`)
}
