import sharp from 'sharp'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const jobs = [
  {
    input: resolve(__dirname, '../public/apple.svg'),
    output: resolve(__dirname, '../public/apple-touch-icon.png'),
    size: 180,
  },
  {
    input: resolve(__dirname, '../public/apple.svg'),
    output: resolve(__dirname, '../public/icon-192.png'),
    size: 192,
  },
  {
    input: resolve(__dirname, '../public/apple.svg'),
    output: resolve(__dirname, '../public/icon-512.png'),
    size: 512,
  },
  {
    input: resolve(__dirname, '../public/apple-smaller.svg'),
    output: resolve(__dirname, '../public/icon-192-maskable.png'),
    size: 192,
  },
  {
    input: resolve(__dirname, '../public/apple-smaller.svg'),
    output: resolve(__dirname, '../public/icon-512-maskable.png'),
    size: 512,
  },
]

for (const job of jobs) {
  await sharp(job.input, { limitInputPixels: false })
    .resize(job.size, job.size, {
      fit: 'contain',
      position: 'centre',
      kernel: sharp.kernel.lanczos3,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9, quality: 100, adaptiveFiltering: true, effort: 10 })
    .toFile(job.output)

  console.log(`generated ${job.output}`)
}
