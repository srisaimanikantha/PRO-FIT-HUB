import { CATEGORY_DEFINITIONS } from '../data/brands.js';

const SUPPLEMENT_DISCLAIMER =
  'Sample information — not medical advice; consult a doctor or qualified healthcare professional before starting any supplement.';

const TYPO_MAP = {
  protien: 'protein',
  proten: 'protein',
  protin: 'protein',
  whay: 'whey',
  isloate: 'isolate',
  isolte: 'isolate',
  creatin: 'creatine',
  creatne: 'creatine',
  creamp: 'creamp',
  gainer: 'gainer',
  bcaa: 'bcaa',
  preworkout: 'pre-workout',
  prework: 'pre-workout',
  multivitamn: 'multivitamin',
  vitmain: 'vitamin',
  dumbell: 'dumbbell',
  dumbel: 'dumbbell',
  dumbbells: 'dumbbell',
  ketlebell: 'kettlebell',
  shakr: 'shaker',
  beignner: 'beginner',
  beginer: 'beginner',
  begginer: 'beginner',
  buget: 'budget',
  cheep: 'budget',
  cheap: 'budget',
  under: 'under',
  belw: 'below',
  trak: 'track',
  traking: 'track',
  ordr: 'order',
  coupn: 'coupon',
  coupan: 'coupon',
  cupon: 'coupon',
  promo: 'coupon',
  dicount: 'discount',
  invocie: 'invoice',
  reciept: 'invoice',
  cancle: 'cancel',
  cncl: 'cancel',
  tshirt: 't-shirt',
  tshirts: 't-shirt',
  shose: 'shoes',
  shoos: 'shoes',
  glovs: 'gloves',
  vegitarian: 'vegetarian',
  veggie: 'veg',
  muscleblaze: 'muscleblaze',
  muscleblaz: 'muscleblaze',
  optimum: 'optimum',
  on: 'optimum',
};

const OFF_TOPIC_HINTS = [
  'weather',
  'rain',
  'politics',
  'election',
  'president',
  'prime minister',
  'movie',
  'cinema',
  'cricket score',
  'football match',
  'javascript',
  'python',
  'java code',
  'write code',
  'homework',
  'math',
  'integral',
  'calculus',
  'stock market',
  'bitcoin',
  'crypto',
  'recipe for cake',
  'joke',
  'poem',
  'translate',
];

const STORE_OR_FITNESS_HINTS = [
  'protein',
  'whey',
  'isolate',
  'creatine',
  'gainer',
  'bcaa',
  'pre-workout',
  'vitamin',
  'omega',
  'supplement',
  'gym',
  'fitness',
  'workout',
  'muscle',
  'fat',
  'weight',
  'beginner',
  'veg',
  'lactose',
  'dumbbell',
  'kettlebell',
  'bench',
  'glove',
  'shaker',
  'shoe',
  'shoes',
  'shirt',
  't-shirt',
  'short',
  'shorts',
  'jogger',
  'hoodie',
  'mat',
  'rope',
  'band',
  'equipment',
  'accessory',
  'accessories',
  'clothing',
  'footwear',
  'product',
  'price',
  'budget',
  'cheap',
  'under',
  'below',
  'coupon',
  'discount',
  'offer',
  'delivery',
  'shipping',
  'track',
  'order',
  'cancel',
  'refund',
  'return',
  'invoice',
  'payment',
  'cod',
  'upi',
  'card',
  'login',
  'account',
  'profile',
  'brand',
  'compare',
  'best',
  'recommend',
  'shop',
  'buy',
  'stock',
];

function normalizeQueryText(raw) {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[₹,?!/()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const tokens = cleaned.split(' ').filter(Boolean);
  const corrected = tokens.map((t) => TYPO_MAP[t] || t);
  return {
    text: corrected.join(' '),
    tokens: corrected,
  };
}

function getDiscountPct(p) {
  if (!p?.originalPrice || p.originalPrice <= p.discountedPrice) return 0;
  return Math.round(((p.originalPrice - p.discountedPrice) / p.originalPrice) * 100);
}

function toCardSummary(p) {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    subcategory: p.subcategory,
    image: p.image,
    discountedPrice: p.discountedPrice,
    originalPrice: p.originalPrice,
    rating: p.rating,
    reviewsCount: p.reviewsCount,
    stock: p.stock,
    discountPct: getDiscountPct(p),
  };
}

function parseMaxBudget(text) {
  const match = text.match(/(?:under|below|less than|within|max|budget)\s*(?:rs\.?|inr)?\s*(\d{3,6})/i);
  if (match) return Number(match[1]);
  if (/\bbudget\b/.test(text)) return 1500;
  return null;
}

function rankProducts(list) {
  return [...list].sort((a, b) => {
    const stockA = a.stock > 0 ? 1 : 0;
    const stockB = b.stock > 0 ? 1 : 0;
    if (stockB !== stockA) return stockB - stockA;
    if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
    if ((b.reviewsCount || 0) !== (a.reviewsCount || 0)) return (b.reviewsCount || 0) - (a.reviewsCount || 0);
    return getDiscountPct(b) - getDiscountPct(a);
  });
}

function findMatchingProducts(text, tokens, catalog) {
  const scored = catalog.map((p) => {
    const hay = `${p.name} ${p.brand} ${p.category} ${p.subcategory} ${p.description || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
    let score = 0;

    if (hay.includes(text)) score += 12;
    for (const tok of tokens) {
      if (tok.length < 2) continue;
      if (p.name.toLowerCase().includes(tok)) score += 6;
      if (p.brand.toLowerCase().includes(tok)) score += 5;
      if (p.subcategory?.toLowerCase().includes(tok)) score += 5;
      if (p.category.toLowerCase().includes(tok)) score += 4;
      if ((p.description || '').toLowerCase().includes(tok)) score += 1.5;
    }

    // Specific goal & attribute boosts
    if (tokens.includes('veg') || tokens.includes('vegetarian')) {
      if (p.isVeg) score += 4;
    }
    if (tokens.includes('beginner') && p.beginnerFriendly) score += 4;
    if ((text.includes('muscle gain') || text.includes('bulk')) && ['Protein', 'Performance'].includes(p.category)) {
      score += 4;
    }
    if ((text.includes('fat loss') || text.includes('cut') || text.includes('lean')) &&
        (p.subcategory?.toLowerCase().includes('isolate') || p.subcategory?.toLowerCase().includes('fat') || p.category === 'Accessories')) {
      score += 4;
    }
    if ((tokens.includes('gear') || tokens.includes('equipment')) && ['Equipment', 'Accessories'].includes(p.category)) {
      score += 5;
    }

    return { product: p, score };
  });

  return scored.filter((item) => item.score > 0);
}

export function answerSiteQuestion(rawQuery, { products = [], coupons = [] } = {}) {
  const { text, tokens } = normalizeQueryText(rawQuery);
  const activeProducts = products.filter((p) => p && p.enabled !== false);
  const activeCoupons = coupons.filter((c) => c && c.enabled);

  if (!text) {
    return {
      answer:
        'Hi! Ask me for supplement advice, budget gym gear, product comparisons, active coupons, or help tracking orders.',
      cards: [],
    };
  }

  // 1. Strict off-topic refusal check (if off-topic hints present AND zero fitness/store terms)
  const hasStoreHint = tokens.some((t) => STORE_OR_FITNESS_HINTS.includes(t)) ||
    activeProducts.some((p) => text.includes(p.brand.toLowerCase()));
  const hasOffTopicHint = OFF_TOPIC_HINTS.some((kw) => text.includes(kw));

  if (hasOffTopicHint && !hasStoreHint) {
    return {
      answer:
        "I'm the PRO-FIT HUB Shopping Assistant! I can help you find supplements, gym clothing, shoes, equipment, active coupons, or help with orders and delivery — I can't answer off-topic questions.",
      cards: [],
    };
  }

  // 2. Coupons / Promo codes intent
  if (/(coupon|promo|code|discount|offer|save)/.test(text) && !parseMaxBudget(text) && !tokens.includes('whey') && !tokens.includes('creatine')) {
    const couponLines = activeCoupons.length
      ? activeCoupons
          .map(
            (c) =>
              `• ${c.code}: ${c.type === 'percent' ? `${c.value}% OFF` : `₹${c.value} OFF`} (Min order ₹${c.minPurchase.toLocaleString('en-IN')})`
          )
          .join('\n')
      : 'No active coupon codes at the moment — check out our discounted Best Sellers below!';

    const topDeals = rankProducts(activeProducts.filter((p) => getDiscountPct(p) >= 20)).slice(0, 3);
    return {
      answer: `Here are our active store coupons you can apply in Cart or Checkout:\n${couponLines}\n\nPlus these top-discounted picks:`,
      cards: topDeals.map(toCardSummary),
    };
  }

  // 3. Order Tracking / Delivery / Cancel / Invoice / Login Help
  if (/(track|status|where.*order|shipping|delivery)/.test(text)) {
    return {
      answer:
        'To track an order: sign in and open Profile → Order History, then click "View details" on any order for its live Confirmed → Processing → Shipped → Delivered timeline.\n• Delivery: FREE on orders ₹999+ (₹99 below ₹999), arriving in 3–5 working days across India.',
      cards: [],
    };
  }

  if (/(cancel|refund|return)/.test(text)) {
    return {
      answer:
        'Orders in Confirmed or Processing status can be cancelled anytime from Profile → Order History using the Cancel button (stock is restored automatically). Orders already Shipped or Delivered cannot be cancelled. Unopened supplements and gear also carry a 7-day return window.',
      cards: [],
    };
  }

  if (/(invoice|receipt|gst|bill|payment|upi|cod|cash on delivery|card)/.test(text)) {
    return {
      answer:
        'We support UPI, Credit/Debit Cards, Net Banking, and Cash on Delivery (₹999+ ships free). Download your itemized GST invoice anytime from Order Success or Profile → Order History → Invoice.',
      cards: [],
    };
  }

  if (/(login|sign in|register|account|password)/.test(text)) {
    return {
      answer:
        'Click Account in the top bar (or Sign In) to access your orders, saved addresses, and wishlist. New users can register in seconds via the Register page.',
      cards: [],
    };
  }

  // 4. Product Comparison ("compare X vs Y")
  if (text.includes('compare') || text.includes(' vs ') || text.includes('difference between')) {
    const parts = text.split(/\bvs\b|compare|difference between|and/).map((s) => s.trim()).filter(Boolean);
    const matchedPair = [];
    for (const part of parts) {
      const { tokens: pTokens } = normalizeQueryText(part);
      const hits = findMatchingProducts(part, pTokens, activeProducts).sort((a, b) => b.score - a.score);
      if (hits[0] && !matchedPair.some((m) => m.id === hits[0].product.id)) {
        matchedPair.push(hits[0].product);
      }
      if (matchedPair.length >= 2) break;
    }
    if (matchedPair.length >= 2) {
      const [a, b] = matchedPair;
      const lines = [
        `Comparing ${a.brand} ${a.name} vs ${b.brand} ${b.name}:`,
        `• Price: ₹${a.discountedPrice.toLocaleString('en-IN')} (${getDiscountPct(a)}% off) vs ₹${b.discountedPrice.toLocaleString('en-IN')} (${getDiscountPct(b)}% off)`,
        `• Rating: ${a.rating}★ (${a.reviewsCount} reviews) vs ${b.rating}★ (${b.reviewsCount} reviews)`,
        a.nutrition?.protein || b.nutrition?.protein
          ? `• Protein/Serving: ${a.nutrition?.protein || 'N/A'} vs ${b.nutrition?.protein || 'N/A'}`
          : `• Category: ${a.category} (${a.subcategory}) vs ${b.category} (${b.subcategory})`,
        `Recommendation: ${
          a.rating >= b.rating ? a.name : b.name
        } edges ahead on customer rating and overall value.`,
      ];
      if (a.isSupplement || b.isSupplement) lines.push('', SUPPLEMENT_DISCLAIMER);
      return {
        answer: lines.join('\n'),
        cards: matchedPair.map(toCardSummary),
      };
    }
  }

  // 5. Product & Budget Search / Recommendations
  const maxBudget = parseMaxBudget(text);
  let pool = activeProducts;

  if (maxBudget !== null) {
    pool = pool.filter((p) => p.discountedPrice <= maxBudget);
  }
  if (tokens.includes('veg') || tokens.includes('vegetarian')) {
    const vegOnly = pool.filter((p) => p.isVeg || !p.isSupplement);
    if (vegOnly.length > 0) pool = vegOnly;
  }
  if (tokens.includes('beginner')) {
    const begOnly = pool.filter((p) => p.beginnerFriendly);
    if (begOnly.length > 0) pool = begOnly;
  }

  const scored = findMatchingProducts(text, tokens, pool);

  // If query strictly has only budget/best/generic intent
  let chosen = [];
  if (scored.length > 0) {
    scored.sort((a, b) => {
      if (Math.abs(b.score - a.score) > 3) return b.score - a.score;
      if ((b.product.rating || 0) !== (a.product.rating || 0)) {
        return (b.product.rating || 0) - (a.product.rating || 0);
      }
      return (b.product.reviewsCount || 0) - (a.product.reviewsCount || 0);
    });
    chosen = scored.map((s) => s.product).slice(0, 3);
  } else if (maxBudget !== null || /(best|top|recommend|popular|sell)/.test(text)) {
    chosen = rankProducts(pool).slice(0, 3);
  }

  // Handle zero-match cleanly -> suggest closest category & products
  if (chosen.length === 0) {
    const fallbackCat =
      CATEGORY_DEFINITIONS.find((c) => text.includes(c.name.toLowerCase())) ||
      CATEGORY_DEFINITIONS[0];
    const fallbackList = rankProducts(
      activeProducts.filter((p) => p.category === fallbackCat.name)
    ).slice(0, 3);

    return {
      answer: `I couldn't find an exact match for "${rawQuery}". Here are top-rated picks from our ${fallbackCat.name} category instead — or try asking for Protein, Creatine, Shoes, Gym Gear under ₹1,000, or Coupons!`,
      cards: fallbackList.map(toCardSummary),
    };
  }

  const hasSupps = chosen.some((p) => p.isSupplement) ||
    /(protein|whey|creatine|bcaa|vitamin|gainer|omega|supplement|pre-workout)/.test(text);

  const top = chosen[0];
  const reasons = [
    `top ${top.rating}★ rating across ${top.reviewsCount?.toLocaleString('en-IN') || 0} reviews`,
    getDiscountPct(top) > 0 ? `${getDiscountPct(top)}% off MRP` : null,
    maxBudget !== null ? `fits under ₹${maxBudget.toLocaleString('en-IN')}` : null,
    tokens.includes('beginner') && top.beginnerFriendly ? 'beginner-friendly profile' : null,
  ]
    .filter(Boolean)
    .join(', ');

  const lines = [
    `Here are the top ${chosen.length} recommendations (${reasons}):`,
    ...chosen.map(
      (p, i) =>
        `${i + 1}. ${p.brand} ${p.name} — ₹${p.discountedPrice.toLocaleString('en-IN')} (${p.rating}★${getDiscountPct(p) > 0 ? `, Save ${getDiscountPct(p)}%` : ''})`
    ),
  ];

  if (hasSupps) {
    lines.push('', SUPPLEMENT_DISCLAIMER);
  }

  return {
    answer: lines.join('\n'),
    cards: chosen.map(toCardSummary),
  };
}
