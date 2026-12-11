import { answerProductQuestion } from './productAssistant';

/**
 * Default local offline knowledge-based provider (zero API key required).
 */
export const LocalProvider = {
  id: 'local',
  label: 'PRO-FIT Local AI (Offline)',
  async ask({ question, product, allProducts }) {
    return answerProductQuestion(question, product, allProducts);
  },
};

/**
 * Optional RemoteProvider that forwards ONLY the active product JSON and strict
 * single-product system instructions to a backend/serverless proxy endpoint
 * configured via VITE_AI_ENDPOINT. Never store API keys in frontend code.
 */
export const RemoteProvider = {
  id: 'remote',
  label: 'PRO-FIT Proxy AI',
  async ask({ question, product, allProducts }) {
    const endpoint = import.meta.env.VITE_AI_ENDPOINT;
    if (!endpoint) {
      return answerProductQuestion(question, product, allProducts);
    }

    const strictSystemPrompt =
      'You are PRO-FIT AI. Answer ONLY using the provided single-product JSON. ' +
      'If asked about unrelated topics or other products, reply: ' +
      '"I can only help with this product. Try asking about its ingredients, usage, or price." ' +
      'If a field is missing, reply: "I don\'t have that information for this product." ' +
      'Never invent facts or make medical claims.';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemPrompt: strictSystemPrompt,
        productContext: product,
        question,
      }),
    });

    if (!res.ok) {
      return answerProductQuestion(question, product, allProducts);
    }
    const data = await res.json();
    return {
      text: data.answer || answerProductQuestion(question, product, allProducts).text,
      similarSuggestions: [],
    };
  },
};

export function getAIProvider() {
  return import.meta.env.VITE_AI_ENDPOINT ? RemoteProvider : LocalProvider;
}

