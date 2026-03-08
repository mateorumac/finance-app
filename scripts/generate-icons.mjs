/**
 * Generates crisp PWA icons by rendering the Easeful logo from SVG at full vector quality.
 */
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Logo SVG ────────────────────────────────────────────────────────────────
//
// Two-lobe leaf mark:
//  - Lower-left body: elongated, blue-dominant, tapers to a point at bottom-left
//  - Upper-right lobe: rounder, more protruding to the right, pink/lavender-dominant
//  - Fold crease where the two lobes meet, running diagonally lower-left → upper-right
//
const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 94">
  <defs>
    <!-- Main fill: blue at lower-left → lavender-pink at upper-right -->
    <linearGradient id="g" x1="12%" y1="85%" x2="88%" y2="8%">
      <stop offset="0%"   stop-color="#4068ec"/>
      <stop offset="42%"  stop-color="#7464e4"/>
      <stop offset="100%" stop-color="#c282e8"/>
    </linearGradient>
    <!-- Fold shadow: darker indigo, fading out toward both ends -->
    <linearGradient id="foldG" x1="85%" y1="15%" x2="15%" y2="85%">
      <stop offset="0%"   stop-color="#1a25a0" stop-opacity="0"/>
      <stop offset="30%"  stop-color="#1a25a0" stop-opacity="0.48"/>
      <stop offset="70%"  stop-color="#1e28a8" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#1a25a0" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="clip">
      <!-- Outer silhouette: tapered bottom-left, protruding upper-right lobe -->
      <path d="
        M 14,80
        C  4,68  1,50  5,34
        C  9,18 20, 6 36, 2
        C 48,-1 60,-1 72, 5
        C 84,11 96,24 99,42
        C102,58  92,76 76,84
        C 60,92  38,93 24,88
        C 19,86  15,82 14,80 Z
      "/>
    </clipPath>
  </defs>

  <!-- Outer silhouette -->
  <path d="
    M 14,80
    C  4,68  1,50  5,34
    C  9,18 20, 6 36, 2
    C 48,-1 60,-1 72, 5
    C 84,11 96,24 99,42
    C102,58  92,76 76,84
    C 60,92  38,93 24,88
    C 19,86  15,82 14,80 Z
  " fill="url(#g)"/>

  <!-- Fold shadow clipped to outer shape -->
  <g clip-path="url(#clip)">
    <path d="
      M 94,28
      C 80,36 64,46 48,58
      C 34,69 22,78 14,86
      L 22,90
      C 30,82 42,73 56,62
      C 72,50 88,40 100,32 Z
    " fill="url(#foldG)"/>
  </g>
</svg>`;

// ─── Background gradient ──────────────────────────────────────────────────────

function makeGradientBuffer(size) {
  const channels = 4;
  const buf = Buffer.alloc(size * size * channels);
  const r1 = 0x2e, g1 = 0x1f, b1 = 0x6e;
  const r2 = 0x13, g2 = 0x0e, b2 = 0x30;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x / (size - 1) + y / (size - 1)) / 2;
      const idx = (y * size + x) * channels;
      buf[idx]     = Math.round(r1 + (r2 - r1) * t);
      buf[idx + 1] = Math.round(g1 + (g2 - g1) * t);
      buf[idx + 2] = Math.round(b1 + (b2 - b1) * t);
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

// ─── Generator ───────────────────────────────────────────────────────────────

async function generateIcon(outputPath, canvasSize, logoSize) {
  const density = Math.ceil((logoSize * 4 / 100) * 72);

  const logo = await sharp(Buffer.from(LOGO_SVG), { density })
    .resize(logoSize, logoSize, {
      fit: 'contain',
      kernel: 'lanczos3',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  const gradBuf = makeGradientBuffer(canvasSize);
  const background = await sharp(gradBuf, {
    raw: { width: canvasSize, height: canvasSize, channels: 4 },
  }).png().toBuffer();

  const offset = Math.round((canvasSize - logoSize) / 2);

  await sharp(background)
    .composite([{ input: logo, top: offset, left: offset }])
    .png({ compressionLevel: 9 })
    .toFile(outputPath);

  console.log(`✓ ${outputPath} (${canvasSize}×${canvasSize}, logo ${logoSize}px)`);
}

await generateIcon(resolve(__dirname, '../public/pwa-512x512.png'),      512, 340);
await generateIcon(resolve(__dirname, '../public/pwa-192x192.png'),      192, 128);
await generateIcon(resolve(__dirname, '../public/apple-touch-icon.png'), 180, 120);
