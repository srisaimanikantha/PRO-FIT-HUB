import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import sharp from 'sharp';
import { buildChecklist } from './check-images.js';

const force = process.argv.includes('--force');

const incomingDir = path.resolve('incoming-images');
const doneDir = path.join(incomingDir, 'done');
const productsDir = path.resolve('public/images/products');
fs.mkdirSync(incomingDir, { recursive: true });
fs.mkdirSync(doneDir, { recursive: true });
fs.mkdirSync(productsDir, { recursive: true });

const productsPath = path.resolve('src/data/products.js');
const { INITIAL_PRODUCTS } = await import(pathToFileURL(productsPath).href);

const STOP_WORDS = new Set(['for', 'with', 'and', 'the', 'of', 'in', 'pair', 'set', 'pack']);

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenize(str) {
  return normalizeText(str)
    .split(/\s+/)
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));
}

function bigrams(str) {
  const s = normalizeText(str).replace(/\s+/g, ' ');
  const set = new Set();
  for (let i = 0; i < s.length - 1; i += 1) {
    set.add(s.slice(i, i + 2));
  }
  return set;
}

function diceSimilarity(a, b) {
  if (!a || !b) return 0;
  const bgA = bigrams(a);
  const bgB = bigrams(b);
  if (bgA.size === 0 || bgB.size === 0) return 0;
  let inter = 0;
  for (const bg of bgA) {
    if (bgB.has(bg)) inter += 1;
  }
  return (2 * inter) / (bgA.size + bgB.size);
}

function scoreProduct(fileStem, product) {
  const fileNorm = normalizeText(fileStem);
  const prodNorm = normalizeText(`${product.brand} ${product.name}`);
  const slugNorm = normalizeText(product.slug);

  if (fileNorm === prodNorm || fileNorm === slugNorm) return 1;

  const fTokens = tokenize(fileStem);
  const brandTokens = tokenize(product.brand);
  const pTokens = tokenize(`${product.brand} ${product.name}`);

  if (fTokens.length === 0 || pTokens.length === 0) return 0;

  let tokenHits = 0;
  for (const ft of fTokens) {
    if (
      pTokens.some(
        (pt) => pt === ft || (ft.length >= 4 && (pt.startsWith(ft) || ft.startsWith(pt)))
      )
    ) {
      tokenHits += 1;
    }
  }

  const brandHit = brandTokens.some((bt) => fTokens.includes(bt)) ? 1 : 0;
  const precision = tokenHits / fTokens.length;
  const recall = tokenHits / pTokens.length;
  const tokenScore =
    precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const dice = diceSimilarity(fileNorm, prodNorm);

  // Reward strong token coverage and matching brand when multiple tokens are present
  return Math.min(1, tokenScore * 0.62 + dice * 0.25 + brandHit * 0.13);
}

const VALID_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const files = fs.readdirSync(incomingDir).filter((name) => {
  const full = path.join(incomingDir, name);
  if (!fs.statSync(full).isFile()) return false;
  return VALID_EXTS.has(path.parse(name).ext.toLowerCase());
});

let importedCount = 0;
let skippedCount = 0;
let unmatchedCount = 0;

if (files.length === 0) {
  console.log('No image files (.jpg, .jpeg, .png, .webp) found in /incoming-images.');
} else {
  for (const file of files) {
    const parsed = path.parse(file);
    const ranked = INITIAL_PRODUCTS.map((p) => ({
      product: p,
      score: scoreProduct(parsed.name, p),
    })).sort((a, b) => b.score - a.score);

    const best = ranked[0];
    const second = ranked[1];
    const gap = best && second ? best.score - second.score : 1;
    const isExact = best && best.score >= 0.96;
    const isConfident =
      isExact || (best && best.score >= 0.48 && (gap >= 0.06 || best.score >= 0.72));

    if (!isConfident) {
      unmatchedCount += 1;
      const closest = ranked
        .slice(0, 3)
        .map((r) => `${r.product.brand} ${r.product.name}`)
        .join(', ');
      console.log(`Unmatched: ${file}. Closest products: ${closest}`);
      continue;
    }

    const match = best.product;
    const targetPath = path.join(productsDir, `${match.slug}.webp`);

    if (fs.existsSync(targetPath) && !force) {
      skippedCount += 1;
      console.log(
        `Skipped (already exists; pass --force to overwrite): ${file} -> ${match.slug}.webp`
      );
      continue;
    }

    const srcPath = path.join(incomingDir, file);
    await sharp(srcPath)
      .resize(760, 760, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .extend({
        top: 20,
        bottom: 20,
        left: 20,
        right: 20,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .flatten({ background: { r: 255, g: 255, b: 255 } })
      .webp({ quality: 90 })
      .toFile(targetPath);

    const donePath = path.join(doneDir, file);
    if (fs.existsSync(donePath)) fs.unlinkSync(donePath);
    fs.renameSync(srcPath, donePath);

    importedCount += 1;
    console.log(
      `Imported: ${file} -> /public/images/products/${match.slug}.webp (score ${best.score.toFixed(2)})`
    );
  }
}

const checklistSummary = buildChecklist();

console.log('\n=== Import Summary ===');
console.log(`Imported: ${importedCount}`);
console.log(`Skipped (already exists): ${skippedCount}`);
console.log(`Unmatched: ${unmatchedCount}`);
console.log(`Still missing: ${checklistSummary.missingCount} / ${checklistSummary.total}`);

