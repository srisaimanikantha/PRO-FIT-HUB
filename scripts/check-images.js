import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const productsPath = path.resolve('src/data/products.js');
const { INITIAL_PRODUCTS } = await import(pathToFileURL(productsPath).href);

const productsDir = path.resolve('public/images/products');
fs.mkdirSync(productsDir, { recursive: true });

export function buildChecklist() {
  const actualFiles = fs.readdirSync(productsDir);
  const lowerMap = new Map(actualFiles.map((f) => [f.toLowerCase(), f]));

  let foundCount = 0;
  let missingCount = 0;
  const missingEntries = [];
  const rows = [];

  for (const p of INITIAL_PRODUCTS) {
    const expectedFile = `${p.slug}.webp`;
    const expectedRel = `/images/products/${expectedFile}`;
    const fullPath = path.join(productsDir, expectedFile);
    let existsExact = fs.existsSync(fullPath);

    // Check reason if missing or path broken
    let reason = '';
    if (p.image !== expectedRel) {
      if (/\.(png|jpe?g|svg|avif)$/i.test(String(p.image || ''))) {
        reason = 'wrong extension';
      } else {
        reason = 'bad path';
      }
    } else if (!existsExact) {
      const lowerHit = lowerMap.get(expectedFile.toLowerCase());
      if (lowerHit && lowerHit !== expectedFile) {
        reason = 'wrong case';
      } else {
        const stem = p.slug.toLowerCase();
        const altExt = actualFiles.find((f) => {
          const parsed = path.parse(f);
          return parsed.name.toLowerCase() === stem && parsed.ext.toLowerCase() !== '.webp';
        });
        reason = altExt ? 'wrong extension' : 'file missing';
      }
    }

    const ok = existsExact && !reason;
    if (ok) {
      foundCount += 1;
    } else {
      missingCount += 1;
      missingEntries.push({
        id: p.id,
        name: p.name,
        brand: p.brand,
        expectedPath: expectedRel,
        expectedFile,
        reason: reason || 'file missing',
      });
    }

    rows.push(
      `| ${p.name} | ${p.brand} | \`${expectedFile}\` | ${ok ? 'found' : `missing (${reason})`} |`
    );
  }

  const checklistMd = `# PRO-FIT HUB — Product Image Checklist

- **Total Products:** ${INITIAL_PRODUCTS.length}
- **Real WebP Found:** ${foundCount}
- **Missing (Using Category Gradient Fallback + "Photo coming soon" label):** ${missingCount}

> Run \`npm run check-images\` after placing square \`800x800\` WebP files in \`public/images/products/\`, or drop images into \`/incoming-images\` and run \`npm run import-images\`.

| Product Name | Brand | Expected Filename | Status |
| :--- | :--- | :--- | :--- |
${rows.join('\n')}
`;

  const checklistPath = path.join(productsDir, 'IMAGE_CHECKLIST.md');
  fs.writeFileSync(checklistPath, checklistMd, 'utf8');

  return { total: INITIAL_PRODUCTS.length, foundCount, missingCount, missingEntries };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve('scripts/check-images.js');

if (isDirectRun) {
  const { total, foundCount, missingCount, missingEntries } = buildChecklist();
  console.log('=== PRO-FIT HUB Image Checker ===');
  console.log(`Found: ${foundCount} / ${total}`);
  console.log(`Missing: ${missingCount} / ${total}\n`);

  if (missingEntries.length > 0) {
    console.log('product ID | name | brand | expected path | reason');
    console.log('--- | --- | --- | --- | ---');
    for (const m of missingEntries) {
      console.log(`${m.id} | ${m.name} | ${m.brand} | ${m.expectedPath} | ${m.reason}`);
    }
  }
  console.log('\nChecklist written to: public/images/products/IMAGE_CHECKLIST.md');
}
