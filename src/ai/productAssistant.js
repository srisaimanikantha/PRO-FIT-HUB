import { ALL_BRANDS } from '../data/brands.js';

const OFF_TOPIC_REFUSAL =
  'I can only help with this product. Try asking about its ingredients, usage, or price.';

const MISSING_INFO_REPLY = "I don't have that information for this product.";

const MEDICAL_DISCLAIMER =
  'Disclaimer: Sample nutrition data only — not medical advice; consult a doctor before starting any supplement.';

const OTHER_TOPICS_KEYWORDS = [
  'weather',
  'news',
  'politics',
  'movie',
  'cricket',
  'football',
  'stock market',
  'bitcoin',
  'code',
  'javascript',
  'python',
  'react',
  'recipe',
  'joke',
  'president',
  'prime minister',
  'capital of',
  'who won',
];

const INTENT_PATTERNS = [
  {
    intent: 'price',
    keywords: ['price', 'cost', 'mrp', 'discount', 'offer', 'cheap', 'rupee', '₹', 'save', 'coupon', 'deal'],
  },
  {
    intent: 'usage',
    keywords: ['use', 'usage', 'how to', 'take', 'consume', 'scoop', 'mix', 'wash', 'care', 'dosage', 'timing', 'when'],
  },
  {
    intent: 'ingredients',
    keywords: ['ingredient', 'made of', 'material', 'fabric', 'spec', 'contain', 'composition', 'build', 'formula'],
  },
  {
    intent: 'nutrition',
    keywords: ['nutrition', 'protein', 'calorie', 'kcal', 'carb', 'fat', 'macro', 'serving', 'bcaa', 'sugar'],
  },
  {
    intent: 'suitable',
    keywords: ['beginner', 'suitable', 'who should', 'good for', 'female', 'women', 'veg', 'vegetarian', 'lactose', 'vegan'],
  },
  {
    intent: 'warnings',
    keywords: ['side effect', 'warning', 'allergy', 'allergen', 'safe', 'caution', 'kidney', 'risk', 'pregnant'],
  },
  {
    intent: 'variants',
    keywords: ['flavour', 'flavor', 'size', 'weight', 'kg', 'colour', 'color', 'variant', 'uk', 'pack'],
  },
  {
    intent: 'stock',
    keywords: ['stock', 'available', 'availability', 'left', 'in stock', 'quantity'],
  },
  {
    intent: 'shipping',
    keywords: ['deliver', 'shipping', 'return', 'refund', 'exchange', 'cod', 'days', 'policy'],
  },
  {
    intent: 'highlights',
    keywords: ['benefit', 'feature', 'highlight', 'why', 'special', 'summary', 'about', 'describe', 'what is'],
  },
  {
    intent: 'rating',
    keywords: ['rating', 'review', 'stars', 'feedback', 'good'],
  },
];

function getSimilarProducts(currentProduct, allProducts) {
  return allProducts
    .filter((p) => p.id !== currentProduct.id && p.category === currentProduct.category)
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      discountedPrice: p.discountedPrice,
    }));
}

function mentionsAnotherBrandOrProduct(queryLower, currentProduct, allProducts) {
  const currentBrandLower = currentProduct.brand.toLowerCase();
  for (const b of ALL_BRANDS) {
    const bLower = b.name.toLowerCase();
    if (bLower !== currentBrandLower && queryLower.includes(bLower)) {
      return true;
    }
  }
  const currentNameLower = currentProduct.name.toLowerCase();
  for (const p of allProducts) {
    if (p.id === currentProduct.id) continue;
    const shortTokens = p.name
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !currentNameLower.includes(w));
    const hits = shortTokens.filter((tok) => queryLower.includes(tok));
    if (hits.length >= 2) return true;
  }
  return false;
}

function scoreFaq(queryLower, faqs = []) {
  if (!faqs.length) return null;
  const words = queryLower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  let best = null;
  let bestScore = 0;
  for (const faq of faqs) {
    const qLower = faq.question.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (qLower.includes(w)) score += 1;
    }
    if (score >= 2 && score > bestScore) {
      bestScore = score;
      best = faq;
    }
  }
  return best;
}

/**
 * Strictly answers ONLY about `product` using its live record fields and FAQs.
 * Refuses off-topic questions and questions about other products.
 */
export function answerProductQuestion(question, product, allProducts = []) {
  const q = (question || '').trim();
  const qLower = q.toLowerCase();

  if (!q) {
    return {
      text: `Ask me anything about ${product.name} — ingredients, nutrition, usage, pricing, or warnings.`,
      similarSuggestions: [],
    };
  }

  // 1. Check explicit off-topic keywords or mentions of other brands/products
  const isGeneralOffTopic = OTHER_TOPICS_KEYWORDS.some((kw) => qLower.includes(kw));
  const mentionsOther = mentionsAnotherBrandOrProduct(qLower, product, allProducts);

  if (isGeneralOffTopic || mentionsOther) {
    return {
      text: OFF_TOPIC_REFUSAL,
      similarSuggestions: getSimilarProducts(product, allProducts),
    };
  }

  // 2. Check exact/fuzzy FAQ match first
  const faqMatch = scoreFaq(qLower, product.faqs);
  if (faqMatch) {
    const text = product.isSupplement
      ? `${faqMatch.answer}\n\n${MEDICAL_DISCLAIMER}`
      : faqMatch.answer;
    return { text, similarSuggestions: [] };
  }

  // 3. Score intents over product keywords
  const matchedIntents = [];
  for (const rule of INTENT_PATTERNS) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (qLower.includes(kw)) score += kw.length > 4 ? 2 : 1;
    }
    if (score > 0) matchedIntents.push({ intent: rule.intent, score });
  }
  matchedIntents.sort((a, b) => b.score - a.score);

  // If no product intent matched and query doesn't even reference product words, refuse politely
  const productWords = `${product.name} ${product.brand} ${product.category} ${product.subcategory}`
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  const mentionsThisProduct = productWords.some((w) => qLower.includes(w));

  if (matchedIntents.length === 0 && !mentionsThisProduct) {
    return {
      text: OFF_TOPIC_REFUSAL,
      similarSuggestions: getSimilarProducts(product, allProducts),
    };
  }

  const topIntent = matchedIntents[0]?.intent || 'highlights';
  const discPct =
    product.originalPrice > product.discountedPrice
      ? Math.round(
          ((product.originalPrice - product.discountedPrice) /
            product.originalPrice) *
            100
        )
      : 0;

  let reply = '';

  switch (topIntent) {
    case 'price':
      reply = `${product.name} by ${product.brand} is currently ₹${product.discountedPrice.toLocaleString('en-IN')} (MRP ₹${product.originalPrice.toLocaleString('en-IN')}${
        discPct > 0 ? `, saving ${discPct}%` : ''
      }). You can also apply eligible cart coupons like WELCOME10, GEAR200, FIT500, or BEAST15 at checkout.`;
      break;

    case 'usage':
      reply = product.usage
        ? `How to use ${product.name}: ${product.usage}`
        : MISSING_INFO_REPLY;
      break;

    case 'ingredients':
      reply = product.ingredients
        ? `${product.name} — ${product.ingredients}`
        : MISSING_INFO_REPLY;
      break;

    case 'nutrition':
      if (!product.nutrition) {
        reply = MISSING_INFO_REPLY;
      } else {
        const n = product.nutrition;
        reply = `Nutrition per serving (${n.servingSize}): Calories ${n.calories}, Protein ${n.protein}, Carbs ${n.carbs}, Fat ${n.fat}.${
          product.isVeg ? ' Marked Vegetarian.' : ''
        }`;
      }
      break;

    case 'suitable': {
      const parts = [];
      if (product.suitableFor) parts.push(product.suitableFor);
      if (product.isSupplement) {
        parts.push(
          `Dietary markers: ${product.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}, ${
            product.lactoseFree ? 'Lactose-free' : 'Contains milk/dairy'
          }.`
        );
      }
      reply = parts.length ? parts.join(' ') : MISSING_INFO_REPLY;
      break;
    }

    case 'warnings':
      reply = product.warnings
        ? `Warnings & Precautions for ${product.name}: ${product.warnings}`
        : MISSING_INFO_REPLY;
      break;

    case 'variants': {
      const list =
        product.variants?.length
          ? product.variants
          : [...(product.flavours || []), ...(product.packSizes || []), ...(product.sizes || [])];
      reply = list.length
        ? `Available options for ${product.name}: ${list.join(', ')}.`
        : MISSING_INFO_REPLY;
      break;
    }

    case 'stock':
      reply =
        product.stock > 0
          ? `${product.name} is currently in stock (${product.stock} units available).`
          : `${product.name} is currently out of stock.`;
      break;

    case 'shipping':
      reply = product.shippingReturns || MISSING_INFO_REPLY;
      break;

    case 'rating':
      reply = `${product.name} holds a ${product.rating.toFixed(1)}★ rating across ${product.reviewsCount} sample reviews.`;
      break;

    case 'highlights':
    default: {
      const hl = product.highlights?.length
        ? ` Key highlights: ${product.highlights.join('; ')}.`
        : '';
      reply = `${product.name} (${product.brand} • ${product.category}): ${product.description}${hl}`;
      break;
    }
  }

  if (product.isSupplement && reply !== MISSING_INFO_REPLY) {
    reply = `${reply}\n\n${MEDICAL_DISCLAIMER}`;
  }

  return { text: reply, similarSuggestions: [] };
}
