export const HERO_GEAR_GROUPS = [
  // Back 4
  {
    key: 'protein-tub',
    match: (p) =>
      p.category === 'Protein' &&
      (/whey|protein/i.test(p.name) || p.subcategory === 'Whey Protein'),
  },
  {
    key: 'wrist-wraps',
    match: (p) => /wrist|wrap|strap/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'yoga-mat',
    match: (p) => /yoga mat|mat/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'skipping-rope',
    match: (p) => /rope/i.test(`${p.name} ${p.subcategory}`),
  },
  // Middle 5 (4 orbit around giant letters, 5th floats upper center)
  {
    key: 'creatine',
    match: (p) => /creatine/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'training-shoes',
    match: (p) =>
      p.category === 'Shoes' &&
      /training|metcon|weightlifting|powerlift|nanoflex|cross/i.test(
        `${p.name} ${p.subcategory}`
      ),
  },
  {
    key: 'dumbbell',
    match: (p) => /dumbbell/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'shaker',
    match: (p) => /shaker/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'gym-tshirt',
    match: (p) =>
      p.category === 'Clothing' && /t-?shirt|tee|vest/i.test(`${p.name} ${p.subcategory}`),
    preferFlatLaySlug: 'puma-drycell-performance-training-t-shirt',
  },
  // Front 3 + extra fallbacks
  {
    key: 'pre-workout',
    match: (p) => /pre.?workout|amino energy/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'running-shoes',
    match: (p) =>
      p.category === 'Shoes' &&
      /running|revolution|duramo|softride|kayano|velocity/i.test(
        `${p.name} ${p.subcategory}`
      ),
  },
  {
    key: 'kettlebell',
    match: (p) => /kettlebell/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'gloves',
    match: (p) => /glove/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'hoodie',
    match: (p) => /hoodie|jacket/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'joggers',
    match: (p) => /jogger|track pant|short/i.test(`${p.name} ${p.subcategory}`),
  },
  {
    key: 'water-bottle',
    match: (p) => /bottle|gallon|jug|flask/i.test(`${p.name} ${p.subcategory}`),
  },
];

export const CATEGORY_GLOW_MAP = {
  Protein: {
    color: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.72)',
  },
  Performance: {
    color: '#06e5ff',
    glow: 'rgba(6, 229, 255, 0.75)',
  },
  Health: {
    color: '#22ff88',
    glow: 'rgba(34, 255, 136, 0.7)',
  },
  Clothing: {
    color: '#ec4899',
    glow: 'rgba(236, 72, 153, 0.72)',
  },
  Shoes: {
    color: '#ff7a1a',
    glow: 'rgba(255, 122, 26, 0.78)',
  },
  Equipment: {
    color: '#ffd54a',
    glow: 'rgba(255, 213, 74, 0.78)',
  },
  Accessories: {
    color: '#22ff88',
    glow: 'rgba(34, 255, 136, 0.72)',
  },
};

export function hasUsableProductImage(product) {
  if (!product || typeof product.image !== 'string') return false;
  const img = product.image.trim();
  if (!img || img.endsWith('.svg')) return false;
  return img.startsWith('data:image/') || img.startsWith('/images/products/');
}

function pickProductsBySpecs(
  products = [],
  specs = [],
  { maxItems = specs.length, missingSlugs = new Set(), usedIds = new Set(), usedImages = new Set() } = {}
) {
  const picked = [];

  const isEligible = (p) => {
    if (!p || p.enabled === false) return false;
    if (!hasUsableProductImage(p)) return false;
    if (missingSlugs.has(p.slug)) return false;
    if (usedIds.has(p.id) || usedImages.has(p.image)) return false;
    return true;
  };

  const sortBest = (a, b) => {
    const bsA = a.tags?.includes('best-seller') ? 1 : 0;
    const bsB = b.tags?.includes('best-seller') ? 1 : 0;
    if (bsB !== bsA) return bsB - bsA;
    if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
    return (b.reviewsCount || 0) - (a.reviewsCount || 0);
  };

  for (const spec of specs) {
    if (picked.length >= maxItems) break;
    const candidates = products
      .filter((p) => spec.match(p) && isEligible(p))
      .sort((a, b) => {
        if (spec.preferFlatLaySlug) {
          const flA = a.slug === spec.preferFlatLaySlug ? 1 : 0;
          const flB = b.slug === spec.preferFlatLaySlug ? 1 : 0;
          if (flB !== flA) return flB - flA;
        }
        return sortBest(a, b);
      });
    const chosen = candidates[0];
    if (chosen) {
      usedIds.add(chosen.id);
      usedImages.add(chosen.image);
      picked.push({
        groupKey: spec.key,
        categoryWord: spec.categoryWord || (chosen.category || 'GEAR').toUpperCase(),
        product: chosen,
        theme: CATEGORY_GLOW_MAP[chosen.category] || CATEGORY_GLOW_MAP.Accessories,
      });
    }
  }

  return picked;
}

export function selectHeroFloatingGear(
  products = [],
  { maxItems = 12, missingSlugs = new Set() } = {}
) {
  return pickProductsBySpecs(products, HERO_GEAR_GROUPS, { maxItems, missingSlugs });
}

const findGroup = (key) => HERO_GEAR_GROUPS.find((g) => g.key === key);

export const SPOTLIGHT_MAIN_SPECS = [
  { ...findGroup('protein-tub'), categoryWord: 'PROTEIN' },
  { ...findGroup('creatine'), categoryWord: 'CREATINE' },
  { ...findGroup('pre-workout'), categoryWord: 'PRE-WORKOUT' },
  { ...findGroup('training-shoes'), categoryWord: 'SHOES' },
  { ...findGroup('gym-tshirt'), categoryWord: 'CLOTHING' },
  { ...findGroup('dumbbell'), categoryWord: 'EQUIPMENT' },
];

export const SPOTLIGHT_SATELLITE_SPECS = [
  findGroup('shaker'),
  findGroup('gloves'),
  findGroup('kettlebell'),
  findGroup('yoga-mat'),
];

/**
 * Selects the 6 featured hero spotlight items and 4 non-overlapping satellites
 * from live StoreContext products, preferring cutouts & non-model apparel shots.
 */
export function selectFeaturedSpotlightData(
  products = [],
  { missingSlugs = new Set(), maxSatellites = 4 } = {}
) {
  const usedIds = new Set();
  const usedImages = new Set();
  const mainItems = pickProductsBySpecs(products, SPOTLIGHT_MAIN_SPECS, {
    maxItems: 6,
    missingSlugs,
    usedIds,
    usedImages,
  });
  const satellites = pickProductsBySpecs(products, SPOTLIGHT_SATELLITE_SPECS, {
    maxItems: maxSatellites,
    missingSlugs,
    usedIds,
    usedImages,
  });
  return { mainItems, satellites };
}

