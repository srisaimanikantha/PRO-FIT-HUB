import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { INITIAL_PRODUCTS } from '../src/data/products.js';

const ROOT = process.cwd();
const PROD_DIR = path.join(ROOT, 'public', 'images', 'products');
const OUT_DIR = path.join(ROOT, 'public', 'images', 'hero-cutouts');

function isLightBgPixel(r, g, b, lumaFloor = 222, chromaMax = 34) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma >= lumaFloor && max - min <= chromaMax;
}

function getPixelStats(data, idx) {
  const r = data[idx];
  const g = data[idx + 1];
  const b = data[idx + 2];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { r, g, b, luma, chroma: max - min };
}

async function createCutoutIfLightBg(srcPath, destPath) {
  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const total = width * height;

  const corners = [
    0,
    width - 1,
    (height - 1) * width,
    height * width - 1,
    Math.floor(width / 2),
    (height - 1) * width + Math.floor(width / 2),
  ];
  let lightBorderSamples = 0;
  for (const pIdx of corners) {
    const off = pIdx * channels;
    if (isLightBgPixel(data[off], data[off + 1], data[off + 2], 215, 38)) {
      lightBorderSamples++;
    }
  }

  if (lightBorderSamples < 4) {
    return { status: 'skipped-dark-bg' };
  }

  const out = Buffer.from(data);
  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const tryEnqueue = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    visited[p] = 1;
    const off = p * channels;
    if (isLightBgPixel(out[off], out[off + 1], out[off + 2], 224, 34)) {
      bgMask[p] = 1;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (qHead < qTail) {
    const p = queue[qHead++];
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x < width - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < height - 1) tryEnqueue(x, y + 1);
  }

  for (let p = 0; p < total; p++) {
    if (bgMask[p]) out[p * channels + 3] = 0;
  }

  const fringe = new Uint8Array(total);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (bgMask[p]) continue;
      if (bgMask[p - 1] || bgMask[p + 1] || bgMask[p - width] || bgMask[p + width]) {
        fringe[p] = 1;
      }
    }
  }

  for (let p = 0; p < total; p++) {
    if (!fringe[p]) continue;
    const off = p * channels;
    const { luma, chroma } = getPixelStats(out, off);
    if (luma >= 198 && chroma <= 42) {
      const alphaFactor = Math.max(0, Math.min(1, (242 - luma) / 44));
      out[off + 3] = Math.round(out[off + 3] * alphaFactor);
    }
  }

  let opaqueCount = 0;
  for (let p = 0; p < total; p++) {
    if (out[p * channels + 3] > 40) opaqueCount++;
  }
  const fgRatio = opaqueCount / total;
  if (fgRatio < 0.06 || fgRatio > 0.96) {
    return { status: fgRatio <= 0.06 ? 'skipped-empty-fg' : 'skipped-no-bg' };
  }

  await sharp(out, { raw: { width, height, channels } })
    .trim({ threshold: 8 })
    .resize(520, 520, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(destPath);

  return { status: 'created', fgRatio: Number(fgRatio.toFixed(2)) };
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stats = { created: 0, preserved: 0, skipped: 0, missingSource: 0 };
  const cutoutSlugs = [];

  for (const prod of INITIAL_PRODUCTS) {
    const srcPath = path.join(PROD_DIR, `${prod.slug}.webp`);
    const destPath = path.join(OUT_DIR, `${prod.slug}.webp`);

    if (fs.existsSync(destPath)) {
      stats.preserved++;
      cutoutSlugs.push(prod.slug);
      continue;
    }

    if (!fs.existsSync(srcPath)) {
      stats.missingSource++;
      continue;
    }

    try {
      const res = await createCutoutIfLightBg(srcPath, destPath);
      if (res.status === 'created') {
        stats.created++;
        cutoutSlugs.push(prod.slug);
      } else {
        stats.skipped++;
      }
    } catch {
      stats.skipped++;
    }
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), cutouts: cutoutSlugs }, null, 2)
  );

  console.log('=== PRO-FIT HUB Hero Cutouts Generator ===');
  console.log(`Created new cutouts: ${stats.created}`);
  console.log(`Preserved existing cutouts (never overwritten): ${stats.preserved}`);
  console.log(`Skipped (uses glossy disc fallback): ${stats.skipped}`);
  console.log(`Missing source files skipped: ${stats.missingSource}`);
}

run();

